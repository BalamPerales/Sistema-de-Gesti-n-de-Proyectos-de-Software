<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('miembros_proyecto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('usuario_id')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('perfil_profesional_id')->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->date('fecha_asignacion');
            $table->date('fecha_baja')->nullable();
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->unique(['proyecto_id', 'usuario_id', 'perfil_profesional_id'], 'uq_miembro_proyecto_perfil');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('miembros_proyecto');
    }
};
