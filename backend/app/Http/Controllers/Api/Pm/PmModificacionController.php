<?php

namespace App\Http\Controllers\Api\Pm;

use App\Http\Controllers\Controller;
use App\Models\Proyecto;
use App\Models\SolicitudModificacion;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PmModificacionController extends Controller
{
    public function index(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $solicitudes = $proyecto->solicitudesModificacion()
            ->with(['solicitante:id,nombre', 'responsable:id,nombre'])
            ->latest()
            ->get();

        return response()->json(['solicitudes' => $solicitudes]);
    }

    public function store(Request $request, Proyecto $proyecto): JsonResponse
    {
        abort_if($proyecto->project_manager_id !== $request->user()->id, 403);

        $datos = $request->validate([
            'folio'                       => ['required', 'string', 'max:50', 'unique:solicitudes_modificacion,folio'],
            'tipo_cambio'                 => ['required', 'in:alcance,calendario,presupuesto,mixto'],
            'titulo'                      => ['required', 'string', 'max:200'],
            'descripcion'                 => ['required', 'string'],
            'justificacion'               => ['required', 'string'],
            'impacto_tecnico'             => ['nullable', 'string'],
            'impacto_dias_calendario'     => ['integer'],
            'nueva_fecha_fin_propuesta'   => ['nullable', 'date'],
            'impacto_economico'           => ['numeric'],
            'cambios_propuestos'          => ['nullable', 'array'],
            'responsable_id'              => ['required', 'exists:usuarios,id'],
            'requiere_aprobacion_cliente' => ['boolean'],
        ]);

        $requiereCliente = $datos['requiere_aprobacion_cliente'] ?? true;

        $solicitud = SolicitudModificacion::create([
            ...$datos,
            'proyecto_id'         => $proyecto->id,
            'presupuesto_base_id' => $proyecto->presupuestoVigente?->id,
            'solicitado_por'      => $request->user()->id,
            'estado'              => $requiereCliente ? 'pendiente_cliente' : 'aprobada',
            'revisado_pm_por'     => $request->user()->id,
            'revisado_pm_en'      => now(),
        ]);

        AuditoriaService::registrar(
            accion: 'modificacion.solicitada',
            entidad: $solicitud,
            valoresNuevos: ['folio' => $solicitud->folio, 'impacto_economico' => $solicitud->impacto_economico],
            motivo: $datos['justificacion'],
            proyectoId: $proyecto->id
        );

        return response()->json(['message' => 'Solicitud de modificación registrada.', 'solicitud' => $solicitud], 201);
    }
}