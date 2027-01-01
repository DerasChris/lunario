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
        <button type="button" id="bell" class="btn icon" popovertarget="reminders" aria-label="Recordatorios">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9M10 20.5a2.3 2.3 0 0 0 4 0"/></svg>
            <span class="badge" hidden></span>
        </button>
    </header>
    <main id="view" tabindex="-1"><p class="loading">Cargando…</p></main>
</div>
<div id="reminders" popover></div>
<div id="toasts" aria-live="polite"></div>
<div id="print-root"></div>
<form id="logout" method="post" action="/salir" hidden>@csrf</form>
@endsection
