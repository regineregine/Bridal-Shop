<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeAdmin extends Command
{
    protected $signature = 'promise:make-admin {email : Email of an existing account} {--revoke : Remove admin access instead}';

    protected $description = 'Grant (or revoke) atelier admin access for an existing account';

    public function handle(): int
    {
        $user = User::where('email', $this->argument('email'))->first();
        if (! $user) {
            $this->error('No account with that email. Register it on the site first.');

            return self::FAILURE;
        }
        $user->role = $this->option('revoke') ? 'customer' : 'admin';
        $user->save();
        $this->info("{$user->email} is now {$user->role}.");

        return self::SUCCESS;
    }
}
