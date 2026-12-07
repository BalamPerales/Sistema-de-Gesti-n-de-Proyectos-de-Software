<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Presupuesto extends Model
{
    protected $table = 'presupuestos';

    protected $fillable = [
        'proyecto_id',
        'numero_version',
        'es_original',
        'es_vigente',
        'estado',
        'moneda',
        'total_mano_obra',
        'total_costos_directos',
        'total_costos_indirectos',
        'total_cargos_adicionales',
        'monto_contingencias',
        'costo_total_estimado',
        'modo_precio',
        'porcentaje_margen',
        'monto_margen',
        'subtotal_antes_impuestos',
        'tratamiento_fiscal',
        'porcentaje_impuestos',
        'monto_impuestos',
        'precio_total_propuesta',
        'supuestos',
        'desglose_formulas',
        'solicitud_modificacion_origen_id',
        'creado_por',
        'autorizado_por',
        'autorizado_en',
    ];

    protected function casts(): array
    {
        return [
            'numero_version' => 'integer',
            'es_original' => 'boolean',
            'es_vigente' => 'boolean',
            'total_mano_obra' => 'decimal:2',
            'total_costos_directos' => 'decimal:2',
            'total_costos_indirectos' => 'decimal:2',
            'total_cargos_adicionales' => 'decimal:2',
            'monto_contingencias' => 'decimal:2',
            'costo_total_estimado' => 'decimal:2',
            'porcentaje_margen' => 'decimal:2',
            'monto_margen' => 'decimal:2',
            'subtotal_antes_impuestos' => 'decimal:2',
            'porcentaje_impuestos' => 'decimal:2',
            'monto_impuestos' => 'decimal:2',
            'precio_total_propuesta' => 'decimal:2',
            'desglose_formulas' => 'array',
            'autorizado_en' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function solicitudModificacionOrigen(): BelongsTo
    {
        return $this->belongsTo(SolicitudModificacion::class, 'solicitud_modificacion_origen_id');
    }

    public function creador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'creado_por');
    }

    public function autorizador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'autorizado_por');
    }

    public function partidasManoObra(): HasMany
    {
        return $this->hasMany(PartidaManoObraPresupuesto::class, 'presupuesto_id');
    }

    public function partidasCosto(): HasMany
    {
        return $this->hasMany(PartidaCostoPresupuesto::class, 'presupuesto_id');
    }

    public function condicionesPago(): HasMany
    {
        return $this->hasMany(CondicionPagoPresupuesto::class, 'presupuesto_id');
    }
}
