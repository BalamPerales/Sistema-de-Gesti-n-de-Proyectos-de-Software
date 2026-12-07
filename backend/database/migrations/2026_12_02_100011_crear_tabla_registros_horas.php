<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('registros_horas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('entregable_id')->constrained('entregables')->restrictOnDelete();
            $table->foreignId('usuario_id')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('perfil_profesional_id')->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->date('fecha_trabajo');
            $table->decimal('horas_trabajadas', 6, 2);
            $table->text('descripcion_actividad');
            $table->string('referencia_evidencia', 255)->nullable();
            $table->enum('estado_aprobacion', [
                'pendiente',
                'aprobado',
                'requiere_correcciones',
                'rechazado',
            ])->default('pendiente');
            $table->foreignId('revisado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('revisado_en')->nullable();
            $table->text('comentarios_revision')->nullable();
            $table->timestamps();

            $table->index(['proyecto_id', 'estado_aprobacion'], 'idx_horas_proyecto_estado');
            $table->index(['usuario_id', 'fecha_trabajo'], 'idx_horas_usuario_fecha');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('registros_horas');
    }
};
