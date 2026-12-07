<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class BitacoraAuditoria extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'bitacora_auditoria';

    protected $fillable = [
        'usuario_id',
        'proyecto_id',
        'accion',
        'auditable_type',
        'auditable_id',
        'valores_anteriores',
        'valores_nuevos',
        'motivo',
        'referencia_evidencia',
        'autorizado_por',
        'direccion_ip',
        'agente_usuario',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'valores_anteriores' => 'array',
            'valores_nuevos' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'usuario_id');
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function autorizador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'autorizado_por');
    }

    public function auditable(): MorphTo
    {
        return $this->morphTo();
    }
}
