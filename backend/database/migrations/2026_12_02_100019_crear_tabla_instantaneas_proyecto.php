<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instantaneas_proyecto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->enum('tipo_documento', ['ficha_tecnica', 'ficha_economica', 'reporte_cierre']);
            $table->unsignedInteger('numero_version');
            $table->foreignId('presupuesto_id')->nullable()->constrained('presupuestos')->nullOnDelete();
            $table->json('contenido');
            $table->text('notas')->nullable();
            $table->foreignId('generado_por')->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('generado_en')->useCurrent();

            $table->unique(['proyecto_id', 'tipo_documento', 'numero_version'], 'uq_instantanea_proyecto_tipo_ver');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instantaneas_proyecto');
    }
};
