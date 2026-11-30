<?php

declare(strict_types=1);

namespace CodePulse2020\FilamentFormsTinymce\Tests\Browser;

use CodePulse2020\FilamentFormsTinymce\TinyMceEditor;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Concerns\InteractsWithForms;
use Filament\Forms\Contracts\HasForms;
use Livewire\Attributes\On;
use Livewire\Component;

class EditorForm extends Component implements HasForms
{
    use InteractsWithForms;

    public array $data = [];

    public bool $showSecond = true;

    public function mount(): void
    {
        $this->form->fill(session('editor-document', [
            'title' => '',
            'first' => '<p>Original article</p>',
            'second' => '<p>Second article</p>',
            'preview' => '<p>Read-only article</p>',
        ]));
    }

    protected function getFormStatePath(): ?string
    {
        return 'data';
    }

    protected function getFormSchema(): array
    {
        $language = config('filament-forms-tinymce.use_cdn') ? null : 'zh_TW';

        return [
            TextInput::make('title')->required(),
            TinyMceEditor::make('first')->profile('simple')->plugins('lists link image media')->toolbar('bold | image media | mergetags')
                ->mediaProfile('post-images')
                ->language($language)
                ->mergetags([['value' => 'site.name', 'title' => 'Site name']])
                ->options(['protect' => ['/\\{\\{site\\.name\\}\\}/g']]),
            TinyMceEditor::make('second')->profile('simple')->fileBrowser(false)
                ->language($language)->live()->visible(fn (): bool => $this->showSecond),
            TinyMceEditor::make('preview')->profile('simple')->fileBrowser(false)->language($language)->readOnly(),
        ];
    }

    public function save(): void
    {
        session(['editor-document' => $this->form->getState()]);
        $this->redirect('/');
    }

    public function toggleSecond(): void
    {
        $this->showSecond = ! $this->showSecond;
    }

    #[On('open-media-browser')]
    public function selectTestImage(string $statePath, string $mediaType, ?string $profile = null, ?string $disk = null, ?string $directory = null, bool $storeAsUrl = true): void
    {
        if ($mediaType === 'image' && $profile === 'post-images' && $disk === null && $directory === null && $storeAsUrl) {
            $this->dispatch('media-selected', statePath: $statePath, url: url('/example.png'), alt: 'Example image');
        }
    }

    public function render(): string
    {
        return <<<'BLADE'
            <form wire:submit="save" novalidate>
                {{ $this->form }}
                <button type="submit">Save document</button>
                <button type="button" wire:click="toggleSecond">Toggle second editor</button>
            </form>
            BLADE;
    }
}
