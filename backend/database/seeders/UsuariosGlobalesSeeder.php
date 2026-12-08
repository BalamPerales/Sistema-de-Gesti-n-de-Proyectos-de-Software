<?php

namespace Database\Seeders;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UsuariosGlobalesSeeder extends Seeder
{
    public function run(): void
    {
        $usuarios = [
            [
                'email' => 'admin@gmail.com',
                'nombre' => 'Administrador Global',
                'rol' => Rol::ADMINISTRADOR,
            ],
            [
                'email' => 'pm@gmail.com',
                'nombre' => 'Project Manager Global',
                'rol' => Rol::PROJECT_MANAGER,
            ],
            [
                'email' => 'colab@gmail.com',
                'nombre' => 'Colaborador Global',
                'rol' => Rol::COLABORADOR,
            ],
            [
                'email' => 'cliente@gmail.com',
                'nombre' => 'Cliente Global',
                'rol' => Rol::CLIENTE,
            ],
        ];

        foreach ($usuarios as $datosUsuario) {
            $rol = Rol::where('clave', $datosUsuario['rol'])->firstOrFail();

            $usuario = Usuario::withTrashed()->updateOrCreate(
                ['email' => $datosUsuario['email']],
                [
                    'rol_id' => $rol->id,
                    'nombre' => $datosUsuario['nombre'],
                    'password' => Hash::make('Pelotas12'),
                    'estado' => 'activo',
                ]
            );

            if ($usuario->trashed()) {
                $usuario->restore();
            }
        }
    }
}
