<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('presupuestos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->unsignedInteger('numero_version');
            $table->boolean('es_original')->default(false);
            $table->boolean('es_vigente')->default(false);
            $table->enum('estado', ['simulacion', 'borrador', 'autorizado', 'reemplazado', 'rechazado'])->default('borrador');
            $table->char('moneda', 3)->default('MXN');
            $table->decimal('total_mano_obra', 14, 2)->default(0.00);
            $table->decimal('total_costos_directos', 14, 2)->default(0.00);
            $table->decimal('total_costos_indirectos', 14, 2)->default(0.00);
            $table->decimal('total_cargos_adicionales', 14, 2)->default(0.00);
            $table->decimal('monto_contingencias', 14, 2)->default(0.00);
            $table->decimal('costo_total_estimado', 14, 2)->default(0.00);
            $table->enum('modo_precio', ['margen_sobre_venta', 'recargo_sobre_costo'])->default('margen_sobre_venta');
            $table->decimal('porcentaje_margen', 6, 2)->default(0.00);
            $table->decimal('monto_margen', 14, 2)->default(0.00);
            $table->decimal('subtotal_antes_impuestos', 14, 2)->default(0.00);
            $table->string('tratamiento_fiscal', 100)->nullable();
            $table->decimal('porcentaje_impuestos', 6, 2)->default(0.00);
            $table->decimal('monto_impuestos', 14, 2)->default(0.00);
            $table->decimal('precio_total_propuesta', 14, 2)->default(0.00);
            $table->text('supuestos')->nullable();
            $table->json('desglose_formulas')->nullable();
            $table->foreignId('creado_por')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('autorizado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('autorizado_en')->nullable();
            $table->timestamps();

            $table->unique(['proyecto_id', 'numero_version'], 'uq_presupuesto_proyecto_version');
            $table->index(['proyecto_id', 'es_vigente'], 'idx_presupuesto_proyecto_vigente');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('presupuestos');
    }
};
