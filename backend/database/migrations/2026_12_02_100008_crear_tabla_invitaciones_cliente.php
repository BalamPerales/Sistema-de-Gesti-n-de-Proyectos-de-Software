<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitaciones_cliente', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('usuario_id')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->string('email', 150);
            $table->char('token', 64)->unique();
            $table->timestamp('vigente_desde');
            $table->timestamp('vigente_hasta');
            $table->enum('estado', ['pendiente', 'activo', 'vencido', 'revocado'])->default('pendiente');
            $table->foreignId('invitado_por')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('revocado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('revocado_en')->nullable();
            $table->string('motivo_revocacion', 255)->nullable();
            $table->timestamps();

            $table->index(['proyecto_id', 'estado']);
            $table->index(['email', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invitaciones_cliente');
    }
};
