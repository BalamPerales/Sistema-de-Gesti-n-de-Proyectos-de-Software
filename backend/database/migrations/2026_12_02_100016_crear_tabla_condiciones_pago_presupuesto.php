<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('condiciones_pago_presupuesto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('presupuesto_id')->constrained('presupuestos')->restrictOnDelete();
            $table->foreignId('entregable_id')->nullable()->constrained('entregables')->nullOnDelete();
            $table->enum('tipo_pago', ['anticipo', 'parcialidad', 'hito', 'finiquito']);
            $table->string('descripcion', 200);
            $table->decimal('porcentaje', 5, 2);
            $table->decimal('importe', 14, 2);
            $table->date('fecha_vencimiento')->nullable();
            $table->text('condiciones')->nullable();
            $table->enum('estado', ['pendiente', 'facturado', 'pagado', 'cancelado'])->default('pendiente');
            $table->decimal('importe_facturado', 14, 2)->default(0.00);
            $table->decimal('importe_pagado', 14, 2)->default(0.00);
            $table->date('fecha_pago')->nullable();
            $table->timestamps();

            $table->index(['presupuesto_id', 'estado'], 'idx_condiciones_pago_estado');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('condiciones_pago_presupuesto');
    }
};
