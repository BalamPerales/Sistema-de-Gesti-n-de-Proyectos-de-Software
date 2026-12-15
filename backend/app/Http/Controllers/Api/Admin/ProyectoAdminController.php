<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BitacoraAuditoria;
use App\Models\Proyecto;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProyectoAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Proyecto::with(['projectManager:id,nombre,email', 'presupuestoVigente'])
            ->withCount(['miembros', 'entregables']);

        if ($request->filled('estado')) {
            $query->where('estado', $request->string('estado'));
        }

        if ($request->filled('buscar')) {
            $buscar = '%' . $request->string('buscar') . '%';
            $query->where(function ($q) use ($buscar) {
                $q->where('codigo', 'like', $buscar)
                    ->orWhere('nombre', 'like', $buscar)
                    ->orWhere('nombre_cliente', 'like', $buscar);
            });
        }

        $perPage = min(max((int) $request->integer('per_page', 50), 1), 200);
        $proyectos = $query->latest()->paginate($perPage);

        $proyectos->getCollection()->transform(fn (Proyecto $proyecto) => $this->formatearProyecto($proyecto));

        return response()->json($proyectos);
    }

    public function solicitudesCancelacion(Request $request): JsonResponse
    {
        $proyectosPendientesOProbados = Proyecto::with(['projectManager:id,nombre,email'])
            ->where(function ($q) {
                $q->whereIn('estado', ['cancelacion_solicitada', 'cancelado'])
                    ->orWhereNotNull('motivo_cancelacion');
            })
            ->latest('updated_at')
            ->get();

        $ids = $proyectosPendientesOProbados->pluck('id');
        $rechazadasPorProyecto = BitacoraAuditoria::whereIn('proyecto_id', $ids)
            ->where('accion', 'proyecto.cancelacion_rechazada')
            ->latest('created_at')
            ->get()
            ->keyBy('proyecto_id');

        $solicitudes = $proyectosPendientesOProbados
            ->map(function (Proyecto $proyecto) use ($rechazadasPorProyecto) {
                $status = match ($proyecto->estado) {
                    'cancelacion_solicitada' => 'pending',
                    'cancelado'              => 'approved',
                    default                  => $rechazadasPorProyecto->has($proyecto->id) ? 'rejected' : null,
                };

                if ($status === null) {
                    return null;
                }

                return [
                    'id'           => $proyecto->id,
                    'projectId'    => $proyecto->id,
                    'projectCode'  => $proyecto->codigo,
                    'projectName'  => $proyecto->nombre,
                    'requestedBy'  => $proyecto->projectManager?->nombre ?? 'Project Manager',
                    'reason'       => $proyecto->motivo_cancelacion ?? 'Sin motivo registrado',
                    'requestedAt'  => optional($proyecto->updated_at)->toIso8601String(),
                    'status'       => $status,
                    'estado'       => $proyecto->estado,
                    'decisionNote' => $rechazadasPorProyecto->get($proyecto->id)?->motivo,
                ];
            })
            ->filter()
            ->values();

        if ($request->filled('status') && $request->string('status') !== 'all') {
            $filtro = (string) $request->string('status');
            $solicitudes = $solicitudes->where('status', $filtro)->values();
        }

        return response()->json(['solicitudes' => $solicitudes, 'data' => $solicitudes]);
    }

    public function dictaminarCancelacion(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if(
            $proyecto->estado !== 'cancelacion_solicitada',
            422,
            'Este proyecto no tiene una solicitud de cancelación pendiente.'
        );

        $decisionRaw = $request->input('decision') ?? $request->input('status');
        $decisionNormalizada = match ($decisionRaw) {
            'approved', 'aprobar'  => 'aprobar',
            'rejected', 'rechazar' => 'rechazar',
            default                => $decisionRaw,
        };

        $request->merge([
            'decision'          => $decisionNormalizada,
            'comentarios_admin' => $request->input('comentarios_admin') ?? $request->input('decisionReason'),
        ]);

        $datos = $request->validate([
            'decision'          => ['required', 'in:aprobar,rechazar'],
            'comentarios_admin' => ['required', 'string', 'min:5'],
        ]);

        $estadoAnterior = $proyecto->estado;
        $esAprobada = $datos['decision'] === 'aprobar';
        $nuevoEstado = $esAprobada ? 'cancelado' : 'en_ejecucion';

        $proyecto->update([
            'estado'                   => $nuevoEstado,
            'cancelacion_aprobada_por' => $esAprobada ? $request->user()->id : null,
            'cancelado_en'             => $esAprobada ? now() : null,
        ]);

        AuditoriaService::registrar(
            accion: $esAprobada
                ? 'proyecto.cancelacion_aprobada'
                : 'proyecto.cancelacion_rechazada',
            entidad: $proyecto,
            valoresAnteriores: ['estado' => $estadoAnterior],
            valoresNuevos: ['estado' => $nuevoEstado],
            motivo: $datos['comentarios_admin'],
            proyectoId: $proyecto->id
        );

        $proyectoActualizado = $proyecto->fresh(['projectManager:id,nombre,email']);

        return response()->json([
            'message' => $esAprobada
                ? 'Cancelación del proyecto aprobada.'
                : 'Solicitud de cancelación rechazada; el proyecto continúa activo.',
            'proyecto' => $proyectoActualizado,
            'data'     => [
                'id'           => $proyectoActualizado->id,
                'projectId'    => $proyectoActualizado->id,
                'projectCode'  => $proyectoActualizado->codigo,
                'projectName'  => $proyectoActualizado->nombre,
                'requestedBy'  => $proyectoActualizado->projectManager?->nombre ?? 'Project Manager',
                'reason'       => $proyectoActualizado->motivo_cancelacion ?? 'Sin motivo registrado',
                'requestedAt'  => optional($proyectoActualizado->updated_at)->toIso8601String(),
                'status'       => $esAprobada ? 'approved' : 'rejected',
                'estado'       => $proyectoActualizado->estado,
                'decisionNote' => $datos['comentarios_admin'],
            ],
        ]);
    }

    private function formatearProyecto(Proyecto $proyecto): Proyecto
    {
        $avance = $proyecto->avanceGeneralValidado();
        $presupuesto = (float) ($proyecto->presupuestoVigente?->precio_total_propuesta
            ?? $proyecto->presupuestoVigente?->costo_total_estimado
            ?? 0);

        $etiquetasEstado = [
            'planeacion'             => 'Planeación',
            'en_ejecucion'           => 'En ejecución',
            'pausado'                => 'En pausa',
            'en_cierre'              => 'En cierre',
            'cancelacion_solicitada' => 'Cancelación solicitada',
            'cerrado'                => 'Cerrado',
            'cancelado'              => 'Cancelado',
        ];

        $proyecto->avance_general_validado = $avance;
        $proyecto->code = $proyecto->codigo;
        $proyecto->name = $proyecto->nombre;
        $proyecto->manager = $proyecto->projectManager?->nombre ?? 'Sin asignar';
        $proyecto->status = $etiquetasEstado[$proyecto->estado] ?? ucfirst(str_replace('_', ' ', (string) $proyecto->estado));
        $proyecto->progress = $avance;
        $proyecto->budget = $presupuesto;
        $proyecto->updatedAt = optional($proyecto->updated_at)->toIso8601String();

        return $proyecto;
    }
}