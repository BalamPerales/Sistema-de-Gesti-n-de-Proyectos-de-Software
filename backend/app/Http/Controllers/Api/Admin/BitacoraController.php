<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BitacoraAuditoria;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BitacoraController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = BitacoraAuditoria::with([
            'usuario:id,nombre,email',
            'proyecto:id,codigo,nombre',
        ]);

        if ($request->filled('proyecto_id')) {
            $query->where('proyecto_id', $request->integer('proyecto_id'));
        }

        if ($request->filled('accion')) {
            $query->where('accion', 'like', '%' . $request->string('accion') . '%');
        }

        return response()->json($query->latest()->paginate(25));
    }
}