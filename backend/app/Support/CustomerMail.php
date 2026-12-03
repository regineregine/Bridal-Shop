<?php

namespace App\Support;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Notification as Notifier;
use Throwable;

/**
 * Sends a customer email without ever failing the request that triggered it.
 * A booking or order is already saved when this runs; a mail outage is logged, not shown to the bride.
 */
class CustomerMail
{
    public static function send(?string $email, Notification $notification): void
    {
        if (! $email) {
            return;
        }
        try {
            Notifier::route('mail', $email)->notifyNow($notification);
        } catch (Throwable $e) {
            report($e);
        }
    }

    public static function link(string $path): string
    {
        return rtrim((string) config('atelier.frontend_url'), '/').$path;
    }
}
