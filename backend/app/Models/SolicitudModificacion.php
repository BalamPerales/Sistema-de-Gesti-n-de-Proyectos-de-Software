<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class SolicitudModificacion extends Model
{
    protected $table = 'solicitudes_modificacion';

    protected $fillable = [
        'proyecto_id',
        'presupuesto_base_id',
        'folio',
        'tipo_cambio',
        'titulo',
        'descripcion',
        'justificacion',
        'impacto_tecnico',
        'impacto_dias_calendario',
        'nueva_fecha_fin_propuesta',
        'impacto_economico',
        'cambios_propuestos',
        'solicitado_por',
        'responsable_id',
        'requiere_aprobacion_cliente',
        'estado',
        'revisado_pm_por',
        'revisado_pm_en',
        'comentarios_pm',
        'revisado_cliente_por',
        'revisado_cliente_en',
        'comentarios_cliente',
    ];

    protected function casts(): array
    {
        return [
            'impacto_dias_calendario' => 'integer',
            'nueva_fecha_fin_propuesta' => 'date',
            'impacto_economico' => 'decimal:2',
            'cambios_propuestos' => 'array',
            'requiere_aprobacion_cliente' => 'boolean',
            'revisado_pm_en' => 'datetime',
            'revisado_cliente_en' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function presupuestoBase(): BelongsTo
    {
        return $this->belongsTo(Presupuesto::class, 'presupuesto_base_id');
    }

    public function presupuestoResultante(): HasOne
    {
        return $this->hasOne(Presupuesto::class, 'solicitud_modificacion_origen_id');
    }

    public function solicitante(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'solicitado_por');
    }

    public function responsable(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'responsable_id');
    }

    public function revisorPm(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revisado_pm_por');
    }

    public function revisorCliente(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revisado_cliente_por');
    }

    public function evidencias(): MorphMany
    {
        return $this->morphMany(Evidencia::class, 'evidenciable');
    }
}
