<?php

namespace App\Http\Controllers\Api\Pm;

use App\Http\Controllers\Controller;
use App\Models\InvitacionCliente;
use App\Models\MiembroProyecto;
use App\Models\Proyecto;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class PmProyectoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $proyectos = Proyecto::where('project_manager_id', $request->user()->id)
            ->withCount(['entregables', 'miembros'])
            ->with('presupuestoVigente:id,proyecto_id,numero_version,precio_total_propuesta,moneda,estado')
            ->latest()
            ->paginate(15);

        $proyectos->getCollection()->transform(function (Proyecto $proyecto) {
            $proyecto->avance_validado = $proyecto->avanceGeneralValidado();
            return $proyecto;
        });

        return response()->json($proyectos);
    }

    public function store(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'codigo'                  => ['required', 'string', 'max:50', 'unique:proyectos,codigo'],
            'nombre'                  => ['required', 'string', 'max:200'],
            'descripcion'             => ['nullable', 'string'],
            'objetivo'                => ['nullable', 'string'],
            'nombre_cliente'          => ['nullable', 'string', 'max:150'],
            'organizacion_cliente'    => ['nullable', 'string', 'max:150'],
            'alcance'                 => ['nullable', 'string'],
            'requerimientos'          => ['nullable', 'string'],
            'supuestos'               => ['nullable', 'string'],
            'restricciones'           => ['nullable', 'string'],
            'criterios_aceptacion'    => ['nullable', 'string'],
            'tecnologias'             => ['nullable', 'array'],
            'url_repositorio'         => ['nullable', 'url', 'max:255'],
            'fecha_inicio_programada' => ['nullable', 'date'],
            'fecha_fin_programada'    => ['nullable', 'date', 'after_or_equal:fecha_inicio_programada'],
            'prioridad'               => ['sometimes', 'in:baja,media,alta,critica'],
        ]);

        $proyecto = Proyecto::create([
            ...$datos,
            'project_manager_id' => $request->user()->id,
            'creado_por'         => $request->user()->id,
            'estado'             => 'planeacion',
        ]);

        AuditoriaService::registrar(
            accion: 'proyecto.creado',
            entidad: $proyecto,
            valoresNuevos: ['codigo' => $proyecto->codigo, 'nombre' => $proyecto->nombre],
            motivo: 'Registro inicial de proyecto por PM',
            proyectoId: $proyecto->id
        );

        return response()->json(['message' => 'Proyecto creado.', 'proyecto' => $proyecto], 201);
    }

    public function show(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403, 'No eres el PM de este proyecto.');

        $proyecto->load([
            'miembros.usuario:id,nombre,email',
            'miembros.perfilProfesional:id,clave,nombre',
            'entregables.responsable:id,nombre',
            'presupuestos',
            'invitacionesCliente',
        ]);
        $proyecto->avance_validado = $proyecto->avanceGeneralValidado();

        return response()->json(['proyecto' => $proyecto]);
    }

    public function update(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'nombre'                  => ['sometimes', 'string', 'max:200'],
            'descripcion'             => ['nullable', 'string'],
            'objetivo'                => ['nullable', 'string'],
            'nombre_cliente'          => ['nullable', 'string', 'max:150'],
            'organizacion_cliente'    => ['nullable', 'string', 'max:150'],
            'alcance'                 => ['nullable', 'string'],
            'requerimientos'          => ['nullable', 'string'],
            'supuestos'               => ['nullable', 'string'],
            'restricciones'           => ['nullable', 'string'],
            'criterios_aceptacion'    => ['nullable', 'string'],
            'tecnologias'             => ['nullable', 'array'],
            'url_repositorio'         => ['nullable', 'url', 'max:255'],
            'fecha_inicio_programada' => ['nullable', 'date'],
            'fecha_fin_programada'    => ['nullable', 'date'],
            'fecha_inicio_real'       => ['nullable', 'date'],
            'fecha_fin_real'          => ['nullable', 'date'],
            'estado'                  => ['sometimes', 'in:planeacion,activo,en_pausa,cancelacion_solicitada,cerrado'],
            'prioridad'               => ['sometimes', 'in:baja,media,alta,critica'],
        ]);

        $anterior = $proyecto->only(array_keys($datos));
        $proyecto->update($datos);

        AuditoriaService::registrar(
            accion: 'proyecto.actualizado',
            entidad: $proyecto,
            valoresAnteriores: $anterior,
            valoresNuevos: $datos,
            motivo: 'Actualización de ficha/configuración del proyecto',
            proyectoId: $proyecto->id
        );

        return response()->json(['message' => 'Proyecto actualizado.', 'proyecto' => $proyecto]);
    }

    public function asignarMiembro(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'usuario_id'            => ['required', 'exists:usuarios,id'],
            'perfil_profesional_id' => ['required', 'exists:perfiles_profesionales,id'],
            'fecha_asignacion'      => ['nullable', 'date'],
        ]);

        $miembro = MiembroProyecto::updateOrCreate(
            [
                'proyecto_id'           => $proyecto->id,
                'usuario_id'            => $datos['usuario_id'],
                'perfil_profesional_id' => $datos['perfil_profesional_id'],
            ],
            [
                'fecha_asignacion' => $datos['fecha_asignacion'] ?? now()->toDateString(),
                'fecha_baja'       => null,
                'activo'           => true,
            ]
        );

        return response()->json([
            'message' => 'Colaborador asignado al proyecto.',
            'miembro' => $miembro->load(['usuario:id,nombre,email', 'perfilProfesional:id,clave,nombre']),
        ], 201);
    }

    public function invitarCliente(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'nombre_cliente' => ['required', 'string', 'max:150'],
            'email'          => ['required', 'email', 'max:150'],
            'vigente_desde'  => ['nullable', 'date'],
            'vigente_hasta'  => ['required', 'date', 'after:now'],
        ]);

        $rolCliente = Rol::where('clave', 'cliente')->firstOrFail();

        $usuarioCliente = Usuario::firstOrCreate(
            ['email' => $datos['email']],
            [
                'nombre'   => $datos['nombre_cliente'],
                'password' => Hash::make(Str::random(16)),
                'rol_id'   => $rolCliente->id,
                'estado'   => 'activo',
            ]
        );

        $invitacion = InvitacionCliente::create([
            'proyecto_id'   => $proyecto->id,
            'usuario_id'    => $usuarioCliente->id,
            'email'         => $datos['email'],
            'token'         => Str::random(64),
            'vigente_desde' => $datos['vigente_desde'] ?? now(),
            'vigente_hasta' => $datos['vigente_hasta'],
            'estado'        => 'activo',
            'invitado_por'  => $request->user()->id,
        ]);

        AuditoriaService::registrar(
            accion: 'cliente.invitado',
            entidad: $invitacion,
            valoresNuevos: ['email' => $datos['email'], 'vigente_hasta' => $datos['vigente_hasta']],
            motivo: 'Invitación temporal generada para revisión de cliente',
            proyectoId: $proyecto->id
        );

        return response()->json([
            'message'    => 'Invitación temporal creada.',
            'invitacion' => $invitacion,
        ], 201);
    }
}