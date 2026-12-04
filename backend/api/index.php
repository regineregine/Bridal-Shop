<?php

// Vercel entry point (vercel-php runtime): every request is handed to Laravel's front controller.
// This file runs only on Vercel; locally `php artisan serve` uses public/index.php directly.

// Vercel's disk is read-only except /tmp, so Laravel's caches and compiled views go there
// (unless the project's environment variables say otherwise).
foreach ([
    'APP_CONFIG_CACHE' => '/tmp/config.php',
    'APP_EVENTS_CACHE' => '/tmp/events.php',
    'APP_PACKAGES_CACHE' => '/tmp/packages.php',
    'APP_ROUTES_CACHE' => '/tmp/routes.php',
    'APP_SERVICES_CACHE' => '/tmp/services.php',
    'VIEW_COMPILED_PATH' => '/tmp',
] as $name => $default) {
    if (getenv($name) === false) {
        putenv("{$name}={$default}");
        $_ENV[$name] = $_SERVER[$name] = $default;
    }
}

// This script lives in /api, so PHP reports SCRIPT_NAME=/api/index.php and Laravel would take "/api"
// as the site's base path, turning /api/products into /products (404). Present the front controller
// as /index.php so the full path, /api included, reaches the router.
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';
$_SERVER['SCRIPT_FILENAME'] = realpath(__DIR__.'/../public/index.php');

require __DIR__.'/../public/index.php';
