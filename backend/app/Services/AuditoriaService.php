<?php

namespace App\Services;

use App\Models\BitacoraAuditoria;
use App\Models\Usuario;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditoriaService
{
    public static function registrar(
        string $accion,
        Model $entidad,
        ?array $valoresAnteriores = null,
        ?array $valoresNuevos = null,
        ?string $motivo = null,
        ?int $proyectoId = null,
        ?int $autorizadoPor = null
    ): BitacoraAuditoria {
        return BitacoraAuditoria::create([
            'usuario_id'         => Auth::id() ?? ($entidad instanceof Usuario ? $entidad->id : null),
            'proyecto_id'        => $proyectoId,
            'accion'             => $accion,
            'auditable_type'     => $entidad->getMorphClass(),
            'auditable_id'       => $entidad->getKey(),
            'valores_anteriores' => $valoresAnteriores,
            'valores_nuevos'     => $valoresNuevos,
            'motivo'             => $motivo,
            'autorizado_por'     => $autorizadoPor ?? Auth::id(),
            'direccion_ip'       => request()?->ip(),
            'agente_usuario'     => substr((string) request()?->userAgent(), 0, 255),
        ]);
    }
}