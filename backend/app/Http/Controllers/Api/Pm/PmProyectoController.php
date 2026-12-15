<?php

namespace App\Http\Controllers\Api\Pm;

use App\Http\Controllers\Controller;
use App\Models\InvitacionCliente;
use App\Models\MiembroProyecto;
use App\Models\PerfilProfesional;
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
    public function catalogos(): JsonResponse
    {
        $perfiles = PerfilProfesional::where('activo', true)
            ->with('tarifasReferencia')
            ->orderBy('nombre')
            ->get();

        $colaboradores = Usuario::where('estado', 'activo')
            ->whereHas('rol', fn ($q) => $q->where('clave', Rol::COLABORADOR))
            ->with('perfilesProfesionales:id,codigo,nombre')
            ->select(['id', 'nombre', 'email'])
            ->orderBy('nombre')
            ->get();

        $clientes = Usuario::where('estado', 'activo')
            ->whereHas('rol', fn ($q) => $q->where('clave', Rol::CLIENTE))
            ->select(['id', 'nombre', 'email'])
            ->orderBy('nombre')
            ->get();

        return response()->json([
            'perfiles_profesionales' => $perfiles,
            'clientes' => $clientes,
            'colaboradores'          => $colaboradores,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $proyectos = Proyecto::where('project_manager_id', $request->user()->id)
            ->withCount(['miembros', 'entregables'])
            ->with('presupuestoVigente')
            ->latest()
            ->paginate(15);

        $proyectos->getCollection()->transform(function (Proyecto $proyecto) {
            $proyecto->avance_general_validado = $proyecto->avanceGeneralValidado();
            return $proyecto;
        });

        return response()->json($proyectos);
    }

    public function store(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'codigo'                   => ['required', 'string', 'max:30', 'unique:proyectos,codigo'],
            'nombre'                   => ['required', 'string', 'max:180'],
            'descripcion'              => ['required', 'string'],
            'objetivo'                 => ['required', 'string'],
            'nombre_cliente'           => ['required', 'string', 'max:150'],
            'organizacion_cliente'     => ['nullable', 'string', 'max:150'],
            'alcance'                  => ['required', 'string'],
            'requerimientos'           => ['nullable', 'string'],
            'supuestos'                => ['nullable', 'string'],
            'restricciones'            => ['nullable', 'string'],
            'criterios_aceptacion'     => ['nullable', 'string'],
            'tecnologias'              => ['nullable', 'array'],
            'url_repositorio'          => ['nullable', 'url', 'max:255'],
            'fecha_inicio_programada'  => ['required', 'date'],
            'fecha_fin_programada'     => ['required', 'date', 'after_or_equal:fecha_inicio_programada'],
            'prioridad'                => ['nullable', 'in:baja,media,alta,critica'],
        ]);

        $proyecto = Proyecto::create([
            ...$datos,
            'descripcion'             => trim((string) ($datos['descripcion'] ?? 'Sin descripción inicial')),
            'objetivo'                => trim((string) ($datos['objetivo'] ?? 'Sin objetivo definido')),
            'alcance'                 => trim((string) ($datos['alcance'] ?? $datos['descripcion'] ?? 'Por definir')),
            'fecha_inicio_programada' => $datos['fecha_inicio_programada'] ?? now()->toDateString(),
            'fecha_fin_programada'    => $datos['fecha_fin_programada'] ?? now()->addMonth()->toDateString(),
            'project_manager_id'      => $request->user()->id,
            'creado_por'              => $request->user()->id,
            'estado'                  => 'planeacion',
            'prioridad'               => $datos['prioridad'] ?? 'media',
        ]);

        AuditoriaService::registrar(
            accion: 'proyecto.creado',
            entidad: $proyecto,
            valoresNuevos: $proyecto->toArray(),
            motivo: 'Creación inicial del proyecto por Project Manager',
            proyectoId: $proyecto->id
        );

        return response()->json([
            'message'  => 'Proyecto creado correctamente.',
            'proyecto' => $proyecto,
        ], 201);
    }

    public function show(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $proyecto->load([
            'projectManager:id,nombre,email',
            'miembros.usuario:id,nombre,email',
            'miembros.perfilProfesional:id,codigo,nombre',
            'invitacionesCliente',
            'entregables' => fn ($query) => $query
                ->with('responsable:id,nombre,email')
                ->withSum(['registrosHoras as horas_aprobadas' => fn ($q) => $q->where('estado_aprobacion', 'aprobado')], 'horas_trabajadas')
                ->withSum(['registrosHoras as horas_pendientes' => fn ($q) => $q->where('estado_aprobacion', 'pendiente')], 'horas_trabajadas'),
            'presupuestos.partidasManoObra.perfilProfesional',
            'presupuestos.partidasCosto',
            'presupuestos.condicionesPago',
            'solicitudesModificacion',
            'gastosEjecutados',
        ]);

        return response()->json([
            'proyecto'       => $proyecto,
            'avance_general' => $proyecto->avanceGeneralValidado(),
            'total_gastado'  => round((float) $proyecto->gastosEjecutados->sum('importe_convertido'), 2),
        ]);
    }

    public function update(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'nombre'                  => ['sometimes', 'string', 'max:200'],
            'descripcion'             => ['nullable', 'string'],
            'objetivo'                => ['nullable', 'string'],
            'nombre_cliente'          => ['sometimes', 'string', 'max:150'],
            'organizacion_cliente'    => ['nullable', 'string', 'max:150'],
            'estado'                  => ['sometimes', 'in:planeacion,en_ejecucion,en_proceso,en_revision,en_pausa,pausado,en_cierre,cerrado'],
            'prioridad'               => ['sometimes', 'in:baja,media,alta,critica'],
            'fecha_inicio_programada' => ['nullable', 'date'],
            'fecha_fin_programada'    => ['nullable', 'date'],
            'fecha_inicio_real'       => ['nullable', 'date'],
            'fecha_fin_real'          => ['nullable', 'date'],
            'fecha_cierre_real'       => ['nullable', 'date'],
            'criterios_aceptacion'    => ['nullable', 'string'],
            'resumen_cierre'          => ['nullable', 'string'],
        ]);

        if (! empty($datos['fecha_cierre_real']) && empty($datos['fecha_fin_real'])) {
            $datos['fecha_fin_real'] = $datos['fecha_cierre_real'];
        }
        unset($datos['fecha_cierre_real']);

        if (isset($datos['estado'])) {
            $datos['estado'] = match ($datos['estado']) {
                'en_proceso'  => 'en_ejecucion',
                'en_pausa'    => 'pausado',
                'en_revision' => 'en_cierre',
                default       => $datos['estado'],
            };
        }

        $anteriores = $proyecto->only(array_keys($datos));
        $proyecto->update($datos);

        AuditoriaService::registrar(
            accion: 'proyecto.actualizado',
            entidad: $proyecto,
            valoresAnteriores: $anteriores,
            valoresNuevos: $datos,
            motivo: 'Actualización de parámetros del proyecto',
            proyectoId: $proyecto->id
        );

        return response()->json(['message' => 'Proyecto actualizado.', 'proyecto' => $proyecto->fresh()]);
    }

    public function solicitarCancelacion(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);
        abort_if(in_array($proyecto->estado, ['cerrado', 'cancelado']), 422, 'El proyecto ya está cerrado o cancelado.');

        $datos = $request->validate([
            'motivo_cancelacion' => ['required', 'string', 'min:10'],
        ]);

        $estadoAnterior = $proyecto->estado;

        $proyecto->update([
            'estado'             => 'cancelacion_solicitada',
            'motivo_cancelacion' => $datos['motivo_cancelacion'],
        ]);

        AuditoriaService::registrar(
            accion: 'proyecto.cancelacion_solicitada',
            entidad: $proyecto,
            valoresAnteriores: ['estado' => $estadoAnterior],
            valoresNuevos: ['estado' => 'cancelacion_solicitada', 'motivo_cancelacion' => $datos['motivo_cancelacion']],
            motivo: $datos['motivo_cancelacion'],
            proyectoId: $proyecto->id
        );

        return response()->json([
            'message'  => 'Solicitud de cancelación enviada al Administrador.',
            'proyecto' => $proyecto->fresh(),
        ]);
    }

    public function asignarMiembro(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'usuario_id'            => ['required', 'exists:usuarios,id'],
            'perfil_profesional_id' => ['nullable', 'exists:perfiles_profesionales,id'],
        ]);

        $miembro = MiembroProyecto::updateOrCreate(
            [
                'proyecto_id'           => $proyecto->id,
                'usuario_id'            => $datos['usuario_id'],
                'perfil_profesional_id' => $datos['perfil_profesional_id'] ?? null,
            ],
            [
                'fecha_asignacion' => now()->toDateString(),
                'fecha_baja'       => null,
                'activo'           => true,
            ]
        );

        return response()->json([
            'message' => 'Miembro asignado al equipo.',
            'miembro' => $miembro->load(['usuario:id,nombre,email', 'perfilProfesional:id,codigo,nombre']),
        ], 201);
    }

    public function removerMiembro(Request $request, Proyecto $proyecto, MiembroProyecto $miembro): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);
        abort_if($miembro->proyecto_id !== $proyecto->id, 404);

        $miembro->update([
            'activo'     => false,
            'fecha_baja' => now()->toDateString(),
        ]);

        AuditoriaService::registrar(
            accion: 'proyecto.miembro_removido',
            entidad: $miembro,
            valoresNuevos: ['activo' => false, 'fecha_baja' => $miembro->fecha_baja],
            motivo: 'Baja de colaborador en el proyecto',
            proyectoId: $proyecto->id
        );

        return response()->json(['message' => 'Colaborador dado de baja del proyecto.']);
    }

    public function invitarCliente(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'nombre_cliente' => ['required', 'string', 'max:150'],
            'email'          => ['required', 'email', 'max:150'],
            'vigente_hasta'  => ['required', 'date', 'after:now'],
        ]);

        $rolCliente = Rol::where('clave', Rol::CLIENTE)->firstOrFail();

        $usuarioCliente = Usuario::firstOrCreate(
            ['email' => $datos['email']],
            [
                'rol_id'   => $rolCliente->id,
                'nombre'   => $datos['nombre_cliente'],
                'password' => Hash::make(Str::random(16)),
                'estado'   => 'activo',
            ]
        );

        $invitacion = InvitacionCliente::create([
            'proyecto_id'   => $proyecto->id,
            'usuario_id'    => $usuarioCliente->id,
            'invitado_por'  => $request->user()->id,
            'email'         => $datos['email'],
            'token'         => hash('sha256', Str::uuid()->toString()),
            'estado'        => 'activo',
            'vigente_desde' => now(),
            'vigente_hasta' => $datos['vigente_hasta'],
        ]);

        AuditoriaService::registrar(
            accion: 'cliente.invitado',
            entidad: $invitacion,
            valoresNuevos: ['email' => $datos['email'], 'vigente_hasta' => $datos['vigente_hasta']],
            motivo: 'Generación de acceso temporal para cliente externo',
            proyectoId: $proyecto->id
        );

        return response()->json([
            'message'    => 'Invitación temporal generada para el cliente.',
            'invitacion' => $invitacion,
        ], 201);
    }

    public function revocarInvitacionCliente(Request $request, InvitacionCliente $invitacion): JsonResponse
    {
        abort_if($invitacion->proyecto->project_manager_id !== $request->user()->id, 403);

        $invitacion->update([
            'estado'       => 'revocado',
            'revocado_en'  => now(),
            'revocado_por' => $request->user()->id,
        ]);

        AuditoriaService::registrar(
            accion: 'cliente.invitacion_revocada',
            entidad: $invitacion,
            valoresNuevos: ['estado' => 'revocado'],
            motivo: 'Revocación manual de acceso temporal del cliente',
            proyectoId: $invitacion->proyecto_id
        );

        return response()->json(['message' => 'Invitación del cliente revocada.', 'invitacion' => $invitacion]);
    }
}