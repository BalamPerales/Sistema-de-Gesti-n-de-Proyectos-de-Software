<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Rol extends Model
{
    protected $table = 'roles';

    public const ADMINISTRADOR = 'administrador';
    public const PROJECT_MANAGER = 'project_manager';
    public const COLABORADOR = 'colaborador';
    public const CLIENTE = 'cliente';

    protected $fillable = [
        'clave',
        'nombre',
        'descripcion',
    ];

    public function usuarios(): HasMany
    {
        return $this->hasMany(Usuario::class, 'rol_id');
    }
}
