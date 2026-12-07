<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evidencias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->string('evidenciable_type', 120);
            $table->unsignedBigInteger('evidenciable_id');
            $table->enum('tipo_evidencia', [
                'archivo',
                'enlace',
                'documento',
                'captura',
                'commit',
                'pull_request',
                'ticket',
                'cotizacion',
            ]);
            $table->string('titulo', 180);
            $table->text('descripcion')->nullable();
            $table->string('ruta_archivo', 255)->nullable();
            $table->string('nombre_archivo_original', 255)->nullable();
            $table->string('tipo_mime', 100)->nullable();
            $table->unsignedBigInteger('tamano_bytes')->nullable();
            $table->string('url_externa', 500)->nullable();
            $table->foreignId('subido_por')->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['evidenciable_type', 'evidenciable_id'], 'idx_evidencias_polimorfica');
            $table->index('proyecto_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evidencias');
    }
};
