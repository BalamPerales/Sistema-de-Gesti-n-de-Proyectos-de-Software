<?php

use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\UsuarioAdminController;
use App\Http\Controllers\Api\AuthController;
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

    Route::middleware('rol:admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index']);

        Route::get('/usuarios', [UsuarioAdminController::class, 'index']);
        Route::post('/usuarios', [UsuarioAdminController::class, 'store']);
        Route::put('/usuarios/{usuario}', [UsuarioAdminController::class, 'update']);
        Route::patch('/usuarios/{usuario}/estado', [UsuarioAdminController::class, 'cambiarEstado']);
    });
});