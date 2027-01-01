@extends('layout')
@section('assets') @vite(['resources/css/app.css', 'resources/js/app.js']) @endsection
@section('content')
<div id="app">
    <header class="topbar">
        <a class="wordmark" href="#inicio">Lunario</a>
        <nav aria-label="Secciones">
            <a href="#inicio">Inicio</a>
            <a href="#calendario">Calendario</a>
            <a href="#personas">Personas</a>
            <a href="#imprimir">Imprimir</a>
            <a href="#ajustes">Ajustes</a>
        </nav>
    </header>
    <main id="view" tabindex="-1"><p class="loading">Cargando…</p></main>
</div>
<div id="toasts" aria-live="polite"></div>
<div id="print-root"></div>
<form id="logout" method="post" action="/salir" hidden>@csrf</form>
@endsection
