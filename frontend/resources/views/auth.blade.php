@extends('layout')
@section('title', ($register ? 'Crear cuenta' : 'Entrar').' · Lunario')
@section('body', 'auth')
@section('assets') @vite('resources/css/app.css') @endsection
@section('content')
<main class="auth-card">
    <div class="auth-moon" aria-hidden="true"></div>
    <p class="wordmark">Lunario</p>
    <h1>{{ $register ? 'Crea tu cuenta' : 'Los cumpleaños de tu gente, bajo la misma luna' }}</h1>
    <form method="post" action="{{ $register ? '/registro' : '/entrar' }}" class="stack">
        @csrf
        @error('form') <p class="form-error" role="alert">{{ $message }}</p> @enderror
        @if ($register)
            <label>Tu nombre <input name="name" value="{{ old('name') }}" required maxlength="80" autocomplete="name"></label>
        @endif
        <label>Correo <input type="email" name="email" value="{{ old('email') }}" required autocomplete="email"></label>
        <label>Contraseña
            <input type="password" name="password" required @if ($register) minlength="10" @endif autocomplete="{{ $register ? 'new-password' : 'current-password' }}">
            @if ($register) <small>Al menos 10 caracteres.</small> @endif
        </label>
        @if ($register)
            <label>Código de invitación <input name="invite" required autocomplete="off">
                <small>Es el INVITE_CODE del archivo .env del servidor.</small></label>
        @endif
        <button class="btn primary">{{ $register ? 'Crear cuenta' : 'Entrar' }}</button>
    </form>
    <p class="auth-alt">
        @if ($register) ¿Ya tienes cuenta? <a href="/entrar">Entra</a>
        @else ¿Primera vez? <a href="/registro">Crea tu cuenta</a> @endif
    </p>
</main>
@endsection
