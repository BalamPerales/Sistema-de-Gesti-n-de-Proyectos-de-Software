<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partidas_mano_obra_presupuesto', function (Blueprint $table) {
            $table->id();
            $table->foreignId('presupuesto_id')->constrained('presupuestos')->restrictOnDelete();
            $table->foreignId('perfil_profesional_id')->constrained('perfiles_profesionales')->restrictOnDelete();
            $table->foreignId('tarifa_referencia_id')->nullable()->constrained('tarifas_referencia_perfil')->nullOnDelete();
            $table->decimal('horas_estimadas', 8, 2);
            $table->decimal('tarifa_hora_aplicada', 12, 2);
            $table->char('moneda_original', 3)->default('MXN');
            $table->decimal('tipo_cambio', 12, 6)->default(1.000000);
            $table->date('fecha_tipo_cambio')->nullable();
            $table->string('fuente_tipo_cambio', 150)->nullable();
            $table->string('fuente_tarifa_respaldo', 255)->nullable();
            $table->date('fecha_consulta_tarifa_respaldo')->nullable();
            $table->decimal('total_convertido', 14, 2);
            $table->timestamps();

            $table->index(['presupuesto_id', 'perfil_profesional_id'], 'idx_mano_obra_presup_perfil');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('partidas_mano_obra_presupuesto');
    }
};
