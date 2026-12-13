<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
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

        $proyectos = $query->latest()->paginate(15);

        $proyectos->getCollection()->transform(function (Proyecto $proyecto) {
            $proyecto->avance_general_validado = $proyecto->avanceGeneralValidado();
            return $proyecto;
        });

        return response()->json($proyectos);
    }

    public function dictaminarCancelacion(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if(
            $proyecto->estado !== 'cancelacion_solicitada',
            422,
            'Este proyecto no tiene una solicitud de cancelación pendiente.'
        );

        $datos = $request->validate([
            'decision'           => ['required', 'in:aprobar,rechazar'],
            'comentarios_admin'  => ['required', 'string', 'min:5'],
        ]);

        $estadoAnterior = $proyecto->estado;
        $nuevoEstado = $datos['decision'] === 'aprobar' ? 'cancelado' : 'en_ejecucion';

        $proyecto->update([
            'estado' => $nuevoEstado,
        ]);

        AuditoriaService::registrar(
            accion: $datos['decision'] === 'aprobar'
                ? 'proyecto.cancelacion_aprobada'
                : 'proyecto.cancelacion_rechazada',
            entidad: $proyecto,
            valoresAnteriores: ['estado' => $estadoAnterior],
            valoresNuevos: ['estado' => $nuevoEstado],
            motivo: $datos['comentarios_admin'],
            proyectoId: $proyecto->id
        );

        return response()->json([
            'message'  => $datos['decision'] === 'aprobar'
                ? 'Cancelación del proyecto aprobada.'
                : 'Solicitud de cancelación rechazada; el proyecto continúa activo.',
            'proyecto' => $proyecto->fresh(),
        ]);
    }
}