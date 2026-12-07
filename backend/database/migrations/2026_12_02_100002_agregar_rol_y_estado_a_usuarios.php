<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('usuarios', function (Blueprint $table) {
            $table->foreignId('rol_id')->after('id')->constrained('roles')->restrictOnDelete();
            $table->enum('estado', ['activo', 'inactivo', 'suspendido'])->default('activo')->after('password');
            $table->timestamp('ultimo_acceso_en')->nullable()->after('estado');
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::table('usuarios', function (Blueprint $table) {
            $table->dropForeign(['rol_id']);
            $table->dropColumn(['rol_id', 'estado', 'ultimo_acceso_en', 'deleted_at']);
        });
    }
};
