<?php

namespace App\Http\Controllers\Api\Colaborador;

use App\Http\Controllers\Controller;
use App\Models\Entregable;
use App\Models\MiembroProyecto;
use App\Models\RegistroHoras;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ColaboradorController extends Controller
{
    public function misProyectos(Request $request): JsonResponse
    {
        $proyectos = MiembroProyecto::where('usuario_id', $request->user()->id)
            ->where('activo', true)
            ->with([
                'proyecto:id,codigo,nombre,descripcion,estado,prioridad,fecha_inicio_programada,fecha_fin_programada',
                'perfilProfesional:id,clave,nombre',
            ])
            ->get();

        return response()->json(['asignaciones' => $proyectos]);
    }

    public function misEntregables(Request $request): JsonResponse
    {
        $entregables = Entregable::where('responsable_id', $request->user()->id)
            ->with(['proyecto:id,codigo,nombre', 'perfilProfesional:id,nombre'])
            ->orderBy('fecha_fin_programada')
            ->paginate(15);

        return response()->json($entregables);
    }

    public function reportarAvance(Request $request, Entregable $entregable): JsonResponse
    {
        // Regla #3: solo puede modificar sus propias asignaciones
        abort_if($entregable->responsable_id !== $request->user()->id, 403, 'Esta actividad no está asignada a tu usuario.');

        // Regla #4: no puede aprobar su propia entrega (solo en_proceso o entregado)
        $datos = $request->validate([
            'estado'            => ['required', 'in:en_proceso,entregado'],
            'avance_reportado'  => ['required', 'numeric', 'min:0', 'max:100'],
            'fecha_inicio_real' => ['nullable', 'date'],
            'fecha_fin_real'    => ['nullable', 'date'],
            'resumen_reporte'   => ['nullable', 'string'],
        ]);

        $anterior = $entregable->only(['estado', 'avance_reportado']);

        $entregable->update([
            'estado'            => $datos['estado'],
            'avance_reportado'  => $datos['avance_reportado'],
            'fecha_inicio_real' => $datos['fecha_inicio_real'] ?? $entregable->fecha_inicio_real ?? now()->toDateString(),
            'fecha_fin_real'    => $datos['estado'] === 'entregado'
                ? ($datos['fecha_fin_real'] ?? now()->toDateString())
                : $entregable->fecha_fin_real,
            'resumen_reporte'   => $datos['resumen_reporte'] ?? $entregable->resumen_reporte,
        ]);

        AuditoriaService::registrar(
            accion: 'entregable.avance_reportado',
            entidad: $entregable,
            valoresAnteriores: $anterior,
            valoresNuevos: ['estado' => $entregable->estado, 'avance_reportado' => $entregable->avance_reportado],
            motivo: 'Reporte de avance por colaborador',
            proyectoId: $entregable->proyecto_id
        );

        return response()->json([
            'message'    => 'Avance reportado correctamente.',
            'entregable' => $entregable->fresh(),
        ]);
    }

    public function registrarHoras(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->responsable_id !== $request->user()->id, 403, 'No tienes asignado este entregable.');

        $datos = $request->validate([
            'fecha_trabajo'         => ['required', 'date', 'before_or_equal:today'],
            'horas_trabajadas'      => ['required', 'numeric', 'min:0.25', 'max:24'],
            'descripcion_actividad' => ['required', 'string', 'min:5'],
            'referencia_evidencia'  => ['nullable', 'string', 'max:255'],
        ]);

        $registro = RegistroHoras::create([
            'proyecto_id'           => $entregable->proyecto_id,
            'entregable_id'         => $entregable->id,
            'usuario_id'            => $request->user()->id,
            'perfil_profesional_id' => $entregable->perfil_profesional_id,
            'fecha_trabajo'         => $datos['fecha_trabajo'],
            'horas_trabajadas'      => $datos['horas_trabajadas'],
            'descripcion_actividad' => $datos['descripcion_actividad'],
            'referencia_evidencia'  => $datos['referencia_evidencia'] ?? null,
            'estado_aprobacion'     => 'pendiente',
        ]);

        return response()->json([
            'message'  => 'Horas registradas y enviadas a revisión del PM.',
            'registro' => $registro,
        ], 201);
    }
}