<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BitacoraAuditoria;
use App\Models\Proyecto;
use App\Models\Rol;
use App\Models\Usuario;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AdminDashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $usuariosActivos = Usuario::where('estado', 'activo')->count();
        $totalUsuarios = Usuario::count();
        $proyectosActivos = Proyecto::whereNotIn('estado', ['cancelado', 'cerrado'])->count();
        $cancelacionesPendientes = Proyecto::where('estado', 'cancelacion_solicitada')->count();
        $eventosHoy = BitacoraAuditoria::whereDate('created_at', Carbon::today())->count();

        $fechaInicio = Carbon::today()->subDays(6);
        $actividadCruda = BitacoraAuditoria::select(
                DB::raw('DATE(created_at) as fecha'),
                DB::raw('COUNT(*) as total')
            )
            ->where('created_at', '>=', $fechaInicio)
            ->groupBy('fecha')
            ->pluck('total', 'fecha');

        $diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        $weeklyActivity = [];

        for ($i = 0; $i < 7; $i++) {
            $fecha = $fechaInicio->copy()->addDays($i);
            $fechaStr = $fecha->toDateString();

            $weeklyActivity[] = [
                'date'  => $fechaStr,
                'day'   => $diasSemana[$fecha->dayOfWeek],
                'count' => (int) ($actividadCruda[$fechaStr] ?? 0),
            ];
        }

        $roles = Rol::withCount(['usuarios' => fn($q) => $q->where('estado', 'activo')])->get();

        $roleDistribution = $roles->map(function ($rol) use ($usuariosActivos) {
            $count = (int) $rol->usuarios_count;
            $percentage = $usuariosActivos > 0 ? round(($count / $usuariosActivos) * 100, 1) : 0;

            return [
                'role'       => $rol->clave,
                'label'      => $rol->nombre,
                'count'      => $count,
                'percentage' => $percentage,
            ];
        });

        return response()->json([
            'kpis' => [
                [
                    'title'  => 'Usuarios Activos',
                    'value'  => $usuariosActivos,
                    'icon'   => 'fa-users',
                    'tone'   => 'blue',
                    'helper' => "De {$totalUsuarios} cuentas registradas",
                ],
                [
                    'title'  => 'Proyectos Activos',
                    'value'  => $proyectosActivos,
                    'icon'   => 'fa-folder-open',
                    'tone'   => 'emerald',
                    'helper' => 'En curso actualmente',
                ],
                [
                    'title'  => 'Cancelaciones Pendientes',
                    'value'  => $cancelacionesPendientes,
                    'icon'   => 'fa-triangle-exclamation',
                    'tone'   => 'amber',
                    'helper' => 'Solicitudes por dictaminar',
                ],
                [
                    'title'  => 'Auditoría Hoy',
                    'value'  => $eventosHoy,
                    'icon'   => 'fa-shield-halved',
                    'tone'   => 'purple',
                    'helper' => 'Eventos en bitácora hoy',
                ],
            ],
            'weeklyActivity'   => $weeklyActivity,
            'roleDistribution' => $roleDistribution,
        ]);
    }
}