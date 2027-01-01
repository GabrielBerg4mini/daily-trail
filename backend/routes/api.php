<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\HabitController;
use Illuminate\Support\Facades\Route;

// Public auth routes. Each has its own limiter (C-04), defined in AppServiceProvider.
Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:register');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');

// Authenticated routes: Sanctum token and a limit of 60 requests per minute per user (C-04).
// `auth` comes before `throttle` so the limiter knows who the user is.
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    Route::get('/habits', [HabitController::class, 'index']);
    Route::post('/habits', [HabitController::class, 'store']);
    Route::put('/habits/{habit}', [HabitController::class, 'update']);
    Route::delete('/habits/{habit}', [HabitController::class, 'destroy']);
    Route::patch('/habits/{habit}/archive', [HabitController::class, 'archive']);
    Route::patch('/habits/{habit}/unarchive', [HabitController::class, 'unarchive']);
});
