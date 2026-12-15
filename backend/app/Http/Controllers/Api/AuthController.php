<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credenciales = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $usuario = Usuario::where('email', $credenciales['email'])->first();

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
                ->get()
                ->contains(fn ($inv) => $inv->estaVigente());

            if (!$tieneInvitacionVigente) {
                return response()->json([
                    'message' => 'No cuentas con una invitación vigente para acceder al portal.',
                ], 403);
            }
        }

        $usuario->update(['ultimo_acceso_en' => now()]);
        $token = $usuario->createToken('spa_token')->plainTextToken;
        $rolModelo = $usuario->rol()->first();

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
                'rol'        => $rolModelo?->clave ?? $usuario->getAttribute('rol'),
                'rol_nombre' => $rolModelo?->nombre ?? ucfirst((string) $usuario->getAttribute('rol')),
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $rolModelo = $usuario->rol()->first();

        return response()->json([
            'usuario' => [
                'id'         => $usuario->id,
                'nombre'     => $usuario->nombre,
                'email'      => $usuario->email,
                'estado'     => $usuario->estado,
                'rol'        => $rolModelo?->clave ?? $usuario->getAttribute('rol'),
                'rol_nombre' => $rolModelo?->nombre ?? ucfirst((string) $usuario->getAttribute('rol')),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Sesión cerrada correctamente.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($datos['email']));
        $usuario = Usuario::where('email', $email)->first();

        if ($usuario && $usuario->estado === 'activo') {
            $tokenPlano = Str::random(64);

            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $usuario->email],
                [
                    'token'      => Hash::make($tokenPlano),
                    'created_at' => now(),
                ]
            );

            AuditoriaService::registrar(
                accion: 'recuperacion_contrasena_solicitada',
                entidad: $usuario,
                motivo: 'Solicitud de restablecimiento de contraseña'
            );
        }

        return response()->json([
            'message' => 'Si la cuenta existe, se generó el token de recuperación y recibirás instrucciones para restablecer tu contraseña.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'email'    => ['required', 'email'],
            'token'    => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($datos['email']));
        $registro = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $registro || ! Hash::check($datos['token'], $registro->token)) {
            return response()->json(['message' => 'El enlace o código de recuperación es inválido o ha expirado.'], 422);
        }

        if ($registro->created_at && now()->diffInMinutes($registro->created_at) > 60) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();

            return response()->json(['message' => 'El enlace de recuperación ha expirado. Solicita uno nuevo.'], 422);
        }

        $usuario = Usuario::where('email', $email)->first();
        if (! $usuario) {
            return response()->json(['message' => 'No se encontró la cuenta asociada.'], 404);
        }

        $usuario->update(['password' => $datos['password']]);
        $usuario->tokens()->delete();
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        AuditoriaService::registrar(
            accion: 'contrasena_restablecida',
            entidad: $usuario,
            motivo: 'Contraseña restablecida mediante token de recuperación'
        );

        return response()->json(['message' => 'Contraseña restablecida correctamente.']);
    }
}