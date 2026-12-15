<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Rol;
use App\Models\Usuario;
use App\Services\AuditoriaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UsuarioAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Usuario::with('rol:id,clave,nombre');

        if ($request->filled('rol_id')) {
            $query->where('rol_id', $request->rol_id);
        }

        if ($request->filled('estado')) {
            $query->where('estado', $request->estado);
        }

        if ($request->filled('buscar')) {
            $termino = $request->buscar;
            $query->where(function ($q) use ($termino) {
                $q->where('nombre', 'like', "%{$termino}%")
                  ->orWhere('email', 'like', "%{$termino}%");
            });
        }

        return response()->json([
            'usuarios' => $query->latest()->paginate(15),
            'roles'    => Rol::select('id', 'clave', 'nombre', 'descripcion')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $datos = $request->validate([
            'nombre'   => ['required', 'string', 'max:150'],
            'email'    => ['required', 'email', 'max:150', 'unique:usuarios,email'],
            'password' => ['required', 'string', Password::min(8)->letters()->mixedCase()->numbers()],
            'rol_id'   => ['required', 'exists:roles,id'],
            'estado'   => ['sometimes', Rule::in(['activo', 'inactivo', 'suspendido'])],
            'motivo'   => ['nullable', 'string', 'max:500'],
        ]);

        $usuario = Usuario::create([
            'nombre'   => $datos['nombre'],
            'email'    => $datos['email'],
            'password' => Hash::make($datos['password']),
            'rol_id'   => $datos['rol_id'],
            'estado'   => $datos['estado'] ?? 'activo',
        ]);

        $usuario->load('rol:id,clave,nombre');

        AuditoriaService::registrar(
            accion: 'usuario.creado',
            entidad: $usuario,
            valoresNuevos: [
                'nombre' => $usuario->nombre,
                'email'  => $usuario->email,
                'rol'    => $usuario->rol->clave,
                'estado' => $usuario->estado,
            ],
            motivo: $datos['motivo'] ?? 'Alta de cuenta de usuario por administrador'
        );

        return response()->json([
            'message' => 'Usuario creado correctamente.',
            'usuario' => $usuario,
        ], 201);
    }

    public function update(Request $request, Usuario $usuario): JsonResponse
    {
        $datos = $request->validate([
            'nombre'   => ['sometimes', 'string', 'max:150'],
            'email'    => ['sometimes', 'email', 'max:150', Rule::unique('usuarios', 'email')->ignore($usuario->id)],
            'password' => ['nullable', 'string', Password::min(8)->letters()->mixedCase()->numbers()],
            'rol_id'   => ['sometimes', 'exists:roles,id'],
            'estado'   => ['sometimes', Rule::in(['activo', 'inactivo', 'suspendido'])],
            'motivo'   => ['nullable', 'string', 'max:500'],
        ]);

        if ($request->user()->id === $usuario->id) {
            if (isset($datos['rol_id']) && (int) $datos['rol_id'] !== $usuario->rol_id) {
                return response()->json(['message' => 'No puedes cambiar tu propio rol de administrador.'], 422);
            }
            if (isset($datos['estado']) && $datos['estado'] !== 'activo') {
                return response()->json(['message' => 'No puedes desactivar tu propia cuenta.'], 422);
            }
        }

        $valoresAnteriores = [
            'nombre' => $usuario->nombre,
            'email'  => $usuario->email,
            'rol_id' => $usuario->rol_id,
            'estado' => $usuario->estado,
        ];

        if (empty($datos['password'])) {
            unset($datos['password']);
        } else {
            $datos['password'] = Hash::make($datos['password']);
        }

        $usuario->update($datos);
        $usuario->load('rol:id,clave,nombre');

        $valoresNuevos = [
            'nombre' => $usuario->nombre,
            'email'  => $usuario->email,
            'rol_id' => $usuario->rol_id,
            'estado' => $usuario->estado,
        ];

        if (isset($datos['password'])) {
            $valoresNuevos['password'] = '***ACTUALIZADA***';
        }

        AuditoriaService::registrar(
            accion: 'usuario.actualizado',
            entidad: $usuario,
            valoresAnteriores: $valoresAnteriores,
            valoresNuevos: $valoresNuevos,
            motivo: $datos['motivo'] ?? 'Actualización de datos/permisos de usuario'
        );

        return response()->json([
            'message' => 'Usuario actualizado correctamente.',
            'usuario' => $usuario,
        ]);
    }

    public function cambiarEstado(Request $request, Usuario $usuario): JsonResponse
    {
        if ($request->user()->id === $usuario->id) {
            return response()->json(['message' => 'No puedes suspender tu propia cuenta.'], 422);
        }

        $datos = $request->validate([
            'estado' => ['required', Rule::in(['activo', 'inactivo', 'suspendido'])],
            'motivo' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $estadoAnterior = $usuario->estado;
        $usuario->update(['estado' => $datos['estado']]);

        AuditoriaService::registrar(
            accion: 'usuario.cambio_estado',
            entidad: $usuario,
            valoresAnteriores: ['estado' => $estadoAnterior],
            valoresNuevos: ['estado' => $usuario->estado],
            motivo: $datos['motivo']
        );

        return response()->json([
            'message' => "Estado actualizado a {$usuario->estado}.",
            'usuario' => $usuario->load('rol:id,clave,nombre'),
        ]);
    }
}