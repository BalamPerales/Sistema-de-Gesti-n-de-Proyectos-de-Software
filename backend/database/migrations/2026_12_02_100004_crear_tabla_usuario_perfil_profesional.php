<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usuario_perfil_profesional', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usuario_id')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('perfil_profesional_id')->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->boolean('es_principal')->default(false);
            $table->timestamps();

            $table->unique(['usuario_id', 'perfil_profesional_id'], 'uq_usuario_perfil_prof');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usuario_perfil_profesional');
    }
};
