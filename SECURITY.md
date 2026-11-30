# Security policy

Report security issues privately using [GitHub private vulnerability reporting](https://github.com/codepulse2020/filament-forms-tinymce/security/advisories/new). Include the package version, TinyMCE version, Filament and Livewire versions, and any relevant editor profile. Share sensitive details privately.

The package loads a fixed TinyMCE version with subresource integrity in its default CDN mode. In self-hosted mode, verify the distribution before deploying it and keep its version aligned with the package configuration. Maintainers should review TinyMCE advisories before releases and regularly between releases. Published host configuration can override these defaults, so upgrade instructions must identify configuration and asset changes.

Host applications are responsible for authorizing access to content and for their server-side HTML policy. Media browser integrations enforce access to storage and operations in the receiver.
