<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('proyectos', 'resumen_cierre')) {
            Schema::table('proyectos', function (Blueprint $table) {
                $table->text('resumen_cierre')->nullable()->after('criterios_aceptacion');
            });
        }

        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("
                ALTER TABLE `proyectos`
                MODIFY COLUMN `estado` ENUM(
                    'planeacion',
                    'en_ejecucion',
                    'pausado',
                    'en_cierre',
                    'cancelacion_solicitada',
                    'cerrado',
                    'cancelado'
                ) NOT NULL DEFAULT 'planeacion'
            ");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlite') {
            DB::table('proyectos')
                ->where('estado', 'cancelacion_solicitada')
                ->update(['estado' => 'en_ejecucion']);

            DB::statement("
                ALTER TABLE `proyectos`
                MODIFY COLUMN `estado` ENUM(
                    'planeacion',
                    'en_ejecucion',
                    'pausado',
                    'en_cierre',
                    'cerrado',
                    'cancelado'
                ) NOT NULL DEFAULT 'planeacion'
            ");
        }

        if (Schema::hasColumn('proyectos', 'resumen_cierre')) {
            Schema::table('proyectos', function (Blueprint $table) {
                $table->dropColumn('resumen_cierre');
            });
        }
    }
};
