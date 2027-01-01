<?php

use App\Http\Controllers\ApiProxyController;
use App\Http\Controllers\AuthController;
use App\Http\Middleware\RequireSession;
use Illuminate\Support\Facades\Route;

Route::get('/entrar', [AuthController::class, 'show']);
Route::get('/registro', [AuthController::class, 'show']);
Route::middleware('throttle:10,1')->group(function () {
    Route::post('/entrar', [AuthController::class, 'login']);
    Route::post('/registro', [AuthController::class, 'register']);
});

Route::get('/calendario/{token}.ics', [ApiProxyController::class, 'feed'])
    ->where('token', '[a-f0-9]{48}')->middleware('throttle:60,1');

Route::middleware(RequireSession::class)->group(function () {
    Route::view('/', 'app');
    Route::post('/salir', [AuthController::class, 'logout']);

    // Solo estas rutas de la API se pueden usar desde el navegador.
    Route::match(['GET', 'POST', 'PUT', 'DELETE'], '/api/{path}', [ApiProxyController::class, 'forward'])
        ->where('path', 'me|settings|people|people/[0-9]+|feed/rotate|reminders/test|reminders/seen|push/subscribe|push/unsubscribe|push/test');
});
