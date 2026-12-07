<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GastoEjecutado extends Model
{
    protected $table = 'gastos_ejecutados';

    protected $fillable = [
        'proyecto_id',
        'partida_costo_presupuesto_id',
        'categoria',
        'etapa',
        'concepto',
        'proveedor',
        'moneda_original',
        'importe_original',
        'tipo_cambio',
        'importe_convertido',
        'fecha_gasto',
        'registrado_por',
        'notas',
    ];

    protected function casts(): array
    {
        return [
            'importe_original' => 'decimal:2',
            'tipo_cambio' => 'decimal:6',
            'importe_convertido' => 'decimal:2',
            'fecha_gasto' => 'date',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function partidaCostoPresupuesto(): BelongsTo
    {
        return $this->belongsTo(PartidaCostoPresupuesto::class, 'partida_costo_presupuesto_id');
    }

    public function registradoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'registrado_por');
    }
}
