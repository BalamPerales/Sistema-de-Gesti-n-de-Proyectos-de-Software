<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerificarRol
{
    public function handle(Request $request, Closure $next, string ...$rolesPermitidos): Response
    {
        $usuario = $request->user();

        if (!$usuario || $usuario->estado !== 'activo') {
            return response()->json(['message' => 'Cuenta inactiva o no autenticada.'], 403);
        }

        foreach ($rolesPermitidos as $claveRol) {
            if ($usuario->tieneRol($claveRol)) {
                return $next($request);
            }
        }

        return response()->json(['message' => 'No tienes permisos para acceder a este módulo.'], 403);
    }
}