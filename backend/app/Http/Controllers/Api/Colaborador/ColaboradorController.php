<?php

namespace App\Http\Controllers\Api\Colaborador;

use App\Http\Controllers\Controller;
use App\Models\Entregable;
use App\Models\Proyecto;
use App\Models\RegistroHoras;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ColaboradorController extends Controller
{
    public function misProyectos(Request $request): JsonResponse
    {
        $proyectos = Proyecto::whereHas('miembros', function ($query) use ($request) {
            $query->where('usuario_id', $request->user()->id)->where('activo', true);
        })
            ->with('projectManager:id,nombre,email')
            ->get();

        $proyectos->transform(function (Proyecto $proyecto) {
            $proyecto->avance_general_validado = $proyecto->avanceGeneralValidado();
            return $proyecto;
        });

        return response()->json(['proyectos' => $proyectos]);
    }

    public function misEntregables(Request $request): JsonResponse
    {
        $entregables = Entregable::where('responsable_id', $request->user()->id)
            ->with(['proyecto:id,codigo,nombre,estado', 'revisiones'])
            ->latest()
            ->get();

        return response()->json(['entregables' => $entregables]);
    }

    public function reportarAvance(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->responsable_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'avance_reportado' => ['required', 'numeric', 'min:0', 'max:100'],
            'enviar_a_revision' => ['boolean'],
        ]);

        $enviarRevision = $datos['enviar_a_revision'] ?? false;

        $entregable->update([
            'avance_reportado' => $datos['avance_reportado'],
            'estado'           => $enviarRevision ? 'en_revision' : 'en_progreso',
        ]);

        return response()->json([
            'message'    => $enviarRevision
                ? 'Entregable enviado a validación del Project Manager.'
                : 'Avance reportado guardado.',
            'entregable' => $entregable->fresh(),
        ]);
    }

    public function registrarHoras(Request $request, Entregable $entregable): JsonResponse
    {
        abort_if($entregable->responsable_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'fecha_trabajo'          => ['required', 'date'],
            'horas'                  => ['required', 'numeric', 'min:0.25', 'max:24'],
            'descripcion_actividad'  => ['required', 'string', 'max:1000'],
        ]);

        $registro = RegistroHoras::create([
            'proyecto_id'           => $entregable->proyecto_id,
            'entregable_id'         => $entregable->id,
            'usuario_id'            => $request->user()->id,
            'fecha_trabajo'         => $datos['fecha_trabajo'],
            'horas'                 => $datos['horas'],
            'descripcion_actividad' => $datos['descripcion_actividad'],
            'estado_aprobacion'     => 'pendiente',
        ]);

        return response()->json(['message' => 'Horas registradas y pendientes de aprobación.', 'registro' => $registro], 201);
    }

    public function misHoras(Request $request): JsonResponse
    {
        $horas = RegistroHoras::where('usuario_id', $request->user()->id)
            ->with(['proyecto:id,codigo,nombre', 'entregable:id,titulo'])
            ->latest('fecha_trabajo')
            ->paginate(20);

        return response()->json($horas);
    }
}