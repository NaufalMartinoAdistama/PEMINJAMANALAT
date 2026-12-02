<?php

namespace App\Providers;

use App\Auth\ResilientUserProvider;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Auth::provider('resilient_eloquent', function ($app, array $config) {
            return new ResilientUserProvider($app['hash'], $config['model']);
        });
    }
}
