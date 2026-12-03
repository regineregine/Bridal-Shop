<?php

return [
    'paths' => ['api/*', 'storage/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    // Comma-separated list of frontend origins, e.g. https://promise.vercel.app
    'allowed_origins' => array_filter(array_map('trim', explode(',', env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:4173')))),

    // Optional pattern for Vercel preview URLs, e.g. #^https://promise-[a-z0-9-]+\.vercel\.app$#
    'allowed_origins_patterns' => array_filter([env('CORS_ALLOWED_ORIGIN_PATTERN')]),

    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'Idempotency-Key', 'X-Requested-With'],

    'exposed_headers' => [],

    'max_age' => 3600,

    // Bearer tokens are used, not cookies.
    'supports_credentials' => false,
];
