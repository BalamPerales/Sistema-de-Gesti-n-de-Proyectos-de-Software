<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('proyectos', function (Blueprint $table) {
            $table->id();
            $table->string('codigo', 30)->unique();
            $table->string('nombre', 180);
            $table->text('descripcion');
            $table->text('objetivo');
            $table->string('nombre_cliente', 150);
            $table->string('organizacion_cliente', 150)->nullable();
            $table->foreignId('project_manager_id')->constrained('usuarios')->restrictOnDelete();
            $table->text('alcance');
            $table->text('requerimientos')->nullable();
            $table->text('supuestos')->nullable();
            $table->text('restricciones')->nullable();
            $table->text('criterios_aceptacion')->nullable();
            $table->json('tecnologias')->nullable();
            $table->string('url_repositorio', 255)->nullable();
            $table->date('fecha_inicio_programada');
            $table->date('fecha_fin_programada');
            $table->date('fecha_inicio_real')->nullable();
            $table->date('fecha_fin_real')->nullable();
            $table->enum('estado', ['planeacion', 'en_ejecucion', 'pausado', 'en_cierre', 'cerrado', 'cancelado'])->default('planeacion');
            $table->enum('prioridad', ['baja', 'media', 'alta', 'critica'])->default('media');
            $table->text('motivo_cancelacion')->nullable();
            $table->foreignId('cancelacion_aprobada_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('cancelado_en')->nullable();
            $table->foreignId('creado_por')->constrained('usuarios')->restrictOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['estado', 'prioridad']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('proyectos');
    }
};
