<?php

namespace App\Models;

use Database\Factories\UsuarioFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    /** @use HasFactory<UsuarioFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $table = 'usuarios';

    protected $fillable = [
        'rol_id',
        'nombre',
        'email',
        'password',
        'estado',
        'ultimo_acceso_en',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'ultimo_acceso_en' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function rol(): BelongsTo
    {
        return $this->belongsTo(Rol::class, 'rol_id');
    }

    public function tieneRol(string $clave): bool
    {
        $equivalencias = [
            'admin'           => Rol::ADMINISTRADOR,
            'administrador'   => Rol::ADMINISTRADOR,
            'pm'              => Rol::PROJECT_MANAGER,
            'project_manager' => Rol::PROJECT_MANAGER,
            'colaborador'     => Rol::COLABORADOR,
            'cliente'         => Rol::CLIENTE,
        ];

        $claveBuscada = $equivalencias[$clave] ?? $clave;
        $relacionRol = $this->getRelationValue('rol') ?? $this->rol()->first();

        if ($relacionRol instanceof Rol) {
            return $relacionRol->clave === $claveBuscada;
        }

        return ($this->attributes['rol'] ?? null) === $claveBuscada;
    }

    public function perfilesProfesionales(): BelongsToMany
    {
        return $this->belongsToMany(
            PerfilProfesional::class,
            'usuario_perfil_profesional',
            'usuario_id',
            'perfil_profesional_id'
        )
            ->withPivot('es_principal')
            ->withTimestamps();
    }

    public function proyectosDirigidos(): HasMany
    {
        return $this->hasMany(Proyecto::class, 'project_manager_id');
    }

    public function participacionesProyecto(): HasMany
    {
        return $this->hasMany(MiembroProyecto::class, 'usuario_id');
    }

    public function entregablesAsignados(): HasMany
    {
        return $this->hasMany(Entregable::class, 'responsable_id');
    }

    public function registrosHoras(): HasMany
    {
        return $this->hasMany(RegistroHoras::class, 'usuario_id');
    }

    public function invitacionesCliente(): HasMany
    {
        return $this->hasMany(InvitacionCliente::class, 'usuario_id');
    }

    public function registrosAuditoria(): HasMany
    {
        return $this->hasMany(BitacoraAuditoria::class, 'usuario_id');
    }
}
