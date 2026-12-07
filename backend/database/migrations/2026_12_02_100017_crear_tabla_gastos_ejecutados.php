<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gastos_ejecutados', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proyecto_id')->constrained('proyectos')->restrictOnDelete();
            $table->foreignId('partida_costo_presupuesto_id')->nullable()->constrained('partidas_costo_presupuesto')->nullOnDelete();
            $table->enum('categoria', [
                'infraestructura',
                'licencias',
                'servicios_externos',
                'costo_directo',
                'costo_indirecto',
                'otro',
            ]);
            $table->enum('etapa', ['comprometido', 'ejecutado', 'facturado', 'pagado', 'cancelado'])->default('ejecutado');
            $table->string('concepto', 180);
            $table->string('proveedor', 150)->nullable();
            $table->char('moneda_original', 3)->default('MXN');
            $table->decimal('importe_original', 14, 2);
            $table->decimal('tipo_cambio', 12, 6)->default(1.000000);
            $table->decimal('importe_convertido', 14, 2);
            $table->date('fecha_gasto');
            $table->foreignId('registrado_por')->constrained('usuarios')->restrictOnDelete();
            $table->text('notas')->nullable();
            $table->timestamps();

            $table->index(['proyecto_id', 'etapa'], 'idx_gastos_proyecto_etapa');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gastos_ejecutados');
    }
};
