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
Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);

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
        Route::get('/solicitudes-cancelacion', [ProyectoAdminController::class, 'solicitudesCancelacion']);
        Route::patch('/proyectos/{proyecto}/cancelacion', [ProyectoAdminController::class, 'dictaminarCancelacion']);
        Route::get('/bitacora', [BitacoraController::class, 'index']);
    });

    // 2. MÓDULO PROJECT MANAGER
    Route::middleware('rol:pm')->prefix('pm')->group(function () {
        Route::get('/catalogos', [PmProyectoController::class, 'catalogos']);
        Route::get('/proyectos', [PmProyectoController::class, 'index']);
        Route::post('/proyectos', [PmProyectoController::class, 'store']);
        Route::get('/proyectos/{proyecto}', [PmProyectoController::class, 'show']);
        Route::put('/proyectos/{proyecto}', [PmProyectoController::class, 'update']);
        Route::post('/proyectos/{proyecto}/solicitar-cancelacion', [PmProyectoController::class, 'solicitarCancelacion']);

        Route::post('/proyectos/{proyecto}/miembros', [PmProyectoController::class, 'asignarMiembro']);
        Route::delete('/proyectos/{proyecto}/miembros/{miembro}', [PmProyectoController::class, 'removerMiembro']);
        Route::post('/proyectos/{proyecto}/invitaciones-cliente', [PmProyectoController::class, 'invitarCliente']);
        Route::patch('/invitaciones-cliente/{invitacion}/revocar', [PmProyectoController::class, 'revocarInvitacionCliente']);

        Route::get('/proyectos/{proyecto}/entregables', [PmEntregableController::class, 'index']);
        Route::post('/proyectos/{proyecto}/entregables', [PmEntregableController::class, 'store']);
        Route::put('/entregables/{entregable}', [PmEntregableController::class, 'update']);
        Route::delete('/entregables/{entregable}', [PmEntregableController::class, 'destroy']);
        Route::patch('/entregables/{entregable}/validar', [PmEntregableController::class, 'validarEntrega']);
        Route::get('/proyectos/{proyecto}/registros-horas', [PmEntregableController::class, 'registrosHoras']);
        Route::patch('/registros-horas/{registroHoras}/revisar', [PmEntregableController::class, 'revisarHoras']);

        Route::get('/proyectos/{proyecto}/presupuestos', [PmPresupuestoController::class, 'index']);
        Route::post('/proyectos/{proyecto}/presupuestos', [PmPresupuestoController::class, 'store']);
        Route::patch('/presupuestos/{presupuesto}/autorizar', [PmPresupuestoController::class, 'autorizar']);
        Route::post('/proyectos/{proyecto}/gastos', [PmPresupuestoController::class, 'registrarGasto']);

        Route::get('/proyectos/{proyecto}/modificaciones', [PmModificacionController::class, 'index']);
        Route::post('/proyectos/{proyecto}/modificaciones', [PmModificacionController::class, 'store']);
    });

    // 3. MÓDULO COLABORADOR
    Route::middleware('rol:colaborador')->prefix('colaborador')->group(function () {
        Route::get('/proyectos', [ColaboradorController::class, 'misProyectos']);
        Route::get('/entregables', [ColaboradorController::class, 'misEntregables']);
        Route::patch('/entregables/{entregable}/avance', [ColaboradorController::class, 'reportarAvance']);
        Route::post('/entregables/{entregable}/horas', [ColaboradorController::class, 'registrarHoras']);
        Route::get('/horas', [ColaboradorController::class, 'misHoras']);
    });

    // 4. PORTAL DEL CLIENTE EXTERNO
    Route::middleware('rol:cliente')->prefix('cliente')->group(function () {
        Route::get('/proyectos', [ClientePortalController::class, 'proyectosAutorizados']);
        Route::get('/proyectos/{proyecto}', [ClientePortalController::class, 'verProyecto']);
        Route::get('/proyectos/{proyecto}/historial-revisiones', [ClientePortalController::class, 'historialRevisiones']);
        Route::patch('/entregables/{entregable}/dictaminar', [ClientePortalController::class, 'dictaminarEntregable']);
        Route::patch('/modificaciones/{solicitud}/dictaminar', [ClientePortalController::class, 'dictaminarModificacion']);
    });
});