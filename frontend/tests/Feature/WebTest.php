<?php

namespace Tests\Feature;

use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WebTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Http::preventStrayRequests();
    }

    public function test_sin_sesion_manda_a_entrar(): void
    {
        $this->get('/')->assertRedirect('/entrar');
        $this->getJson('/api/me')->assertStatus(401);
    }

    public function test_entrar_guarda_el_token_en_la_sesion(): void
    {
        Http::fake(['*/auth/login' => Http::response(['token' => 'abc'])]);
        $this->post('/entrar', ['email' => 'a@b.co', 'password' => 'x'])
            ->assertRedirect('/')->assertSessionHas('api_token', 'abc');
    }

    public function test_entrar_muestra_el_error_de_la_api(): void
    {
        Http::fake(['*/auth/login' => Http::response(['error' => 'No coinciden'], 401)]);
        $this->post('/entrar', ['email' => 'a@b.co', 'password' => 'x'])->assertSessionHasErrors(['form' => 'No coinciden']);
    }

    public function test_el_proxy_reenvia_el_token_y_el_cuerpo_sin_cambios(): void
    {
        Http::fake(['*/people' => Http::response(['id' => 1], 201)]);
        $this->withSession(['api_token' => 'abc'])
            ->postJson('/api/people', ['name' => 'Ana', 'notes' => ''])->assertStatus(201);
        Http::assertSent(fn (Request $r) => $r->hasHeader('Authorization', 'Bearer abc') && $r['notes'] === '');
    }

    public function test_el_proxy_solo_acepta_rutas_conocidas(): void
    {
        $this->withSession(['api_token' => 'abc'])->getJson('/api/auth/logout')->assertNotFound();
    }

    public function test_una_sesion_vencida_se_cierra(): void
    {
        Http::fake(['*/me' => Http::response(['error' => 'x'], 401)]);
        $this->withSession(['api_token' => 'viejo'])->getJson('/api/me')->assertStatus(401)->assertSessionMissing('api_token');
    }
}
