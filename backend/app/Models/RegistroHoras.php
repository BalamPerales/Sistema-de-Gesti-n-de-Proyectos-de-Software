<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class RegistroHoras extends Model
{
    protected $table = 'registros_horas';

    protected $fillable = [
        'proyecto_id',
        'entregable_id',
        'usuario_id',
        'perfil_profesional_id',
        'fecha_trabajo',
        'horas_trabajadas',
        'descripcion_actividad',
        'referencia_evidencia',
        'estado_aprobacion',
        'revisado_por',
        'revisado_en',
        'comentarios_revision',
    ];

    protected $appends = [
        'horas',
        'observaciones_revision',
    ];

    protected function casts(): array
    {
        return [
            'fecha_trabajo' => 'date',
            'horas_trabajadas' => 'decimal:2',
            'revisado_en' => 'datetime',
        ];
    }

    public function getHorasAttribute(): float
    {
        return round((float) $this->horas_trabajadas, 2);
    }

    public function getObservacionesRevisionAttribute(): ?string
    {
        return $this->comentarios_revision;
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function entregable(): BelongsTo
    {
        return $this->belongsTo(Entregable::class, 'entregable_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'usuario_id');
    }

    public function perfilProfesional(): BelongsTo
    {
        return $this->belongsTo(PerfilProfesional::class, 'perfil_profesional_id');
    }

    public function revisor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'revisado_por');
    }

    public function evidencias(): MorphMany
    {
        return $this->morphMany(Evidencia::class, 'evidenciable');
    }
}
