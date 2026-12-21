<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Authenticated routes: Sanctum token and a limit of 60 requests per minute per user (C-04).
// `auth` comes before `throttle` so the limiter knows who the user is.
Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
});
