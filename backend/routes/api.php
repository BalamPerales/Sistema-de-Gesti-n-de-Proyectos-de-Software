<?php

use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\BitacoraController;
use App\Http\Controllers\Api\Admin\ProyectoAdminController;
use App\Http\Controllers\Api\Admin\UsuarioAdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Cliente\ClientePortalController;
use App\Http\Controllers\Api\Colaborador\ColaboradorController;
use App\Http\Controllers\Api\Pm\PmEntregableController;
use App\Http\Controllers\Api\Pm\PmModificacionController;
use App\Http\Controllers\Api\Pm\PmPresupuestoController;
use App\Http\Controllers\Api\Pm\PmProyectoController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    DB::connection()->getPdo();

    return response()->json([
        'status'   => 'ok',
        'database' => DB::connection()->getDatabaseName(),
    ]);
});

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // 1. MÓDULO ADMINISTRADOR
    Route::middleware('rol:admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index']);
        Route::get('/usuarios', [UsuarioAdminController::class, 'index']);
        Route::post('/usuarios', [UsuarioAdminController::class, 'store']);
        Route::put('/usuarios/{usuario}', [UsuarioAdminController::class, 'update']);
        Route::patch('/usuarios/{usuario}/estado', [UsuarioAdminController::class, 'cambiarEstado']);
        Route::get('/proyectos', [ProyectoAdminController::class, 'index']);
        Route::patch('/proyectos/{proyecto}/cancelacion', [ProyectoAdminController::class, 'dictaminarCancelacion']);
        Route::get('/bitacora', [BitacoraController::class, 'index']);
    });

    // 2. MÓDULO PROJECT MANAGER
    Route::middleware('rol:pm')->prefix('pm')->group(function () {
        Route::get('/proyectos', [PmProyectoController::class, 'index']);
        Route::post('/proyectos', [PmProyectoController::class, 'store']);
        Route::get('/proyectos/{proyecto}', [PmProyectoController::class, 'show']);
        Route::put('/proyectos/{proyecto}', [PmProyectoController::class, 'update']);
        Route::post('/proyectos/{proyecto}/miembros', [PmProyectoController::class, 'asignarMiembro']);
        Route::post('/proyectos/{proyecto}/invitaciones-cliente', [PmProyectoController::class, 'invitarCliente']);

        Route::post('/proyectos/{proyecto}/entregables', [PmEntregableController::class, 'store']);
        Route::patch('/entregables/{entregable}/validar', [PmEntregableController::class, 'validarEntrega']);
        Route::patch('/registros-horas/{registroHoras}/revisar', [PmEntregableController::class, 'revisarHoras']);

        Route::post('/proyectos/{proyecto}/presupuestos', [PmPresupuestoController::class, 'store']);
        Route::patch('/presupuestos/{presupuesto}/autorizar', [PmPresupuestoController::class, 'autorizar']);

        Route::post('/proyectos/{proyecto}/modificaciones', [PmModificacionController::class, 'store']);
    });

    // 3. MÓDULO COLABORADOR
    Route::middleware('rol:colaborador')->prefix('colaborador')->group(function () {
        Route::get('/proyectos', [ColaboradorController::class, 'misProyectos']);
        Route::get('/entregables', [ColaboradorController::class, 'misEntregables']);
        Route::patch('/entregables/{entregable}/avance', [ColaboradorController::class, 'reportarAvance']);
        Route::post('/entregables/{entregable}/horas', [ColaboradorController::class, 'registrarHoras']);
    });

    // 4. PORTAL DEL CLIENTE EXTERNO
    Route::middleware('rol:cliente')->prefix('cliente')->group(function () {
        Route::get('/proyectos', [ClientePortalController::class, 'proyectosAutorizados']);
        Route::get('/proyectos/{proyecto}', [ClientePortalController::class, 'verProyecto']);
        Route::patch('/entregables/{entregable}/dictaminar', [ClientePortalController::class, 'dictaminarEntregable']);
        Route::patch('/modificaciones/{solicitud}/dictaminar', [ClientePortalController::class, 'dictaminarModificacion']);
    });
});