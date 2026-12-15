<?php

namespace App\Http\Controllers\Api\Colaborador;

use App\Http\Controllers\Controller;
use App\Models\Entregable;
use App\Models\MiembroProyecto;
use App\Models\PerfilProfesional;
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
        $usuario = $request->user();
        abort_if($entregable->responsable_id !== $usuario->id, 403);

        $datos = $request->validate([
            'fecha_trabajo'         => ['required', 'date'],
            'horas'                 => ['required_without:horas_trabajadas', 'nullable', 'numeric', 'min:0.25', 'max:24'],
            'horas_trabajadas'      => ['required_without:horas', 'nullable', 'numeric', 'min:0.25', 'max:24'],
            'descripcion_actividad' => ['required', 'string', 'max:1000'],
            'perfil_profesional_id' => ['nullable', 'exists:perfiles_profesionales,id'],
            'referencia_evidencia'  => ['nullable', 'string', 'max:255'],
        ]);

        $perfilId = $datos['perfil_profesional_id']
            ?? $entregable->perfil_profesional_id
            ?? MiembroProyecto::where('proyecto_id', $entregable->proyecto_id)
                ->where('usuario_id', $usuario->id)
                ->where('activo', true)
                ->value('perfil_profesional_id')
            ?? $usuario->perfilesProfesionales()
                ->orderByPivot('es_principal', 'desc')
                ->value('perfiles_profesionales.id')
            ?? PerfilProfesional::where('activo', true)->value('id');

        if (! $perfilId) {
            return response()->json([
                'message' => 'No se encontró un perfil profesional asociado para registrar las horas.',
            ], 422);
        }

        $horasTrabajadas = $datos['horas'] ?? $datos['horas_trabajadas'];

        $registro = RegistroHoras::create([
            'proyecto_id'           => $entregable->proyecto_id,
            'entregable_id'         => $entregable->id,
            'usuario_id'            => $usuario->id,
            'perfil_profesional_id' => $perfilId,
            'fecha_trabajo'         => $datos['fecha_trabajo'],
            'horas_trabajadas'      => $horasTrabajadas,
            'descripcion_actividad' => $datos['descripcion_actividad'],
            'referencia_evidencia'  => $datos['referencia_evidencia'] ?? null,
            'estado_aprobacion'     => 'pendiente',
        ]);

        $registro->load(['proyecto:id,codigo,nombre', 'entregable:id,titulo,avance_reportado,avance_validado']);

        return response()->json(['message' => 'Horas registradas y pendientes de aprobación.', 'registro' => $registro], 201);
    }

    public function misHoras(Request $request): JsonResponse
    {
        $horas = RegistroHoras::where('usuario_id', $request->user()->id)
            ->with([
                'proyecto:id,codigo,nombre',
                'entregable:id,titulo,avance_reportado,avance_validado',
                'perfilProfesional:id,codigo,nombre',
            ])
            ->latest('fecha_trabajo')
            ->paginate(20);

        return response()->json($horas);
    }
}