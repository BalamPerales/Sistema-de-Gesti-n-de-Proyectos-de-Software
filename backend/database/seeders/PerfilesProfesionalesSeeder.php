<?php

namespace Database\Seeders;

use App\Models\PerfilProfesional;
use Illuminate\Database\Seeder;

class PerfilesProfesionalesSeeder extends Seeder
{
    public function run(): void
    {
        $perfiles = [
            [
                'codigo' => 'ANALISTA',
                'nombre' => 'Analista de requerimientos',
                'descripcion' => 'Identificar, documentar y analizar las necesidades del proyecto.',
            ],
            [
                'codigo' => 'ARQUITECTO',
                'nombre' => 'Arquitecto de software',
                'descripcion' => 'Diseñar la estructura técnica y definir la arquitectura de la solución.',
            ],
            [
                'codigo' => 'UI_UX',
                'nombre' => 'Diseñador UI/UX',
                'descripcion' => 'Diseñar interfaces y experiencias de usuario.',
            ],
            [
                'codigo' => 'FRONTEND',
                'nombre' => 'Desarrollador frontend',
                'descripcion' => 'Programar la interfaz y las funcionalidades del lado del cliente.',
            ],
            [
                'codigo' => 'BACKEND',
                'nombre' => 'Desarrollador backend',
                'descripcion' => 'Programar la lógica del negocio, servicios y API.',
            ],
            [
                'codigo' => 'MOVIL',
                'nombre' => 'Desarrollador móvil',
                'descripcion' => 'Desarrollar aplicaciones para dispositivos móviles.',
            ],
            [
                'codigo' => 'DEVOPS',
                'nombre' => 'Especialista DevOps',
                'descripcion' => 'Administrar infraestructura, despliegues y automatización.',
            ],
            [
                'codigo' => 'QA',
                'nombre' => 'Tester / QA',
                'descripcion' => 'Ejecutar pruebas y verificar la calidad del software.',
            ],
        ];

        foreach ($perfiles as $perfil) {
            PerfilProfesional::updateOrCreate(
                ['codigo' => $perfil['codigo']],
                [...$perfil, 'activo' => true]
            );
        }
    }
}
