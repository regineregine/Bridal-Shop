<?php

use App\Http\Controllers\Api\Admin\CustomerAdminController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\OrderAdminController;
use App\Http\Controllers\Api\Admin\ProductAdminController;
use App\Http\Controllers\Api\Admin\ReservationAdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BridalLookController;
use App\Http\Controllers\Api\CollectionController;
use App\Http\Controllers\Api\ContactController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\JourneyController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\StyleController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// ---- Public ---------------------------------------------------------------
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/facets', [ProductController::class, 'facets']);
Route::get('/products/{id}', [ProductController::class, 'show'])->whereNumber('id');
Route::get('/products/{id}/related', [ProductController::class, 'related'])->whereNumber('id');
Route::get('/products/{id}/complete-the-look', [ProductController::class, 'completeTheLook'])->whereNumber('id');
Route::get('/checkout/options', [OrderController::class, 'options']);
Route::get('/collections', [CollectionController::class, 'index']);
Route::get('/media/{path}', [MediaController::class, 'show'])->where('path', '[A-Za-z0-9-]+/[A-Za-z0-9.-]+');

Route::get('/reservations/options', [ReservationController::class, 'options']);
Route::get('/reservations/availability', [ReservationController::class, 'availability']);

Route::middleware('throttle:forms')->group(function () {
    // Guests may request an appointment; a signed-in customer's token links it to her account.
    Route::post('/reservations', [ReservationController::class, 'store']);
    Route::post('/contact', [ContactController::class, 'store']);
    Route::post('/recommendations', [StyleController::class, 'recommend']);
});

// ---- Signed-in customers --------------------------------------------------
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/user/profile', [UserController::class, 'updateProfile']);
    Route::post('/user/address', [UserController::class, 'updateAddress']);
    Route::post('/user/password', [UserController::class, 'changePassword']);

    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:forms');
    Route::get('/orders/{id}', [OrderController::class, 'show'])->whereNumber('id');
    Route::post('/orders/{id}/cancel', [OrderController::class, 'cancel'])->whereNumber('id');

    Route::get('/my/reservations', [ReservationController::class, 'mine']);
    Route::post('/my/reservations/{id}/cancel', [ReservationController::class, 'cancel'])->whereNumber('id');

    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/favorites', [FavoriteController::class, 'store']);
    Route::delete('/favorites/{productId}', [FavoriteController::class, 'destroy'])->whereNumber('productId');

    Route::get('/looks', [BridalLookController::class, 'index']);
    Route::post('/looks', [BridalLookController::class, 'store']);
    Route::get('/looks/{id}', [BridalLookController::class, 'show'])->whereNumber('id');
    Route::patch('/looks/{id}', [BridalLookController::class, 'update'])->whereNumber('id');
    Route::delete('/looks/{id}', [BridalLookController::class, 'destroy'])->whereNumber('id');
    Route::post('/looks/{id}/items', [BridalLookController::class, 'addItem'])->whereNumber('id');
    Route::delete('/looks/{id}/items/{productId}', [BridalLookController::class, 'removeItem'])->whereNumber(['id', 'productId']);

    Route::get('/style-profile', [StyleController::class, 'show']);
    Route::put('/style-profile', [StyleController::class, 'save']);

    Route::get('/journey', [JourneyController::class, 'show']);
    Route::post('/journey/{key}/toggle', [JourneyController::class, 'toggle']);

    // ---- Atelier admin ----------------------------------------------------
    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', DashboardController::class);
        Route::get('/products', [ProductAdminController::class, 'index']);
        Route::post('/products', [ProductAdminController::class, 'store']);
        // POST with _method=PATCH is accepted too, so multipart image uploads work.
        Route::match(['patch', 'post'], '/products/{product}', [ProductAdminController::class, 'update']);
        Route::delete('/products/{product}', [ProductAdminController::class, 'destroy']);
        Route::get('/orders', [OrderAdminController::class, 'index']);
        Route::patch('/orders/{order}', [OrderAdminController::class, 'update']);
        Route::get('/reservations', [ReservationAdminController::class, 'index']);
        Route::patch('/reservations/{reservation}', [ReservationAdminController::class, 'update']);
        Route::get('/customers', [CustomerAdminController::class, 'index']);
        Route::get('/messages', [CustomerAdminController::class, 'messages']);
        Route::patch('/messages/{message}', [CustomerAdminController::class, 'updateMessage']);
    });
});
