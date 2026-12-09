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
    private function verificarAccesoProyecto(int $usuarioId, int $proyectoId): void
    {
        $invitacion = InvitacionCliente::where('usuario_id', $usuarioId)
            ->where('proyecto_id', $proyectoId)
            ->latest()
            ->first();

        abort_if(!$invitacion || !$invitacion->estaVigente(), 403, 'Tu acceso temporal a este proyecto no está vigente.');
    }

    public function proyectosAutorizados(Request $request): JsonResponse
    {
        $invitaciones = InvitacionCliente::where('usuario_id', $request->user()->id)
            ->where('estado', 'activo')
            ->whereNull('revocado_en')
            ->where('vigente_hasta', '>=', now())
            ->with('proyecto:id,codigo,nombre,descripcion,objetivo,estado,fecha_inicio_programada,fecha_fin_programada')
            ->get();

        return response()->json(['proyectos' => $invitaciones]);
    }

    public function verProyecto(Request $request, Proyecto $proyecto): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $proyecto->id);

        $proyecto->load([
            'projectManager:id,nombre,email',
            'presupuestoVigente.partidasManoObra.perfilProfesional:id,nombre',
            'presupuestoVigente.partidasCosto',
            'presupuestoVigente.condicionesPago',
            'entregables' => fn($q) => $q->where('requiere_aprobacion_cliente', true),
            'solicitudesModificacion' => fn($q) => $q->where('requiere_aprobacion_cliente', true),
        ]);

        return response()->json([
            'proyecto'        => $proyecto->only([
                'id', 'codigo', 'nombre', 'descripcion', 'objetivo',
                'alcance', 'criterios_aceptacion', 'estado',
                'fecha_inicio_programada', 'fecha_fin_programada',
            ]),
            'project_manager' => $proyecto->projectManager,
            'avance_validado' => $proyecto->avanceGeneralValidado(),
            'presupuesto'     => $proyecto->presupuestoVigente,
            'entregables'     => $proyecto->entregables,
            'modificaciones'  => $proyecto->solicitudesModificacion,
        ]);
    }

    public function dictaminarEntregable(Request $request, Entregable $entregable): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $entregable->proyecto_id);

        abort_if(!$entregable->requiere_aprobacion_cliente, 422, 'Este entregable no requiere aprobación del cliente.');
        // La aprobación del cliente no sustituye la validación interna del PM
        abort_if($entregable->estado !== 'aprobado', 422, 'El entregable debe ser validado internamente por el PM antes de tu revisión.');

        $datos = $request->validate([
            'decision'    => ['required', 'in:aprobado,rechazado'],
            'comentarios' => ['required_if:decision,rechazado', 'nullable', 'string'],
        ]);

        $anterior = $entregable->estado_aprobacion_cliente;

        $entregable->update([
            'estado_aprobacion_cliente' => $datos['decision'],
            'estado'                    => $datos['decision'] === 'rechazado' ? 'requiere_correcciones' : 'aprobado',
            'revisado_cliente_por'      => $request->user()->id,
            'revisado_cliente_en'       => now(),
        ]);

        RevisionEntregable::create([
            'entregable_id'  => $entregable->id,
            'revisor_id'     => $request->user()->id,
            'etapa_revision' => 'cliente',
            'decision'       => $datos['decision'],
            'comentarios'    => $datos['comentarios'] ?? null,
        ]);

        AuditoriaService::registrar(
            accion: "entregable.{$datos['decision']}_cliente",
            entidad: $entregable,
            valoresAnteriores: ['estado_aprobacion_cliente' => $anterior],
            valoresNuevos: ['estado_aprobacion_cliente' => $datos['decision']],
            motivo: $datos['comentarios'] ?? 'Dictamen del cliente sobre entregable',
            proyectoId: $entregable->proyecto_id
        );

        return response()->json([
            'message'    => "Entregable {$datos['decision']} por el cliente.",
            'entregable' => $entregable->fresh(),
        ]);
    }

    public function dictaminarModificacion(Request $request, SolicitudModificacion $solicitud): JsonResponse
    {
        $this->verificarAccesoProyecto($request->user()->id, $solicitud->proyecto_id);

        abort_if($solicitud->estado !== 'pendiente_cliente', 422, 'Esta solicitud no está pendiente de revisión por el cliente.');

        $datos = $request->validate([
            'decision'    => ['required', 'in:aprobada,rechazada'],
            'comentarios' => ['required_if:decision,rechazada', 'nullable', 'string'],
        ]);

        $anterior = $solicitud->estado;

        $solicitud->update([
            'estado'               => $datos['decision'],
            'revisado_cliente_por' => $request->user()->id,
            'revisado_cliente_en'  => now(),
            'comentarios_cliente'  => $datos['comentarios'] ?? null,
        ]);

        AuditoriaService::registrar(
            accion: "modificacion.{$datos['decision']}_cliente",
            entidad: $solicitud,
            valoresAnteriores: ['estado' => $anterior],
            valoresNuevos: ['estado' => $datos['decision']],
            motivo: $datos['comentarios'] ?? "Solicitud {$solicitud->folio} {$datos['decision']} por el cliente",
            proyectoId: $solicitud->proyecto_id
        );

        return response()->json([
            'message'   => "Solicitud de modificación {$datos['decision']}.",
            'solicitud' => $solicitud->fresh(),
        ]);
    }
}