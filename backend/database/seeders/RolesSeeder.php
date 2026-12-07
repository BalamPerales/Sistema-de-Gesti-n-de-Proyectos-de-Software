<?php

namespace Database\Seeders;

use App\Models\Rol;
use Illuminate\Database\Seeder;

class RolesSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'clave' => Rol::ADMINISTRADOR,
                'nombre' => 'Administrador',
                'descripcion' => 'Administrar las cuentas de usuario, roles y accesos al sistema, así como consultar el estado general de los proyectos.',
            ],
            [
                'clave' => Rol::PROJECT_MANAGER,
                'nombre' => 'Project Manager',
                'descripcion' => 'Gestionar integralmente los proyectos, coordinar al equipo y supervisar su desarrollo técnico y económico.',
            ],
            [
                'clave' => Rol::COLABORADOR,
                'nombre' => 'Colaborador',
                'descripcion' => 'Realizar las actividades asignadas, registrar avances, reportar horas trabajadas y entregar evidencias.',
            ],
            [
                'clave' => Rol::CLIENTE,
                'nombre' => 'Cliente',
                'descripcion' => 'Consultar la información autorizada del proyecto y revisar o aprobar entregables y modificaciones cuando corresponda.',
            ],
        ];

        foreach ($roles as $rol) {
            Rol::updateOrCreate(['clave' => $rol['clave']], $rol);
        }
    }
}
