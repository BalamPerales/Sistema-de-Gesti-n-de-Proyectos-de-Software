<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Proyecto extends Model
{
    use SoftDeletes;

    protected $table = 'proyectos';

    protected $fillable = [
        'codigo',
        'nombre',
        'descripcion',
        'objetivo',
        'nombre_cliente',
        'organizacion_cliente',
        'project_manager_id',
        'alcance',
        'requerimientos',
        'supuestos',
        'restricciones',
        'criterios_aceptacion',
        'resumen_cierre',
        'tecnologias',
        'url_repositorio',
        'fecha_inicio_programada',
        'fecha_fin_programada',
        'fecha_inicio_real',
        'fecha_fin_real',
        'estado',
        'prioridad',
        'motivo_cancelacion',
        'cancelacion_aprobada_por',
        'cancelado_en',
        'creado_por',
    ];

    protected function casts(): array
    {
        return [
            'tecnologias' => 'array',
            'fecha_inicio_programada' => 'date',
            'fecha_fin_programada' => 'date',
            'fecha_inicio_real' => 'date',
            'fecha_fin_real' => 'date',
            'cancelado_en' => 'datetime',
        ];
    }

    public function projectManager(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'project_manager_id');
    }

    public function creador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'creado_por');
    }

    public function aprobadorCancelacion(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'cancelacion_aprobada_por');
    }

    public function miembros(): HasMany
    {
        return $this->hasMany(MiembroProyecto::class, 'proyecto_id');
    }

    public function invitacionesCliente(): HasMany
    {
        return $this->hasMany(InvitacionCliente::class, 'proyecto_id');
    }

    public function entregables(): HasMany
    {
        return $this->hasMany(Entregable::class, 'proyecto_id');
    }

    public function registrosHoras(): HasMany
    {
        return $this->hasMany(RegistroHoras::class, 'proyecto_id');
    }

    public function presupuestos(): HasMany
    {
        return $this->hasMany(Presupuesto::class, 'proyecto_id');
    }

    public function presupuestoVigente(): HasOne
    {
        return $this->hasOne(Presupuesto::class, 'proyecto_id')->where('es_vigente', true);
    }

    public function presupuestoOriginal(): HasOne
    {
        return $this->hasOne(Presupuesto::class, 'proyecto_id')->where('es_original', true);
    }

    public function solicitudesModificacion(): HasMany
    {
        return $this->hasMany(SolicitudModificacion::class, 'proyecto_id');
    }

    public function gastosEjecutados(): HasMany
    {
        return $this->hasMany(GastoEjecutado::class, 'proyecto_id');
    }

    public function evidencias(): HasMany
    {
        return $this->hasMany(Evidencia::class, 'proyecto_id');
    }

    public function instantaneas(): HasMany
    {
        return $this->hasMany(InstantaneaProyecto::class, 'proyecto_id');
    }

    public function registrosAuditoria(): HasMany
    {
        return $this->hasMany(BitacoraAuditoria::class, 'proyecto_id');
    }

    /**
     * Calcula el avance general ponderado del proyecto a partir del avance validado por el PM.
     */
    public function avanceGeneralValidado(): float
    {
        $entregables = $this->entregables()
            ->whereNull('entregable_padre_id')
            ->where('estado', '!=', 'cancelado')
            ->get(['peso_porcentaje', 'avance_validado']);

        return round(
            $entregables->sum(
                fn (Entregable $e) => ((float) $e->avance_validado / 100) * (float) $e->peso_porcentaje
            ),
            2
        );
    }
}
