<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Ejecuta los seeders iniciales de la base de datos.
     */
    public function run(): void
    {
        $this->call([
            RolesSeeder::class,
            UsuariosGlobalesSeeder::class,
            PerfilesProfesionalesSeeder::class,
            DatosPruebaSeeder::class,
        ]);
    }
}
