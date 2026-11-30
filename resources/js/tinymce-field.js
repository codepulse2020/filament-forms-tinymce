let _loadPromise = null;

// Convert "/pattern/flags" strings (from JSON-serialized PHP config) into RegExp
// objects. TinyMCE's `protect` option only works with RegExp instances.
function normalizeProtect(patterns) {
    if (!Array.isArray(patterns)) return patterns;

    return patterns.map((pattern) => {
        if (typeof pattern !== 'string') return pattern;

        const match = pattern.match(/^\/([\s\S]+)\/([dgimsuvy]*)$/);
        if (!match) return pattern;

        try {
            return new RegExp(match[1], match[2]);
        } catch {
            return pattern;
        }
    });
}

export default function tinymceField({
    state,
    statePath,
    label,
    config,
    fileBrowserEnabled,
    cdnUrl: scriptUrl,
    useCdn = true,
    version,
    integrity,
    crossorigin,
    mediaProfile,
    mediaDisk,
    mediaDirectory,
    mergetags,
    mergetagPrefix,
    mergetagSuffix,
    readonly,
}) {
    let activeEditor;
    let removeSubmitGuard;

    return {
        state: state,
        draft: null,
        status: 'idle',
        readonly: readonly || config.readonly === true,
        _destroyed: false,
        _filePickerCallback: null,
        _livewireCleanup: null,

        get hasPendingDraft() {
            return !this.readonly && this.draft !== null && this.draft !== (this.state ?? '');
        },

        init() {
            const form = this.$root.closest('form');
            if (form) {
                const guard = (event) => {
                    if (!this.hasPendingDraft) return;

                    event.preventDefault();
                    event.stopImmediatePropagation();
                };
                form.addEventListener('submit', guard, true);
                removeSubmitGuard = () => form.removeEventListener('submit', guard, true);
            }

            this.$watch('state', (value) => {
                const content = value ?? '';
                if (activeEditor && activeEditor.getContent() !== content) {
                    activeEditor.setContent(content);
                }
            });

            return this.startEditor();
        },

        async startEditor() {
            if (this._destroyed || this.status === 'loading' || this.status === 'ready') return;

            this.status = 'loading';
            let pendingEditor;

            try {
                await this.loadTinymce();
                if (this._destroyed) return;

                const options = this.getEditorOptions((editor) => {
                    pendingEditor = editor;
                    if (!this._destroyed) this.setupEditor(editor);
                });
                const [editor] = await window.tinymce.init(options);

                if (this._destroyed) {
                    (editor ?? pendingEditor)?.remove();
                    return;
                }

                if (!editor) throw new Error('TinyMCE did not initialize the field');

                if (this.hasPendingDraft) {
                    editor.setContent(this.draft);
                    this.state = editor.getContent();
                }
                this.draft = null;
                activeEditor = editor;
                this.status = 'ready';
            } catch (error) {
                pendingEditor?.remove();
                this._livewireCleanup?.();
                this._livewireCleanup = null;
                this._filePickerCallback = null;
                if (this._destroyed) return;

                this.draft ??= this.state ?? '';
                this.status = 'error';
                console.error('TinyMCE field initialization failed', error);
            }
        },

        getEditorOptions(setup) {
            const dark = document.documentElement.classList.contains('dark');
            const options = {
                ...config,
                target: this.$refs.editor,
                license_key: 'gpl',
                promotion: false,
                skin: config.skin ?? (dark ? 'oxide-dark' : 'oxide'),
                content_css: config.content_css ?? (dark ? 'dark' : 'default'),
                iframe_aria_text: config.iframe_aria_text ?? label,
                protect: normalizeProtect(config.protect),
                readonly: this.readonly,
                setup,
            };

            if (fileBrowserEnabled && !this.readonly) {
                // Video and audio are embedded by URL only, so they get no file picker.
                options.file_picker_types = 'image';
                options.file_picker_callback = (callback, value, meta) => {
                    this._filePickerCallback = callback;

                    Livewire.dispatch('open-media-browser', {
                        statePath: statePath,
                        mediaType: meta.filetype,
                        profile: mediaProfile,
                        disk: mediaDisk,
                        directory: mediaDirectory,
                        storeAsUrl: true,
                    });
                };
            }

            return options;
        },

        setupEditor(editor) {
            if (mergetags?.length) {
                this._registerMergetags(editor, mergetags, mergetagPrefix, mergetagSuffix);
            }

            editor.on('init', () => {
                if (this._destroyed) return;
                editor.setContent(this.state ?? '');

                if (fileBrowserEnabled && !this.readonly) {
                    this._livewireCleanup = Livewire.on('media-selected', (params) => {
                        if (params?.statePath !== statePath || !this._filePickerCallback) return;

                        const callback = this._filePickerCallback;
                        this._filePickerCallback = null;
                        callback(params.url, {
                            alt: params.alt || '',
                            title: params.title || '',
                        });
                    });
                }
            });

            if (!this.readonly) {
                editor.on('change input undo redo blur', () => {
                    if (!this._destroyed && this.status === 'ready') {
                        this.state = editor.getContent();
                    }
                });
            }
        },

        _registerMergetags(editor, tags, prefix, suffix) {
            const buildMenuItems = (items) => {
                return items.map((item) => {
                    if (item.menu) {
                        return {
                            type: 'nestedmenuitem',
                            text: item.title,
                            getSubmenuItems: () => buildMenuItems(item.menu),
                        };
                    }

                    return {
                        type: 'menuitem',
                        text: item.title || item.value,
                        onAction: () => {
                            editor.insertContent(prefix + item.value + suffix);
                        },
                    };
                });
            };

            editor.ui.registry.addMenuButton('mergetags', {
                icon: 'addtag',
                tooltip: 'Merge Tags',
                fetch: (callback) => {
                    callback(buildMenuItems(tags));
                },
            });
        },

        async loadTinymce() {
            if (!window.tinymce) {
                _loadPromise ??= new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = scriptUrl;

                    if (integrity) script.integrity = integrity;
                    if (crossorigin) script.crossOrigin = crossorigin;

                    script.referrerPolicy = 'no-referrer';
                    script.onload = () => {
                        if (window.tinymce) {
                            resolve();
                        } else {
                            script.remove();
                            reject(new Error('The TinyMCE script did not provide an editor'));
                        }
                    };
                    script.onerror = () => {
                        script.remove();
                        reject(new Error('Failed to load TinyMCE'));
                    };
                    document.head.appendChild(script);
                }).finally(() => {
                    _loadPromise = null;
                });

                await _loadPromise;
            }

            const { majorVersion, minorVersion } = window.tinymce;
            if (/^\d+\.\d+\.\d+$/.test(version) && `${majorVersion}.${minorVersion}` !== version) {
                throw new Error('The loaded TinyMCE version does not match the configured version');
            }

            if (!useCdn) {
                const expected = new URL('.', new URL(scriptUrl, window.location.href)).href;
                const base = window.tinymce.baseURL;
                if (typeof base !== 'string' || new URL(base.replace(/\/?$/, '/'), window.location.href).href !== expected) {
                    throw new Error('The loaded TinyMCE does not use the configured local asset directory');
                }
            }
        },

        destroy() {
            this._destroyed = true;
            this._filePickerCallback = null;
            removeSubmitGuard?.();

            if (this._livewireCleanup) {
                this._livewireCleanup();
                this._livewireCleanup = null;
            }
            activeEditor?.remove();
            activeEditor = null;
        },
    };
}
