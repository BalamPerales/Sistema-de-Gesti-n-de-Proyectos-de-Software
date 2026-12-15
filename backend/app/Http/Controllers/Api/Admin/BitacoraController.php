<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BitacoraAuditoria;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BitacoraController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BitacoraAuditoria::with([
            'usuario:id,nombre,email,rol_id',
            'usuario.rol:id,clave,nombre',
            'proyecto:id,codigo,nombre',
        ]);

        if ($request->filled('proyecto_id')) {
            $query->where('proyecto_id', $request->integer('proyecto_id'));
        }

        if ($request->filled('accion')) {
            $query->where('accion', 'like', '%' . $request->string('accion') . '%');
        }

        $perPage = min(max((int) $request->integer('per_page', 50), 1), 200);
        $paginado = $query->latest('created_at')->paginate($perPage);

        $paginado->getCollection()->transform(function (BitacoraAuditoria $item) {
            $item->user = $item->usuario?->nombre ?? 'Sistema';
            $item->role = $item->usuario?->rol?->nombre ?? 'Sistema';
            $item->roleKey = $item->usuario?->rol?->clave ?? 'sistema';
            $item->action = $item->motivo ? "{$item->accion} — {$item->motivo}" : $item->accion;
            $item->project = $item->proyecto?->nombre ?? 'General';
            $item->previousValue = $this->resumirValores($item->valores_anteriores);
            $item->newValue = $this->resumirValores($item->valores_nuevos);
            $item->createdAt = optional($item->created_at)->toIso8601String();

            return $item;
        });

        return response()->json($paginado);
    }

    private function resumirValores(mixed $valores): ?string
    {
        if (empty($valores)) {
            return null;
        }

        if (is_string($valores)) {
            return $valores;
        }

        if (is_array($valores)) {
            $pares = [];
            foreach ($valores as $clave => $valor) {
                if (in_array($clave, ['password', 'remember_token', 'updated_at', 'created_at'], true)) {
                    continue;
                }
                $textoValor = is_scalar($valor) || $valor === null
                    ? (string) ($valor ?? 'null')
                    : json_encode($valor, JSON_UNESCAPED_UNICODE);
                $pares[] = "{$clave}: {$textoValor}";
            }

            return $pares ? implode(', ', $pares) : null;
        }

        return json_encode($valores, JSON_UNESCAPED_UNICODE) ?: null;
    }
}