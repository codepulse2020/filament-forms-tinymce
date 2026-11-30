@php
    $statePath = $getStatePath();
    $stateBinding = $applyStateBindingModifiers('$entangle('.\Illuminate\Support\Js::from($statePath).')');
    $label = strip_tags((string) $getLabel());
    $readonly = $isDisabled() || $isReadOnly();
@endphp

<x-dynamic-component :component="$getFieldWrapperView()" :field="$field">
    <div
        x-load
        x-load-src="{{ \Filament\Support\Facades\FilamentAsset::getAlpineComponentSrc('tinymce-field', 'codepulse2020/filament-forms-tinymce') }}"
        x-data="tinymceField({
            state: $wire.{{ $stateBinding }},
            statePath: @js($statePath),
            label: @js($label),
            config: @js($getTinymceConfig()),
            fileBrowserEnabled: @js($isFileBrowserEnabled()),
            useCdn: @js($usesCdn()),
            cdnUrl: @js($getScriptUrl()),
            version: @js($getTinymceVersion()),
            integrity: @js($usesCdn() ? config('filament-forms-tinymce.integrity') : null),
            crossorigin: @js($usesCdn() ? config('filament-forms-tinymce.crossorigin', 'anonymous') : null),
            mediaProfile: @js($getMediaProfile()),
            mediaDisk: @js($getMediaDisk()),
            mediaDirectory: @js($getMediaDirectory()),
            mergetags: @js($getMergetags()),
            mergetagPrefix: @js($getMergetagPrefix()),
            mergetagSuffix: @js($getMergetagSuffix()),
            readonly: @js($readonly),
        })"
        wire:key="tinymce-{{ $getId() }}-{{ (int) $readonly }}"
        wire:ignore
    >
        <textarea id="{{ $getId() }}" aria-label="{{ $label }}" x-ref="editor" style="visibility: hidden"></textarea>

        <div x-cloak x-show="status === 'error'">
            <p role="alert">{{ __('The rich text editor could not load. The HTML content is available below.') }}</p>
            <textarea
                x-model="draft"
                aria-label="{{ $label }}"
                rows="8"
                @readonly($readonly)
                x-bind:readonly="readonly"
            ></textarea>
            <button type="button" x-on:click="startEditor()">{{ __('Retry editor') }}</button>
        </div>
        <p x-cloak x-show="hasPendingDraft" role="status">
            {{ __('Your draft is kept in this page. Retry the editor before saving.') }}
        </p>
    </div>
</x-dynamic-component>
