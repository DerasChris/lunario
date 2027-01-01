<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RequireSession
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->session()->has('api_token')) {
            return $next($request);
        }

        return $request->is('api/*')
            ? response()->json(['error' => 'Tu sesión terminó. Entra de nuevo.'], 401)
            : redirect('/entrar');
    }
}
