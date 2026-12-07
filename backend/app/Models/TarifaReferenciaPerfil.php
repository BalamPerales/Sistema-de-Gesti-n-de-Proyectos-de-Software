<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TarifaReferenciaPerfil extends Model
{
    protected $table = 'tarifas_referencia_perfil';

    protected $fillable = [
        'perfil_profesional_id',
        'tarifa',
        'unidad_tiempo',
        'equivalente_por_hora',
        'moneda',
        'fuente',
        'fecha_consulta',
        'region',
        'modalidad',
        'vigente_desde',
        'vigente_hasta',
        'activa',
        'creado_por',
    ];

    protected function casts(): array
    {
        return [
            'tarifa' => 'decimal:2',
            'equivalente_por_hora' => 'decimal:2',
            'fecha_consulta' => 'date',
            'vigente_desde' => 'date',
            'vigente_hasta' => 'date',
            'activa' => 'boolean',
        ];
    }

    public function perfilProfesional(): BelongsTo
    {
        return $this->belongsTo(PerfilProfesional::class, 'perfil_profesional_id');
    }

    public function creador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'creado_por');
    }
}
