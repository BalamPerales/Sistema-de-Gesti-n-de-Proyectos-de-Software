<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PartidaManoObraPresupuesto extends Model
{
    protected $table = 'partidas_mano_obra_presupuesto';

    protected $fillable = [
        'presupuesto_id',
        'perfil_profesional_id',
        'tarifa_referencia_id',
        'horas_estimadas',
        'tarifa_hora_aplicada',
        'moneda_original',
        'tipo_cambio',
        'fecha_tipo_cambio',
        'fuente_tipo_cambio',
        'fuente_tarifa_respaldo',
        'fecha_consulta_tarifa_respaldo',
        'total_convertido',
    ];

    protected function casts(): array
    {
        return [
            'horas_estimadas' => 'decimal:2',
            'tarifa_hora_aplicada' => 'decimal:2',
            'tipo_cambio' => 'decimal:6',
            'fecha_tipo_cambio' => 'date',
            'fecha_consulta_tarifa_respaldo' => 'date',
            'total_convertido' => 'decimal:2',
        ];
    }

    public function presupuesto(): BelongsTo
    {
        return $this->belongsTo(Presupuesto::class, 'presupuesto_id');
    }

    public function perfilProfesional(): BelongsTo
    {
        return $this->belongsTo(PerfilProfesional::class, 'perfil_profesional_id');
    }

    public function tarifaReferencia(): BelongsTo
    {
        return $this->belongsTo(TarifaReferenciaPerfil::class, 'tarifa_referencia_id');
    }
}
