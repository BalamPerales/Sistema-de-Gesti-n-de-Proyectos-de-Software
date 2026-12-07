<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitudes_modificacion', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('presupuesto_base_id')->constrained('presupuestos')->restrictOnDelete();
            $table->string('folio', 30);
            $table->enum('tipo_cambio', ['alcance', 'calendario', 'recursos', 'presupuesto', 'mixto']);
            $table->string('titulo', 180);
            $table->text('descripcion');
            $table->text('justificacion');
            $table->text('impacto_tecnico')->nullable();
            $table->integer('impacto_dias_calendario')->default(0);
            $table->date('nueva_fecha_fin_propuesta')->nullable();
            $table->decimal('impacto_economico', 14, 2)->default(0.00);
            $table->json('cambios_propuestos')->nullable();
            $table->foreignId('solicitado_por')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('responsable_id')->constrained('usuarios')->restrictOnDelete();
            $table->boolean('requiere_aprobacion_cliente')->default(true);
            $table->enum('estado', [
                'borrador',
                'pendiente_pm',
                'pendiente_cliente',
                'aprobada',
                'rechazada',
                'cancelada',
            ])->default('pendiente_pm');
            $table->foreignId('revisado_pm_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('revisado_pm_en')->nullable();
            $table->text('comentarios_pm')->nullable();
            $table->foreignId('revisado_cliente_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('revisado_cliente_en')->nullable();
            $table->text('comentarios_cliente')->nullable();
            $table->timestamps();

            $table->unique(['proyecto_id', 'folio'], 'uq_solicitud_modificacion_folio');
            $table->index(['proyecto_id', 'estado'], 'idx_solicitud_modificacion_estado');
        });

        Schema::table('presupuestos', function (Blueprint $table) {
            $table->foreignId('solicitud_modificacion_origen_id')
                ->nullable()
                ->after('desglose_formulas')
                ->constrained('solicitudes_modificacion')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('presupuestos', function (Blueprint $table) {
            $table->dropForeign(['solicitud_modificacion_origen_id']);
            $table->dropColumn('solicitud_modificacion_origen_id');
        });

        Schema::dropIfExists('solicitudes_modificacion');
    }
};
