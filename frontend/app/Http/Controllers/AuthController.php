<?php

namespace App\Http\Controllers;

use App\Services\Api;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function show(Request $request)
    {
        if ($request->session()->has('api_token')) {
            return redirect('/');
        }

        return view('auth', ['register' => $request->is('registro')]);
    }

    public function login(Request $request, Api $api)
    {
        return $this->enter($request, $api, '/auth/login', ['email', 'password']);
    }

    public function register(Request $request, Api $api)
    {
        return $this->enter($request, $api, '/auth/register', ['name', 'email', 'password', 'invite']);
    }

    private function enter(Request $request, Api $api, string $path, array $fields)
    {
        $data = array_map(fn ($field) => (string) $request->input($field), array_combine($fields, $fields));
        $response = $api->send('POST', $path, json_encode($data));

        if (! $response?->successful()) {
            return back()->withInput($request->only('name', 'email'))
                ->withErrors(['form' => $response?->json('error') ?? 'El servidor no responde. Intenta de nuevo en un momento.']);
        }

        $request->session()->regenerate();
        $request->session()->put('api_token', $response->json('token'));

        return redirect('/');
    }

    public function logout(Request $request, Api $api)
    {
        $api->send('POST', '/auth/logout');
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/entrar');
    }
}
