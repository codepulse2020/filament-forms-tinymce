<?php

declare(strict_types=1);

use CodePulse2020\FilamentFormsTinymce\Tests\Browser\EditorForm;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Livewire\Livewire;
use Orchestra\Testbench\Foundation\Application;

if (is_file($_SERVER['DOCUMENT_ROOT'].parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))) {
    return false;
}

require dirname(__DIR__, 2).'/vendor/autoload.php';

$app = Application::create(options: ['enabled_package_discoveries' => true]);
$app['config']->set([
    'app.key' => 'base64:'.base64_encode(str_repeat('t', 32)),
    'app.debug' => true,
    'session.driver' => 'file',
    'filament-forms-tinymce.use_cdn' => ($_COOKIE['tinymce-source'] ?? null) !== 'local',
]);

Livewire::component('editor-form', EditorForm::class);
Route::middleware('web')->get('/', fn (): string => Blade::render(<<<'BLADE'
    <!doctype html>
    <html lang="en">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            @filamentStyles
        </head>
        <body>
            <livewire:editor-form />
            @filamentScripts
        </body>
    </html>
    BLADE));

$kernel = $app->make(Kernel::class);
$request = Request::capture();
$response = $kernel->handle($request);
$response->send();
$kernel->terminate($request, $response);
