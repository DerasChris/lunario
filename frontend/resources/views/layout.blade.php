<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="robots" content="noindex">
    <title>@yield('title', 'Lunario')</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    @yield('assets')
</head>
<body class="@yield('body')">
    @yield('content')
</body>
</html>
