<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Rotas autenticadas: token Sanctum e limite de 60 requisições por minuto por usuário (C-04).
// `auth` vem antes de `throttle` para o limite saber quem é o usuário.
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
});
