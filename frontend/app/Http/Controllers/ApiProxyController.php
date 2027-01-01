<?php

namespace App\Http\Controllers;

use App\Services\Api;
use Illuminate\Http\Request;

class ApiProxyController extends Controller
{
    public function forward(Request $request, Api $api, string $path)
    {
        // Se reenvía el cuerpo tal cual: Laravel convierte los textos vacíos en null.
        $response = $api->send($request->method(), "/{$path}", $request->getContent());

        if (! $response) {
            return response()->json(['error' => 'El servidor no responde. Intenta de nuevo en un momento.'], 503);
        }
        if ($response->status() === 401) {
            $request->session()->invalidate();
        }

        return response($response->body(), $response->status())->header('Content-Type', 'application/json');
    }

    public function feed(Api $api, string $token)
    {
        $response = $api->send('GET', "/feed/{$token}");
        abort_unless($response?->successful(), $response ? 404 : 503);

        return response($response->body())->header('Content-Type', 'text/calendar; charset=utf-8');
    }
}
