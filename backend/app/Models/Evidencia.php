<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Evidencia extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'evidencias';

    protected $fillable = [
        'proyecto_id',
        'evidenciable_type',
        'evidenciable_id',
        'tipo_evidencia',
        'titulo',
        'descripcion',
        'ruta_archivo',
        'nombre_archivo_original',
        'tipo_mime',
        'tamano_bytes',
        'url_externa',
        'subido_por',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'tamano_bytes' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function proyecto(): BelongsTo
    {
        return $this->belongsTo(Proyecto::class, 'proyecto_id');
    }

    public function evidenciable(): MorphTo
    {
        return $this->morphTo();
    }

    public function subidoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'subido_por');
    }
}
