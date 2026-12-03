<?php

namespace App\Notifications;

use App\Models\Reservation;
use App\Support\CustomerMail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AppointmentStatusChanged extends Notification
{
    public function __construct(public Reservation $reservation) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $r = $this->reservation;
        $when = $r->appointment_date->format('l, F j, Y')." at {$r->appointment_time}";
        $mail = (new MailMessage)->greeting('Hello '.strtok($r->name, ' ').',')->salutation('Promise, a bridal atelier');

        return match ($r->status) {
            'confirmed' => $mail->subject('Your appointment is confirmed')
                ->line("Your {$r->type} on {$when} is confirmed. We look forward to seeing you.")
                ->action('See your appointments', CustomerMail::link('/account?tab=appointments')),
            'cancelled' => $mail->subject('Your appointment has been cancelled')
                ->line("Your {$r->type} on {$when} has been cancelled.")
                ->line('If you would still like to visit, you are welcome to request another time.')
                ->action('Book an appointment', CustomerMail::link('/appointments')),
            default => $mail->subject('Your appointment has been updated')
                ->line("Your {$r->type} on {$when} is now marked as {$r->status}."),
        };
    }
}
