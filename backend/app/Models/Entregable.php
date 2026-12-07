<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Entregable extends Model
{
    use SoftDeletes;

    protected $table = 'entregables';

    protected $fillable = [
        'proyecto_id',
        'entregable_padre_id',
        'tipo',
        'titulo',
        'descripcion',
        'criterios_aceptacion',
        'responsable_id',
        'perfil_profesional_id',
        'peso_porcentaje',
        'horas_estimadas',
        'avance_reportado',
        'avance_validado',
        'fecha_inicio_programada',
        'fecha_fin_programada',
        'fecha_inicio_real',
        'fecha_fin_real',
        'estado',
        'requiere_aprobacion_cliente',
        'estado_aprobacion_cliente',
        'validado_pm_por',
        'validado_pm_en',
        'revisado_cliente_por',
        'revisado_cliente_en',
        'resumen_reporte',
    ];

    protected function casts(): array
    {
        return [
            'peso_porcentaje' => 'decimal:2',
            'horas_estimadas' => 'decimal:2',
            'avance_reportado' => 'decimal:2',
            'avance_validado' => 'decimal:2',
            'fecha_inicio_programada' => 'date',
            'fecha_fin_programada' => 'date',
            'fecha_inicio_real' => 'date',
            'fecha_fin_real' => 'date',
            'requiere_aprobacion_cliente' => 'boolean',
            'validado_pm_en' => 'datetime',
            'revisado_cliente_en' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function entregablePadre(): BelongsTo
    {
        return $this->belongsTo(self::class, 'entregable_padre_id');
    }

    public function subactividades(): HasMany
    {
        return $this->hasMany(self::class, 'entregable_padre_id');
    }

    public function responsable(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'responsable_id');
    }

    public function perfilProfesional(): BelongsTo
    {
        return $this->belongsTo(PerfilProfesional::class, 'perfil_profesional_id');
    }

    public function validadorPm(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'validado_pm_por');
    }

    public function revisorCliente(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revisado_cliente_por');
    }

    public function revisiones(): HasMany
    {
        return $this->hasMany(RevisionEntregable::class, 'entregable_id');
    }

    public function registrosHoras(): HasMany
    {
        return $this->hasMany(RegistroHoras::class, 'entregable_id');
    }

    public function evidencias(): MorphMany
    {
        return $this->morphMany(Evidencia::class, 'evidenciable');
    }
}
