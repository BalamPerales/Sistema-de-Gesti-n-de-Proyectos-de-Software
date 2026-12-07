<?php

namespace Database\Factories;

use App\Models\Rol;
use App\Models\Usuario;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<Usuario>
 */
class UsuarioFactory extends Factory
{
    protected $model = Usuario::class;

    protected static ?string $password;

    public function definition(): array
    {
        $rol = Rol::firstOrCreate(
            ['clave' => Rol::COLABORADOR],
            [
                'nombre' => 'Colaborador',
                'descripcion' => 'Realizar las actividades asignadas, registrar avances, reportar horas trabajadas y entregar evidencias.',
            ]
        );

        return [
            'rol_id' => $rol->id,
            'nombre' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'estado' => 'activo',
            'remember_token' => Str::random(10),
        ];
    }

    public function sinVerificar(): static
    {
        return $this->state(fn (array $atributos) => [
            'email_verified_at' => null,
        ]);
    }
}
