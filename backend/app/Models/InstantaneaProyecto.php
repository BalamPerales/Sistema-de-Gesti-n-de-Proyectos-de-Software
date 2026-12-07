<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InstantaneaProyecto extends Model
{
    public $timestamps = false;

    protected $table = 'instantaneas_proyecto';

    protected $fillable = [
        'proyecto_id',
        'tipo_documento',
        'numero_version',
        'presupuesto_id',
        'contenido',
        'notas',
        'generado_por',
        'generado_en',
    ];

    protected function casts(): array
    {
        return [
            'numero_version' => 'integer',
            'contenido' => 'array',
            'generado_en' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function presupuesto(): BelongsTo
    {
        return $this->belongsTo(Presupuesto::class, 'presupuesto_id');
    }

    public function generadoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'generado_por');
    }
}
