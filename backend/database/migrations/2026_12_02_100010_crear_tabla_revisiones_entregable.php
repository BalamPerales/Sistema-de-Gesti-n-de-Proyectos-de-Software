<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('revisiones_entregable', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entregable_id')->constrained('entregables')->restrictOnDelete();
            $table->foreignId('revisor_id')->constrained('usuarios')->restrictOnDelete();
            $table->enum('etapa_revision', ['validacion_interna', 'aprobacion_cliente']);
            $table->enum('decision', ['aprobado', 'rechazado', 'requiere_correcciones', 'comentario']);
            $table->decimal('avance_validado_asignado', 5, 2)->nullable();
            $table->text('comentarios')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['entregable_id', 'etapa_revision'], 'idx_revisiones_entregable_etapa');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('revisiones_entregable');
    }
};
