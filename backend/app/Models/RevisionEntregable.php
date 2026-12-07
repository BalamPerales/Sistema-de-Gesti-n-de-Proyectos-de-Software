<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RevisionEntregable extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'revisiones_entregable';

    protected $fillable = [
        'entregable_id',
        'revisor_id',
        'etapa_revision',
        'decision',
        'avance_validado_asignado',
        'comentarios',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'avance_validado_asignado' => 'decimal:2',
            'created_at' => 'datetime',
        ];
    }

    public function entregable(): BelongsTo
    {
        return $this->belongsTo(Entregable::class, 'entregable_id');
    }

    public function revisor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revisor_id');
    }
}
