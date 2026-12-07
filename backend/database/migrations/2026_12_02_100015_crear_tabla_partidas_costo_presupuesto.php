<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partidas_costo_presupuesto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('presupuesto_id')->constrained('presupuestos')->restrictOnDelete();
            $table->enum('categoria', [
                'infraestructura',
                'licencias',
                'servicios_externos',
                'costo_directo',
                'costo_indirecto',
                'contingencia',
                'cargo_adicional',
            ]);
            $table->enum('tipo_calculo', ['fijo', 'porcentual'])->default('fijo');
            $table->enum('base_porcentaje', [
                'mano_de_obra',
                'costos_directos',
                'directos_mas_indirectos',
                'subtotal_costo',
                'precio_venta',
            ])->nullable();
            $table->string('concepto', 180);
            $table->text('descripcion')->nullable();
            $table->string('criterio_asignacion', 255)->nullable();
            $table->decimal('cantidad', 10, 2)->default(1.00);
            $table->decimal('precio_unitario', 14, 2)->default(0.00);
            $table->decimal('valor_porcentaje', 6, 2)->nullable();
            $table->char('moneda_original', 3)->default('MXN');
            $table->decimal('importe_original', 14, 2);
            $table->decimal('tipo_cambio', 12, 6)->default(1.000000);
            $table->date('fecha_tipo_cambio')->nullable();
            $table->string('fuente_tipo_cambio', 150)->nullable();
            $table->decimal('total_convertido', 14, 2);
            $table->timestamps();

            $table->index(['presupuesto_id', 'categoria'], 'idx_costo_presup_categoria');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partidas_costo_presupuesto');
    }
};
