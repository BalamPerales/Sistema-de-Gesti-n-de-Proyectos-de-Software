<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PerfilProfesional extends Model
{
    protected $table = 'perfiles_profesionales';

    protected $fillable = [
        'codigo',
        'nombre',
        'descripcion',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'activo' => 'boolean',
        ];
    }

    public function usuarios(): BelongsToMany
    {
        return $this->belongsToMany(
            Usuario::class,
            'usuario_perfil_profesional',
            'perfil_profesional_id',
            'usuario_id'
        )
            ->withPivot('es_principal')
            ->withTimestamps();
    }

    public function tarifasReferencia(): HasMany
    {
        return $this->hasMany(TarifaReferenciaPerfil::class, 'perfil_profesional_id');
    }

    public function miembrosProyecto(): HasMany
    {
        return $this->hasMany(MiembroProyecto::class, 'perfil_profesional_id');
    }
}
