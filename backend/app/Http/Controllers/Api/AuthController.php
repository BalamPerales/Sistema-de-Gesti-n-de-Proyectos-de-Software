<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credenciales = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $usuario = Usuario::with('rol')->where('email', $credenciales['email'])->first();

        if (!$usuario || !Hash::check($credenciales['password'], $usuario->password)) {
            return response()->json(['message' => 'Credenciales incorrectas.'], 401);
        }

        if ($usuario->estado !== 'activo') {
            return response()->json([
                'message' => "Tu cuenta se encuentra en estado: {$usuario->estado}. Contacta al administrador.",
            ], 403);
        }

        if ($usuario->tieneRol('cliente')) {
            $tieneInvitacionVigente = $usuario->invitacionesCliente()
                ->where('estado', 'activa')
                ->where('expira_en', '>', now())
                ->exists();

            if (!$tieneInvitacionVigente) {
                return response()->json([
                    'message' => 'No cuentas con una invitación vigente para acceder al portal.',
                ], 403);
            }
        }

        $usuario->update(['ultimo_acceso_en' => now()]);
        $token = $usuario->createToken('spa_token')->plainTextToken;

        AuditoriaService::registrar(
            accion: 'inicio_sesion',
            entidad: $usuario,
            motivo: 'Inicio de sesión en la plataforma'
        );

        return response()->json([
            'token'   => $token,
            'usuario' => [
                'id'         => $usuario->id,
                'nombre'     => $usuario->nombre,
                'email'      => $usuario->email,
                'estado'     => $usuario->estado,
                'rol'        => $usuario->rol->clave,
                'rol_nombre' => $usuario->rol->nombre,
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $usuario = $request->user()->load('rol');

        return response()->json([
            'usuario' => [
                'id'         => $usuario->id,
                'nombre'     => $usuario->nombre,
                'email'      => $usuario->email,
                'estado'     => $usuario->estado,
                'rol'        => $usuario->rol->clave,
                'rol_nombre' => $usuario->rol->nombre,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Sesión cerrada correctamente.']);
    }
}