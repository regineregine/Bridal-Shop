<?php

namespace App\Notifications;

use App\Models\Reservation;
use App\Support\CustomerMail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AppointmentRequested extends Notification
{
    public function __construct(public Reservation $reservation) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $r = $this->reservation;

        $mail = (new MailMessage)
            ->subject('We received your appointment request')
            ->greeting('Thank you, '.strtok($r->name, ' ').'.')
            ->line("We received your request: {$r->type}, ".$r->appointment_date->format('l, F j, Y')." at {$r->appointment_time}.")
            ->line('The time is held for you while the atelier reviews it. This is not yet a confirmation: you will hear from us once it is confirmed.')
            ->salutation('Promise, a bridal atelier');

        // Only signed-in customers have an appointments page to return to.
        return $r->user_id ? $mail->action('See your appointments', CustomerMail::link('/account?tab=appointments')) : $mail;
    }
}
