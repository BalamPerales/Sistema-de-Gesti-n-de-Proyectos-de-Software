<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvitacionCliente extends Model
{
    protected $table = 'invitaciones_cliente';

    protected $fillable = [
        'proyecto_id',
        'usuario_id',
        'email',
        'token',
        'vigente_desde',
        'vigente_hasta',
        'estado',
        'invitado_por',
        'revocado_por',
        'revocado_en',
        'motivo_revocacion',
    ];

    protected function casts(): array
    {
        return [
            'vigente_desde' => 'datetime',
            'vigente_hasta' => 'datetime',
            'revocado_en' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'usuario_id');
    }

    public function invitadoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'invitado_por');
    }

    public function revocadoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revocado_por');
    }

    public function estaVigente(): bool
    {
        $ahora = now();

        return $this->estado === 'activo'
            && $this->revocado_en === null
            && $this->vigente_desde <= $ahora
            && $this->vigente_hasta >= $ahora;
    }
}
