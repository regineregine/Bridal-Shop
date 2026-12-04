<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Dates as the atelier sees them. Timestamps are stored in UTC (config app.timezone), but "today",
 * the booking window, "upcoming" and order-number dates follow the atelier's local time
 * (ATELIER_TIMEZONE, default Asia/Manila): at 01:00 on the 4th in Manila it is still the 3rd in UTC.
 */
class AtelierClock
{
    public static function timezone(): string
    {
        return (string) config('atelier.timezone', 'Asia/Manila');
    }

    public static function now(): CarbonImmutable
    {
        return CarbonImmutable::now(self::timezone());
    }

    public static function today(): CarbonImmutable
    {
        return self::now()->startOfDay();
    }

    /** Today's date in the atelier, as Y-m-d (for comparing with DATE columns). */
    public static function todayString(): string
    {
        return self::today()->toDateString();
    }
}
