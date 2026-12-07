<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MiembroProyecto extends Model
{
    protected $table = 'miembros_proyecto';

    protected $fillable = [
        'proyecto_id',
        'usuario_id',
        'perfil_profesional_id',
        'fecha_asignacion',
        'fecha_baja',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'fecha_asignacion' => 'date',
            'fecha_baja' => 'date',
            'activo' => 'boolean',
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

    public function perfilProfesional(): BelongsTo
    {
        return $this->belongsTo(PerfilProfesional::class, 'perfil_profesional_id');
    }
}
