<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CondicionPagoPresupuesto extends Model
{
    protected $table = 'condiciones_pago_presupuesto';

    protected $fillable = [
        'presupuesto_id',
        'entregable_id',
        'tipo_pago',
        'descripcion',
        'porcentaje',
        'importe',
        'fecha_vencimiento',
        'condiciones',
        'estado',
        'importe_facturado',
        'importe_pagado',
        'fecha_pago',
    ];

    protected function casts(): array
    {
        return [
            'porcentaje' => 'decimal:2',
            'importe' => 'decimal:2',
            'fecha_vencimiento' => 'date',
            'importe_facturado' => 'decimal:2',
            'importe_pagado' => 'decimal:2',
            'fecha_pago' => 'date',
        ];
    }

    public function presupuesto(): BelongsTo
    {
        return $this->belongsTo(Presupuesto::class, 'presupuesto_id');
    }

    public function entregable(): BelongsTo
    {
        return $this->belongsTo(Entregable::class, 'entregable_id');
    }
}
