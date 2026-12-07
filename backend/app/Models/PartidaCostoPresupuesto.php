<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PartidaCostoPresupuesto extends Model
{
    protected $table = 'partidas_costo_presupuesto';

    protected $fillable = [
        'presupuesto_id',
        'categoria',
        'tipo_calculo',
        'base_porcentaje',
        'concepto',
        'descripcion',
        'criterio_asignacion',
        'cantidad',
        'precio_unitario',
        'valor_porcentaje',
        'moneda_original',
        'importe_original',
        'tipo_cambio',
        'fecha_tipo_cambio',
        'fuente_tipo_cambio',
        'total_convertido',
    ];

    protected function casts(): array
    {
        return [
            'cantidad' => 'decimal:2',
            'precio_unitario' => 'decimal:2',
            'valor_porcentaje' => 'decimal:2',
            'importe_original' => 'decimal:2',
            'tipo_cambio' => 'decimal:6',
            'fecha_tipo_cambio' => 'date',
            'total_convertido' => 'decimal:2',
        ];
    }

    public function presupuesto(): BelongsTo
    {
        return $this->belongsTo(Presupuesto::class, 'presupuesto_id');
    }
}
