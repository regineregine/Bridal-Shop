<?php

return [
    // Number of appointments the boutique can host in one time slot.
    'slot_capacity' => (int) env('APPOINTMENT_SLOT_CAPACITY', 1),

    // Appointments can be requested from this many days ahead...
    'booking_min_lead_days' => (int) env('APPOINTMENT_MIN_LEAD_DAYS', 1),
    // ...up to this many days ahead.
    'booking_window_days' => (int) env('APPOINTMENT_WINDOW_DAYS', 180),

    // Flat delivery fee in PHP. The original storefront charged no delivery fee.
    'shipping_fee' => (float) env('SHIPPING_FEE', 0),

    // The atelier's local time zone: decides "today", the booking window and order-number dates.
    // Stored timestamps stay in UTC.
    'timezone' => env('ATELIER_TIMEZONE', 'Asia/Manila'),

    // Where password-reset links point to.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
