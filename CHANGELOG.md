# Changelog

All notable changes to `filament-forms-tinymce` will be documented in this file.

## 2.1.0 - 2026-11-30

### Added

- Laravel 13 support. It needs PHP 8.3.

## 2.0.0 - 2026-11-30

### Breaking

- The package moved from `haosheng0211/filament-forms-tinymce` to `codepulse2020/filament-forms-tinymce` and its namespace from `MrJin\FilamentFormsTinymce` to `CodePulse2020\FilamentFormsTinymce`. Config, view and event names are unchanged. See "Upgrading from 1.x" in the README.

### Changed

- Support Filament 3, 4 and 5 with browser coverage for the respective Livewire versions.
- Upgrade TinyMCE to 8.10.2 and update the bundled CDN integrity value.
- Make CDN usage optional and load the editor and language assets from a same-origin directory in self-hosted mode.
- Preserve HTML with an editable fallback and retry when the editor fails to initialize.
- Add `mediaProfile()` to choose a `filament-media-browser` 2.x profile. `mediaDisk()` and `mediaDirectory()` are deprecated and only apply to 1.x and custom receivers.
- Limit the file browser to images. Video and audio are embedded by external URL; existing embedded media is unchanged.
- Clean up editor instances and media listeners on remount or removal.

## 1.3.0 - 2026-07-22

- Support TinyMCE `protect` option from PHP config — `"/pattern/flags"` strings are converted to `RegExp` objects on the client (JSON cannot carry `RegExp` instances)

## 1.2.0 - 2026-03-22

- Add merge tags support for email templates — insert predefined variables (e.g. `{{user.name}}`) via toolbar dropdown
- Support nested menu groups for merge tags
- Merge tags configurable via profile (`mergetags`, `mergetag_prefix`, `mergetag_suffix`) or instance methods
- Priority: instance method > profile setting
- No TinyMCE Premium required — implemented as a custom toolbar button
- Hide file picker button from link dialog (`file_picker_types: 'image media'`)

## 1.1.0 - 2026-03-21

- Integrate with [filament-media-browser](https://github.com/haosheng0211/filament-media-browser) — always request full URL (`storeAsUrl: true`) from media browser to ensure valid HTML output
- Add `relative_urls: false` and `remove_script_host: true` to default profile for portable absolute paths (`/storage/media/photo.jpg`)
- Add commented `email` profile example for email templates that need full URLs with domain
- URL format is now controlled by TinyMCE built-in options (`relative_urls`, `remove_script_host`, `convert_urls`) instead of a custom `storeAsUrl` property

## 1.0.0 - 2026-03-16

- Initial release
- TinyMCE 8.3.2 integration for Filament v3 forms
- Profile system (default, simple, full) with custom profile support
- Dark mode auto-detection
- File browser integration via Livewire events
- SRI integrity check for CDN loading
- Fluent API for all TinyMCE options
