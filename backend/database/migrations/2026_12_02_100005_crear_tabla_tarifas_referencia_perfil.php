<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tarifas_referencia_perfil', function (Blueprint $table) {
            $table->id();
            $table->foreignId('perfil_profesional_id')->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->decimal('tarifa', 12, 2);
            $table->enum('unidad_tiempo', ['hora', 'dia', 'semana', 'mes'])->default('hora');
            $table->decimal('equivalente_por_hora', 12, 2);
            $table->char('moneda', 3)->default('MXN');
            $table->string('fuente', 255);
            $table->date('fecha_consulta');
            $table->string('region', 100)->nullable();
            $table->enum('modalidad', ['remoto', 'hibrido', 'presencial'])->default('remoto');
            $table->date('vigente_desde');
            $table->date('vigente_hasta')->nullable();
            $table->boolean('activa')->default(true);
            $table->foreignId('creado_por')->constrained('usuarios')->restrictOnDelete();
            $table->timestamps();

            $table->index(['perfil_profesional_id', 'activa'], 'idx_tarifas_perfil_activa');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tarifas_referencia_perfil');
    }
};
