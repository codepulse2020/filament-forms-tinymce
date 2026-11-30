<?php

declare(strict_types=1);

namespace CodePulse2020\FilamentFormsTinymce;

use Closure;
use Filament\Forms\Components\Concerns\CanBeReadOnly;
use Filament\Forms\Components\Field;

class TinyMceEditor extends Field
{
    use CanBeReadOnly;

    protected string $view = 'filament-forms-tinymce::forms.components.tinymce-editor';

    // TinyMCE options
    protected string|Closure|null $toolbar = null;

    protected string|array|Closure|null $plugins = null;

    protected string|bool|Closure|null $menubar = null;

    protected int|Closure|null $height = null;

    protected string|Closure|null $skin = null;

    protected string|Closure|null $contentCss = null;

    protected string|Closure|null $language = null;

    protected array|Closure $extraOptions = [];

    // Profile
    protected string|Closure|null $profile = null;

    // File browser options
    protected bool|Closure $fileBrowserEnabled = true;

    protected string|Closure|null $mediaProfile = null;

    protected string|Closure|null $mediaDisk = null;

    protected string|Closure|null $mediaDirectory = null;

    // Merge tags
    protected array|Closure $mergetags = [];

    protected string|Closure|null $mergetagPrefix = null;

    protected string|Closure|null $mergetagSuffix = null;

    // --- TinyMCE Option Setters ---

    public function toolbar(string|Closure|null $toolbar): static
    {
        $this->toolbar = $toolbar;

        return $this;
    }

    public function plugins(string|array|Closure|null $plugins): static
    {
        $this->plugins = $plugins;

        return $this;
    }

    public function menubar(string|bool|Closure|null $menubar): static
    {
        $this->menubar = $menubar;

        return $this;
    }

    public function height(int|Closure|null $height): static
    {
        $this->height = $height;

        return $this;
    }

    public function skin(string|Closure|null $skin): static
    {
        $this->skin = $skin;

        return $this;
    }

    public function contentCss(string|Closure|null $contentCss): static
    {
        $this->contentCss = $contentCss;

        return $this;
    }

    public function language(string|Closure|null $language): static
    {
        $this->language = $language;

        return $this;
    }

    public function options(array|Closure $options): static
    {
        $this->extraOptions = $options;

        return $this;
    }

    // --- Profile ---

    public function profile(string|Closure|null $profile): static
    {
        $this->profile = $profile;

        return $this;
    }

    public function getProfile(): ?string
    {
        return $this->evaluate($this->profile);
    }

    /**
     * Resolve the profile config array, or empty array if no profile is set.
     *
     * @return array<string, mixed>
     */
    protected function getProfileConfig(): array
    {
        $name = $this->getProfile() ?? 'default';

        return config("filament-forms-tinymce.profiles.{$name}", []);
    }

    // --- File Browser Setters ---

    public function fileBrowser(bool|Closure $enabled = true): static
    {
        $this->fileBrowserEnabled = $enabled;

        return $this;
    }

    /**
     * The filament-media-browser 2.x profile to open; null uses its default.
     * Unrelated to ->profile(), which selects the editor configuration.
     */
    public function mediaProfile(string|Closure|null $profile): static
    {
        $this->mediaProfile = $profile;

        return $this;
    }

    /**
     * @deprecated filament-media-browser 2.x defines disks in profiles, use mediaProfile()
     */
    public function mediaDisk(string|Closure|null $disk): static
    {
        $this->mediaDisk = $disk;

        return $this;
    }

    /**
     * @deprecated filament-media-browser 2.x defines directories in profiles, use mediaProfile()
     */
    public function mediaDirectory(string|Closure|null $directory): static
    {
        $this->mediaDirectory = $directory;

        return $this;
    }

    // --- Merge Tags Setters ---

    public function mergetags(array|Closure $tags): static
    {
        $this->mergetags = $tags;

        return $this;
    }

    public function mergetagPrefix(string|Closure $prefix): static
    {
        $this->mergetagPrefix = $prefix;

        return $this;
    }

    public function mergetagSuffix(string|Closure $suffix): static
    {
        $this->mergetagSuffix = $suffix;

        return $this;
    }

    // --- Getters ---

    public function getToolbar(): ?string
    {
        return $this->evaluate($this->toolbar)
            ?? $this->getProfileConfig()['toolbar']
            ?? null;
    }

    public function getPlugins(): string|array|null
    {
        return $this->evaluate($this->plugins)
            ?? $this->getProfileConfig()['plugins']
            ?? null;
    }

    public function getMenubar(): string|bool|null
    {
        return $this->evaluate($this->menubar)
            ?? $this->getProfileConfig()['menubar']
            ?? null;
    }

    public function getHeight(): ?int
    {
        return $this->evaluate($this->height)
            ?? $this->getProfileConfig()['height']
            ?? null;
    }

    public function getSkin(): ?string
    {
        return $this->evaluate($this->skin)
            ?? $this->getProfileConfig()['skin']
            ?? null;
    }

    public function getContentCss(): ?string
    {
        return $this->evaluate($this->contentCss)
            ?? $this->getProfileConfig()['content_css']
            ?? null;
    }

    public function getLanguage(): ?string
    {
        $language = $this->evaluate($this->language)
            ?? $this->getProfileConfig()['language']
            ?? null;

        if ($language === null) {
            return null;
        }

        // TinyMCE 8 uses RFC 5646 hyphenated locale codes (zh_TW → zh-TW)
        return str_replace('_', '-', $language);
    }

    public function getLanguageUrl(): ?string
    {
        $language = $this->getLanguage();

        if ($language === null || $language === 'en') {
            return null;
        }

        if (! $this->usesCdn()) {
            return $this->getLocalAssetBaseUrl()."/langs/{$language}.js";
        }

        return "https://cdn.jsdelivr.net/npm/tinymce-i18n/langs8/{$language}.js";
    }

    public function getExtraOptions(): array
    {
        return array_merge(
            $this->getProfileConfig()['custom_configs'] ?? [],
            $this->evaluate($this->extraOptions),
        );
    }

    public function getCdnUrl(): string
    {
        $template = config('filament-forms-tinymce.cdn_url', 'https://cdn.jsdelivr.net/npm/tinymce@{version}/tinymce.min.js');

        return str_replace('{version}', $this->getTinymceVersion(), $template);
    }

    public function usesCdn(): bool
    {
        return (bool) config('filament-forms-tinymce.use_cdn', true);
    }

    public function getScriptUrl(): string
    {
        return $this->usesCdn()
            ? $this->getCdnUrl()
            : $this->getLocalAssetBaseUrl().'/tinymce.min.js';
    }

    protected function getLocalAssetBaseUrl(): string
    {
        $template = config('filament-forms-tinymce.local_asset_path', '/vendor/tinymce/{version}');
        $path = rtrim(str_replace('{version}', $this->getTinymceVersion(), $template), '/');

        if (! preg_match('~\A(?:/[a-zA-Z0-9._-]+)+\z~', $path) || preg_match('~(?:^|/)\.{1,2}(?:/|$)~', $path)) {
            throw new \InvalidArgumentException('TinyMCE local_asset_path must be a same-origin absolute path.');
        }

        return $path;
    }

    public function getTinymceVersion(): string
    {
        return config('filament-forms-tinymce.version', '8.10.2');
    }

    public function isFileBrowserEnabled(): bool
    {
        return $this->evaluate($this->fileBrowserEnabled);
    }

    public function getMediaProfile(): ?string
    {
        return $this->evaluate($this->mediaProfile);
    }

    public function getMediaDisk(): ?string
    {
        return $this->evaluate($this->mediaDisk);
    }

    public function getMediaDirectory(): ?string
    {
        return $this->evaluate($this->mediaDirectory);
    }

    public function getMergetags(): array
    {
        $tags = $this->evaluate($this->mergetags);

        return ! empty($tags) ? $tags : ($this->getProfileConfig()['mergetags'] ?? []);
    }

    public function getMergetagPrefix(): string
    {
        return $this->evaluate($this->mergetagPrefix)
            ?? $this->getProfileConfig()['mergetag_prefix']
            ?? '{{';
    }

    public function getMergetagSuffix(): string
    {
        return $this->evaluate($this->mergetagSuffix)
            ?? $this->getProfileConfig()['mergetag_suffix']
            ?? '}}';
    }

    // --- Config Builder ---

    public function getTinymceConfig(): array
    {
        $config = $this->getExtraOptions();

        $mappings = [
            'toolbar' => $this->getToolbar(),
            'plugins' => $this->getPlugins(),
            'menubar' => $this->getMenubar(),
            'height' => $this->getHeight(),
            'skin' => $this->getSkin(),
            'content_css' => $this->getContentCss(),
            'language' => $this->getLanguage(),
            'language_url' => $this->getLanguageUrl(),
        ];

        foreach ($mappings as $key => $value) {
            if ($value !== null) {
                $config[$key] = $value;
            }
        }

        if (! $this->usesCdn()) {
            $config['base_url'] = $this->getLocalAssetBaseUrl();
            $config['suffix'] = '.min';
        }

        return $config;
    }
}
