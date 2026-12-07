<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entregables', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('entregable_padre_id')->nullable()->constrained('entregables')->restrictOnDelete();
            $table->enum('tipo', ['actividad', 'entregable'])->default('entregable');
            $table->string('titulo', 180);
            $table->text('descripcion')->nullable();
            $table->text('criterios_aceptacion')->nullable();
            $table->foreignId('responsable_id')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('perfil_profesional_id')->nullable()->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->decimal('peso_porcentaje', 5, 2)->default(0.00);
            $table->decimal('horas_estimadas', 8, 2)->default(0.00);
            $table->decimal('avance_reportado', 5, 2)->default(0.00);
            $table->decimal('avance_validado', 5, 2)->default(0.00);
            $table->date('fecha_inicio_programada');
            $table->date('fecha_fin_programada');
            $table->date('fecha_inicio_real')->nullable();
            $table->date('fecha_fin_real')->nullable();
            $table->enum('estado', [
                'pendiente',
                'en_proceso',
                'entregado',
                'en_revision',
                'aprobado',
                'requiere_correcciones',
                'cancelado',
            ])->default('pendiente');
            $table->boolean('requiere_aprobacion_cliente')->default(false);
            $table->enum('estado_aprobacion_cliente', [
                'no_requerida',
                'pendiente',
                'aprobada',
                'rechazada',
            ])->default('no_requerida');
            $table->foreignId('validado_pm_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('validado_pm_en')->nullable();
            $table->foreignId('revisado_cliente_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('revisado_cliente_en')->nullable();
            $table->text('resumen_reporte')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['proyecto_id', 'estado']);
            $table->index(['responsable_id', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entregables');
    }
};
