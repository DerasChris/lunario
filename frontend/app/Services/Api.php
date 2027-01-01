<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

/** Cliente de la API de Express. El token vive en la sesión y nunca llega al navegador. */
class Api
{
    private function http(): PendingRequest
    {
        $http = Http::baseUrl(config('services.api.url'))->acceptJson()->timeout(15)->connectTimeout(5);
        $token = session('api_token');

        return $token ? $http->withToken($token) : $http;
    }

    /** Devuelve null cuando la API no responde. */
    public function send(string $method, string $path, string $json = '{}'): ?Response
    {
        try {
            return $this->http()->withBody($json ?: '{}', 'application/json')->send($method, $path);
        } catch (ConnectionException $e) {
            report($e);

            return null;
        }
    }
}
