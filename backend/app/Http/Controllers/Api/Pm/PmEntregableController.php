<?php

namespace App\Http\Controllers\Api\Pm;

use App\Http\Controllers\Controller;
use App\Models\Entregable;
use App\Models\Proyecto;
use App\Models\RegistroHoras;
use App\Models\RevisionEntregable;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PmEntregableController extends Controller
{
    public function index(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $entregables = $proyecto->entregables()
            ->with(['responsable:id,nombre,email', 'perfilProfesional:id,codigo,nombre', 'revisiones'])
            ->orderBy('id')
            ->get();

        return response()->json([
            'avance_general' => $proyecto->avanceGeneralValidado(),
            'entregables'    => $entregables,
        ]);
    }

    public function store(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'entregable_padre_id'         => ['nullable', 'exists:entregables,id'],
            'tipo'                        => ['required', 'in:entregable,actividad'],
            'titulo'                      => ['required', 'string', 'max:200'],
            'descripcion'                 => ['nullable', 'string'],
            'criterios_aceptacion'        => ['nullable', 'string'],
            'responsable_id'              => ['required', 'exists:usuarios,id'],
            'perfil_profesional_id'       => ['nullable', 'exists:perfiles_profesionales,id'],
            'peso_porcentaje'             => ['required', 'numeric', 'min:0', 'max:100'],
            'horas_estimadas'             => ['required', 'numeric', 'min:0'],
            'fecha_inicio_programada'     => ['nullable', 'date'],
            'fecha_fin_programada'        => ['nullable', 'date'],
            'requiere_aprobacion_cliente' => ['boolean'],
        ]);

        if (empty($datos['entregable_padre_id'])) {
            $pesoActual = $proyecto->entregables()
                ->whereNull('entregable_padre_id')
                ->where('estado', '!=', 'cancelado')
                ->sum('peso_porcentaje');

            if (($pesoActual + $datos['peso_porcentaje']) > 100) {
                return response()->json([
                    'message' => "La suma de pesos excedería el 100% (actual: {$pesoActual}%).",
                ], 422);
            }
        }

        $requiereCliente = $datos['requiere_aprobacion_cliente'] ?? false;

        $entregable = Entregable::create([
            ...$datos,
            'fecha_inicio_programada'   => $datos['fecha_inicio_programada'] ?? now()->toDateString(),
            'proyecto_id'               => $proyecto->id,
            'estado'                    => 'pendiente',
            'estado_aprobacion_cliente' => $requiereCliente ? 'pendiente' : 'no_requerida',
        ]);

        return response()->json(['message' => 'Entregable planificado.', 'entregable' => $entregable], 201);
    }

    public function update(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->proyecto->project_manager_id !== $request->user()->id, 403);
        abort_if($entregable->estado === 'aprobado', 422, 'No puedes editar un entregable ya aprobado.');

        $datos = $request->validate([
            'titulo'                      => ['sometimes', 'string', 'max:200'],
            'descripcion'                 => ['nullable', 'string'],
            'criterios_aceptacion'        => ['nullable', 'string'],
            'responsable_id'              => ['sometimes', 'exists:usuarios,id'],
            'perfil_profesional_id'       => ['nullable', 'exists:perfiles_profesionales,id'],
            'peso_porcentaje'             => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'horas_estimadas'             => ['sometimes', 'numeric', 'min:0'],
            'fecha_inicio_programada'     => ['nullable', 'date'],
            'fecha_fin_programada'        => ['nullable', 'date'],
            'requiere_aprobacion_cliente' => ['sometimes', 'boolean'],
        ]);

        if (isset($datos['peso_porcentaje']) && empty($entregable->entregable_padre_id)) {
            $pesoOtros = $entregable->proyecto->entregables()
                ->whereNull('entregable_padre_id')
                ->where('id', '!=', $entregable->id)
                ->where('estado', '!=', 'cancelado')
                ->sum('peso_porcentaje');

            if (($pesoOtros + $datos['peso_porcentaje']) > 100) {
                return response()->json([
                    'message' => "La suma de pesos excedería el 100% (otros: {$pesoOtros}%).",
                ], 422);
            }
        }

        $entregable->update($datos);

        return response()->json(['message' => 'Entregable actualizado.', 'entregable' => $entregable->fresh()]);
    }

    public function destroy(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->proyecto->project_manager_id !== $request->user()->id, 403);
        abort_if($entregable->estado === 'aprobado', 422, 'No se puede eliminar un entregable aprobado.');

        $entregable->delete();

        return response()->json(['message' => 'Entregable eliminado.']);
    }

    public function validarEntrega(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'decision'                 => ['required', 'in:aprobado,requiere_correcciones'],
            'avance_validado_asignado' => ['required', 'numeric', 'min:0', 'max:100'],
            'comentarios'              => ['nullable', 'string'],
        ]);

        $anterior = $entregable->only(['estado', 'avance_validado']);

        $entregable->update([
            'estado'          => $datos['decision'],
            'avance_validado' => $datos['avance_validado_asignado'],
            'validado_pm_por' => $request->user()->id,
            'validado_pm_en'  => now(),
        ]);

        RevisionEntregable::create([
            'entregable_id'            => $entregable->id,
            'revisor_id'               => $request->user()->id,
            'etapa_revision'           => 'validacion_interna',
            'decision'                 => $datos['decision'],
            'avance_validado_asignado' => $datos['avance_validado_asignado'],
            'comentarios'              => $datos['comentarios'] ?? null,
        ]);

        AuditoriaService::registrar(
            accion: 'entregable.validado_pm',
            entidad: $entregable,
            valoresAnteriores: $anterior,
            valoresNuevos: ['estado' => $entregable->estado, 'avance_validado' => $entregable->avance_validado],
            motivo: $datos['comentarios'] ?? 'Validación interna de entregable por PM',
            proyectoId: $entregable->proyecto_id
        );

        return response()->json([
            'message'        => 'Revisión interna registrada.',
            'entregable'     => $entregable->fresh(),
            'avance_general' => $entregable->proyecto->avanceGeneralValidado(),
        ]);
    }

    public function registrosHoras(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $registros = $proyecto->registrosHoras()
            ->with([
                'usuario:id,nombre,email',
                'entregable:id,titulo,avance_reportado,avance_validado',
                'perfilProfesional:id,codigo,nombre',
            ])
            ->latest('fecha_trabajo')
            ->paginate(20);

        return response()->json($registros);
    }

    public function revisarHoras(Request $request, RegistroHoras $registroHoras): JsonResponse
    {
        abort_if($registroHoras->proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'estado_aprobacion'    => ['required', 'in:aprobado,rechazado'],
            'comentarios_revision' => ['nullable', 'string'],
        ]);

        $registroHoras->update([
            'estado_aprobacion'    => $datos['estado_aprobacion'],
            'revisado_por'         => $request->user()->id,
            'revisado_en'          => now(),
            'comentarios_revision' => $datos['comentarios_revision'] ?? null,
        ]);

        return response()->json(['message' => 'Registro de horas revisado.', 'registro' => $registroHoras]);
    }
}