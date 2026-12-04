<?php

namespace App\Notifications;

use App\Models\Order;
use App\Support\CustomerMail;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OrderPlaced extends Notification
{
    public function __construct(public Order $order) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $o = $this->order->loadMissing('items');
        $mail = (new MailMessage)
            ->subject("Your order {$o->order_number} is placed")
            ->greeting('Thank you, '.($o->shipping_address['first_name'] ?? 'there').'.')
            ->line('Your order is waiting for the atelier to confirm it. No payment has been taken.');
        foreach ($o->items as $item) {
            $mail->line("{$item->quantity} × {$item->product_name} (size {$item->size}): ₱".number_format($item->price * $item->quantity, 2));
        }

        return $mail
            ->line('Total: ₱'.number_format((float) $o->total_price, 2))
            ->line('The atelier will contact you to arrange payment and delivery once your order is confirmed.')
            ->action('View your order', CustomerMail::link("/orders/{$o->id}"))
            ->salutation('Promise, a bridal atelier');
    }
}
