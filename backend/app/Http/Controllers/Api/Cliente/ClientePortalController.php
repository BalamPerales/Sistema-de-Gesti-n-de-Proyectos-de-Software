<?php

namespace App\Http\Controllers\Api\Cliente;

use App\Http\Controllers\Controller;
use App\Models\Entregable;
use App\Models\InvitacionCliente;
use App\Models\Proyecto;
use App\Models\RevisionEntregable;
use App\Models\SolicitudModificacion;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientePortalController extends Controller
{
    public function proyectosAutorizados(Request $request): JsonResponse
    {
        $invitaciones = InvitacionCliente::where('usuario_id', $request->user()->id)
            ->where('estado', 'activo')
            ->where('vigente_hasta', '>', now())
            ->with('proyecto.projectManager:id,nombre,email')
            ->get();

        $proyectos = $invitaciones->map(function (InvitacionCliente $inv) {
            $proyecto = $inv->proyecto;
            $proyecto->avance_general_validado = $proyecto->avanceGeneralValidado();
            $proyecto->invitacion_vigente_hasta = $inv->vigente_hasta;
            return $proyecto;
        });

        return response()->json(['proyectos' => $proyectos]);
    }

    public function verProyecto(Request $request, Proyecto $proyecto): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $proyecto->id);

        $proyecto->load([
            'projectManager:id,nombre,email',
            'entregables' => fn ($q) => $q->where('requiere_aprobacion_cliente', true)->with('revisiones'),
            'presupuestoVigente.partidasManoObra.perfilProfesional',
            'presupuestoVigente.partidasCosto',
            'presupuestoVigente.condicionesPago',
            'solicitudesModificacion' => fn ($q) => $q->where('requiere_aprobacion_cliente', true),
        ]);

        return response()->json([
            'proyecto'       => $proyecto,
            'avance_general' => $proyecto->avanceGeneralValidado(),
        ]);
    }

    public function historialRevisiones(Request $request, Proyecto $proyecto): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $proyecto->id);

        $revisiones = RevisionEntregable::whereHas('entregable', fn ($q) => $q->where('proyecto_id', $proyecto->id))
            ->with(['entregable:id,titulo', 'revisor:id,nombre'])
            ->latest()
            ->get();

        return response()->json(['revisiones' => $revisiones]);
    }

    public function dictaminarEntregable(Request $request, Entregable $entregable): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $entregable->proyecto_id);
        abort_if(!$entregable->requiere_aprobacion_cliente, 403, 'Este entregable no requiere aprobación del cliente.');

        $datos = $request->validate([
            'decision'    => ['required', 'in:aprobado,rechazado,requiere_correcciones'],
            'comentarios' => ['nullable', 'string'],
        ]);

        $estadoCliente = $datos['decision'] === 'aprobado' ? 'aprobada' : 'rechazada';

        $entregable->update([
            'estado_aprobacion_cliente' => $estadoCliente,
            'aprobado_cliente_por'      => $request->user()->id,
            'aprobado_cliente_en'       => now(),
        ]);

        RevisionEntregable::create([
            'entregable_id'            => $entregable->id,
            'revisor_id'               => $request->user()->id,
            'etapa_revision'           => 'aprobacion_cliente',
            'decision'                 => $datos['decision'],
            'avance_validado_asignado' => $entregable->avance_validado,
            'comentarios'              => $datos['comentarios'] ?? null,
        ]);

        AuditoriaService::registrar(
            accion: 'entregable.dictamen_cliente',
            entidad: $entregable,
            valoresNuevos: ['estado_aprobacion_cliente' => $datos['decision']],
            motivo: $datos['comentarios'] ?? 'Dictamen del cliente externo sobre entregable',
            proyectoId: $entregable->proyecto_id
        );

        return response()->json(['message' => 'Dictamen registrado correctamente.', 'entregable' => $entregable->fresh()]);
    }

    public function dictaminarModificacion(Request $request, SolicitudModificacion $solicitud): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $solicitud->proyecto_id);
        abort_if($solicitud->estado !== 'pendiente_cliente', 422, 'La solicitud no está pendiente de aprobación del cliente.');

        $datos = $request->validate([
            'estado'              => ['required', 'in:aprobada,rechazada'],
            'comentarios_cliente' => ['nullable', 'string'],
        ]);

        $solicitud->update([
            'estado'              => $datos['estado'],
            'aprobado_cliente_por' => $request->user()->id,
            'aprobado_cliente_en' => now(),
            'comentarios_cliente' => $datos['comentarios_cliente'] ?? null,
        ]);

        AuditoriaService::registrar(
            accion: 'modificacion.dictamen_cliente',
            entidad: $solicitud,
            valoresNuevos: ['estado' => $datos['estado']],
            motivo: $datos['comentarios_cliente'] ?? 'Dictamen del cliente sobre solicitud de cambio',
            proyectoId: $solicitud->proyecto_id
        );

        return response()->json(['message' => 'Solicitud dictaminada.', 'solicitud' => $solicitud->fresh()]);
    }

    private function verificarAccesoProyecto(int $usuarioId, int $proyectoId): void
    {
        $tieneAcceso = InvitacionCliente::where('usuario_id', $usuarioId)
            ->where('proyecto_id', $proyectoId)
            ->where('estado', 'activo')
            ->where('vigente_hasta', '>', now())
            ->exists();

        abort_if(!$tieneAcceso, 403, 'Tu acceso a este proyecto ha expirado o no está autorizado.');
    }
}