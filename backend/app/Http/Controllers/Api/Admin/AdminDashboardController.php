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
        $totalBitacora = BitacoraAuditoria::count();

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

        $recentActivity = BitacoraAuditoria::with(['usuario.rol', 'proyecto'])
            ->latest('created_at')
            ->limit(25)
            ->get()
            ->map(function ($item) {
                return [
                    'id'        => $item->id,
                    'user'      => $item->usuario?->nombre ?? 'Sistema',
                    'role'      => $item->usuario?->rol?->nombre ?? 'Sistema',
                    'action'    => $item->motivo ?: $item->accion,
                    'project'   => $item->proyecto?->nombre ?? 'General',
                    'createdAt' => optional($item->created_at)->toIso8601String(),
                ];
            });

        return response()->json([
            'summary' => [
                'totalProjects'        => $proyectosActivos,
                'activeUsers'          => $usuariosActivos,
                'pendingCancellations' => $cancelacionesPendientes,
                'auditEntries'         => $totalBitacora,
            ],
            'kpis' => [
                [
                    'title'  => 'Proyectos Activos',
                    'value'  => $proyectosActivos,
                    'icon'   => 'fa-diagram-project',
                    'tone'   => 'blue',
                    'helper' => 'En curso actualmente',
                ],
                [
                    'title'  => 'Usuarios Activos',
                    'value'  => $usuariosActivos,
                    'icon'   => 'fa-user-check',
                    'tone'   => 'green',
                    'helper' => "De {$totalUsuarios} cuentas registradas",
                ],
                [
                    'title'  => 'Cancelaciones Pendientes',
                    'value'  => $cancelacionesPendientes,
                    'icon'   => 'fa-circle-exclamation',
                    'tone'   => 'amber',
                    'helper' => 'Solicitudes por dictaminar',
                ],
                [
                    'title'  => 'Registros Bitácora',
                    'value'  => $totalBitacora,
                    'icon'   => 'fa-shield-halved',
                    'tone'   => 'violet',
                    'helper' => 'Eventos registrados',
                ],
            ],
            'weeklyActivity'   => $weeklyActivity,
            'roleDistribution' => $roleDistribution,
            'recentActivity'   => $recentActivity,
        ]);
    }
}
