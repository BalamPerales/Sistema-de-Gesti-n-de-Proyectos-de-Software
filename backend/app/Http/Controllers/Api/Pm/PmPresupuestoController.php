<?php

namespace App\Http\Controllers\Api\Pm;

use App\Http\Controllers\Controller;
use App\Models\GastoEjecutado;
use App\Models\Presupuesto;
use App\Models\Proyecto;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PmPresupuestoController extends Controller
{
    public function index(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $presupuestos = $proyecto->presupuestos()
            ->with(['partidasManoObra.perfilProfesional:id,codigo,nombre', 'partidasCosto', 'condicionesPago'])
            ->orderByDesc('numero_version')
            ->get();

        $totalGastado = $proyecto->gastosEjecutados()->sum('importe_convertido');

        return response()->json([
            'presupuestos'  => $presupuestos,
            'total_gastado' => round((float) $totalGastado, 2),
        ]);
    }

    public function store(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'moneda'                           => ['required', 'string', 'size:3'],
            'porcentaje_contingencias'         => ['required', 'numeric', 'min:0', 'max:100'],
            'modo_precio'                      => ['required', 'in:margen_sobre_venta,recargo_sobre_costo,margen_venta,recargo_costo'],
            'porcentaje_margen'                => ['required', 'numeric', 'min:0', 'max:99.99'],
            'tratamiento_fiscal'               => ['required', 'string', 'max:100'],
            'porcentaje_impuestos'             => ['required', 'numeric', 'min:0', 'max:100'],
            'supuestos'                        => ['nullable', 'string'],
            'solicitud_modificacion_origen_id' => ['nullable', 'exists:solicitudes_modificacion,id'],
            'partidas_mano_obra'               => ['required', 'array', 'min:1'],
            'partidas_mano_obra.*.perfil_profesional_id' => ['required', 'exists:perfiles_profesionales,id'],
            'partidas_mano_obra.*.tarifa_referencia_id'  => ['nullable', 'exists:tarifas_referencia_perfil,id'],
            'partidas_mano_obra.*.horas_estimadas'       => ['required', 'numeric', 'min:0'],
            'partidas_mano_obra.*.tarifa_hora_aplicada'  => ['required', 'numeric', 'min:0'],
            'partidas_mano_obra.*.moneda_original'       => ['required', 'string', 'size:3'],
            'partidas_mano_obra.*.tipo_cambio'           => ['required', 'numeric', 'min:0.000001'],
            'partidas_costo'                   => ['nullable', 'array'],
            'condiciones_pago'                 => ['nullable', 'array'],
        ]);

        $modoPrecio = match ($datos['modo_precio']) {
            'margen_venta', 'margen_sobre_venta' => 'margen_sobre_venta',
            'recargo_costo', 'recargo_sobre_costo' => 'recargo_sobre_costo',
        };

        return DB::transaction(function () use ($request, $proyecto, $datos, $modoPrecio) {
            $ultimaVersion = $proyecto->presupuestos()->max('numero_version') ?? 0;
            $nuevaVersion = $ultimaVersion + 1;

            $totalManoObra = 0;
            $filasManoObra = [];

            foreach ($datos['partidas_mano_obra'] as $item) {
                $totalConvertido = round($item['horas_estimadas'] * $item['tarifa_hora_aplicada'] * $item['tipo_cambio'], 2);
                $totalManoObra += $totalConvertido;
                $filasManoObra[] = [...$item, 'total_convertido' => $totalConvertido];
            }

            $totalDirectos = $totalManoObra;
            $totalIndirectos = 0;
            $totalCargosAdicionales = 0;
            $filasCosto = [];

            foreach ($datos['partidas_costo'] ?? [] as $costo) {
                $tipoCalculo = $costo['tipo_calculo'] ?? 'fijo';
                $tipoCambio = $costo['tipo_cambio'] ?? 1;

                if ($tipoCalculo === 'porcentual') {
                    $base = ($costo['base_porcentaje'] ?? 'mano_obra') === 'mano_obra'
                        ? $totalManoObra
                        : ($totalDirectos + $totalIndirectos);
                    $importeOriginal = round($base * (($costo['valor_porcentaje'] ?? 0) / 100), 2);
                } else {
                    $importeOriginal = round(($costo['cantidad'] ?? 1) * ($costo['precio_unitario'] ?? 0), 2);
                }

                $totalConvertido = round($importeOriginal * $tipoCambio, 2);

                if (($costo['categoria'] ?? 'directo') === 'indirecto') {
                    $totalIndirectos += $totalConvertido;
                } elseif (($costo['categoria'] ?? 'directo') === 'cargo_adicional') {
                    $totalCargosAdicionales += $totalConvertido;
                } else {
                    $totalDirectos += $totalConvertido;
                }

                $filasCosto[] = [
                    ...$costo,
                    'importe_original' => $importeOriginal,
                    'total_convertido' => $totalConvertido,
                ];
            }

            $costoBase = round($totalDirectos + $totalIndirectos + $totalCargosAdicionales, 2);
            $montoContingencias = round($costoBase * ($datos['porcentaje_contingencias'] / 100), 2);
            $costoTotalEstimado = round($costoBase + $montoContingencias, 2);

            if ($modoPrecio === 'margen_sobre_venta') {
                $subtotal = round($costoTotalEstimado / (1 - ($datos['porcentaje_margen'] / 100)), 2);
                $montoMargen = round($subtotal - $costoTotalEstimado, 2);
            } else {
                $montoMargen = round($costoTotalEstimado * ($datos['porcentaje_margen'] / 100), 2);
                $subtotal = round($costoTotalEstimado + $montoMargen, 2);
            }

            $montoImpuestos = round($subtotal * ($datos['porcentaje_impuestos'] / 100), 2);
            $precioTotal = round($subtotal + $montoImpuestos, 2);

            $presupuesto = Presupuesto::create([
                'proyecto_id'                      => $proyecto->id,
                'numero_version'                   => $nuevaVersion,
                'es_original'                      => $nuevaVersion === 1,
                'es_vigente'                       => false,
                'estado'                           => 'borrador',
                'moneda'                           => strtoupper($datos['moneda']),
                'total_mano_obra'                  => $totalManoObra,
                'total_costos_directos'            => $totalDirectos,
                'total_costos_indirectos'          => $totalIndirectos,
                'total_cargos_adicionales'         => $totalCargosAdicionales,
                'monto_contingencias'              => $montoContingencias,
                'costo_total_estimado'             => $costoTotalEstimado,
                'modo_precio'                      => $modoPrecio,
                'porcentaje_margen'                => $datos['porcentaje_margen'],
                'monto_margen'                     => $montoMargen,
                'subtotal_antes_impuestos'         => $subtotal,
                'tratamiento_fiscal'               => $datos['tratamiento_fiscal'],
                'porcentaje_impuestos'             => $datos['porcentaje_impuestos'],
                'monto_impuestos'                  => $montoImpuestos,
                'precio_total_propuesta'           => $precioTotal,
                'supuestos'                        => $datos['supuestos'] ?? null,
                'solicitud_modificacion_origen_id' => $datos['solicitud_modificacion_origen_id'] ?? null,
                'creado_por'                       => $request->user()->id,
            ]);

            $presupuesto->partidasManoObra()->createMany($filasManoObra);
            if (!empty($filasCosto)) {
                $presupuesto->partidasCosto()->createMany($filasCosto);
            }
            if (!empty($datos['condiciones_pago'])) {
                $presupuesto->condicionesPago()->createMany($datos['condiciones_pago']);
            }

            return response()->json([
                'message'     => "Presupuesto v{$nuevaVersion} calculado y guardado.",
                'presupuesto' => $presupuesto->load(['partidasManoObra', 'partidasCosto', 'condicionesPago']),
            ], 201);
        });
    }

    public function autorizar(Request $request, Presupuesto $presupuesto): JsonResponse
    {
        abort_if($presupuesto->proyecto->project_manager_id !== $request->user()->id, 403);

        DB::transaction(function () use ($request, $presupuesto) {
            Presupuesto::where('proyecto_id', $presupuesto->proyecto_id)->update(['es_vigente' => false]);

            $presupuesto->update([
                'estado'         => 'autorizado',
                'es_vigente'     => true,
                'autorizado_por' => $request->user()->id,
                'autorizado_en'  => now(),
            ]);

            AuditoriaService::registrar(
                accion: 'presupuesto.autorizado',
                entidad: $presupuesto,
                valoresNuevos: [
                    'version'                => $presupuesto->numero_version,
                    'precio_total_propuesta' => $presupuesto->precio_total_propuesta,
                ],
                motivo: "Autorización de presupuesto versión {$presupuesto->numero_version}",
                proyectoId: $presupuesto->proyecto_id
            );
        });

        return response()->json(['message' => 'Presupuesto autorizado como vigente.', 'presupuesto' => $presupuesto->fresh()]);
    }

    public function registrarGasto(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'partida_costo_presupuesto_id' => ['nullable', 'exists:partidas_costo_presupuesto,id'],
            'concepto'                     => ['required', 'string', 'max:200'],
            'categoria'                    => ['required', 'string', 'max:100'],
            'etapa'                        => ['nullable', 'in:comprometido,devengado,pagado'],
            'proveedor'                    => ['nullable', 'string', 'max:150'],
            'fecha_gasto'                  => ['required', 'date'],
            'importe_original'             => ['required', 'numeric', 'min:0.01'],
            'moneda_original'              => ['required', 'string', 'size:3'],
            'tipo_cambio'                  => ['required', 'numeric', 'min:0.000001'],
            'notas'                        => ['nullable', 'string'],
        ]);

        $importeConvertido = round($datos['importe_original'] * $datos['tipo_cambio'], 2);

        $gasto = GastoEjecutado::create([
            ...$datos,
            'proyecto_id'        => $proyecto->id,
            'etapa'              => $datos['etapa'] ?? 'pagado',
            'moneda_original'    => strtoupper($datos['moneda_original']),
            'importe_convertido' => $importeConvertido,
            'registrado_por'     => $request->user()->id,
        ]);

        return response()->json(['message' => 'Gasto ejecutado registrado.', 'gasto' => $gasto], 201);
    }
}