import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve, sep } from 'node:path';

const distribution = fileURLToPath(new URL('../../node_modules/tinymce', import.meta.url));
const languagePacks = fileURLToPath(new URL('../../node_modules/tinymce-i18n/langs8', import.meta.url));
const { version } = createRequire(import.meta.url)('tinymce/package.json');
const assets = `https://cdn.jsdelivr.net/npm/tinymce@${version}/`;

async function serveTinyMce(route) {
    const url = route.request().url();
    if (!url.startsWith(assets)) return route.abort();

    const asset = resolve(distribution, url.slice(assets.length).split('?')[0]);
    if (!asset.startsWith(distribution + sep)) return route.abort();

    return route.fulfill({
        path: asset,
        headers: { 'access-control-allow-origin': '*' },
    });
}

function editor(page, field) {
    return page.frameLocator(`[id$=".${field}_ifr"]`).locator('body');
}

test.beforeEach(async ({ page }) => {
    await page.route('https://cdn.jsdelivr.net/npm/tinymce@**', serveTinyMce);
});

test('preserves independent editor states across validation and reopens saved HTML', async ({ page }) => {
    await page.goto('/');
    await expect(editor(page, 'first')).toHaveText('Original article');
    await expect(editor(page, 'second')).toHaveText('Second article');
    await expect(editor(page, 'preview')).toHaveText('Read-only article');
    await expect.poll(() => page.evaluate(() => window.tinymce.get().find(editor => editor.id.endsWith('.preview'))?.mode.get())).toBe('readonly');

    await editor(page, 'first').fill('Updated first');
    await editor(page, 'second').fill('Updated second');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('The title field is required.')).toBeVisible();
    await expect(editor(page, 'first')).toHaveText('Updated first');
    await expect(editor(page, 'second')).toHaveText('Updated second');

    await page.getByRole('textbox', { name: 'Title' }).fill('Document');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(page.getByText('The title field is required.')).toHaveCount(0);
    await page.reload();

    await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Document');
    await expect(editor(page, 'first')).toHaveText('Updated first');
    await expect(editor(page, 'second')).toHaveText('Updated second');
});

test('cleans up and remounts a conditional editor', async ({ page }) => {
    await page.goto('/');
    await expect(editor(page, 'second')).toHaveText('Second article');
    const toggle = page.getByRole('button', { name: 'Toggle second editor' });
    await toggle.click();
    await expect(page.locator('[id$=".second_ifr"]')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.tinymce.get().some(editor => editor.id.endsWith('.second')))).toBe(false);

    await toggle.click();
    await expect(editor(page, 'second')).toHaveText('Second article');
    await expect(page.locator('[id$=".second_ifr"]')).toHaveCount(1);
});

test('keeps content available after a load error and retries using the edited fallback', async ({ page }) => {
    await page.route(`${assets}tinymce.min.js`, (route) => route.abort(), { times: 1 });
    await page.goto('/');
    const fallback = page.getByRole('textbox', { name: 'First' });
    await expect(fallback).toHaveValue('<p>Original article</p>');
    await expect(page.getByRole('textbox', { name: 'Preview' })).toHaveAttribute('readonly', /./);
    await fallback.fill('<p>Recovered article</p>');
    await expect(page.getByRole('status')).toContainText('Retry the editor before saving.');

    await page.getByRole('textbox', { name: 'Title' }).fill('Recovered document');
    await page.getByRole('button', { name: 'Save document' }).click();
    await expect(fallback).toHaveValue('<p>Recovered article</p>');
    await expect(page.getByRole('status')).toBeVisible();

    const original = await page.context().newPage();
    await original.route('https://cdn.jsdelivr.net/npm/tinymce@**', serveTinyMce);
    await original.goto('/');
    await expect(editor(original, 'first')).toHaveText('Original article');
    await original.close();

    await page.getByRole('button', { name: 'Retry editor' }).first().click();
    await expect(editor(page, 'first')).toHaveText('Recovered article');
    await Promise.all([
        page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
        page.getByRole('button', { name: 'Save document' }).click(),
    ]);
    await page.reload();
    await expect(editor(page, 'first')).toHaveText('Recovered article');
});

test('inserts a selected image through the Livewire picker event', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Insert/edit image' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Browse files' }).click();
    await expect(dialog.getByRole('combobox', { name: 'Source' })).toHaveValue(/\/example\.png$/);
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(editor(page, 'first').getByRole('img', { name: 'Example image' })).toHaveAttribute('src', /\/example\.png$/);
    await expect(editor(page, 'second')).toHaveText('Second article');
});

test('embeds video by external URL without a file picker', async ({ page }) => {
    await page.route('https://video.example/**', (route) => route.abort());
    await page.goto('/');
    await page.getByRole('button', { name: 'Insert/edit media' }).click();
    const dialog = page.getByRole('dialog');
    const source = dialog.getByRole('combobox', { name: 'Source' });
    await expect(source).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Browse files' })).toHaveCount(0);
    await source.fill('https://video.example/clip.mp4');
    await source.press('Tab');
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect.poll(() => page.evaluate(() => (
        window.tinymce.get().find((editor) => editor.id.endsWith('.first')).getContent()
    ))).toContain('https://video.example/clip.mp4');
});

test('keeps an incompatible preloaded editor from initializing fields', async ({ page }) => {
    await page.addInitScript(() => {
        window.tinymce = { majorVersion: '8', minorVersion: '3.2' };
    });
    await page.goto('/');

    await expect(page.getByRole('textbox', { name: 'First' })).toHaveValue('<p>Original article</p>');
    await expect(page.locator('iframe[id$=".first_ifr"]')).toHaveCount(0);
});

test('preserves an inserted email merge tag after saving and reopening', async ({ page }) => {
    const serialized = (field) => page.evaluate((name) => (
        window.tinymce?.get().find((editor) => editor.initialized && editor.id.endsWith(`.${name}`))?.getContent() ?? ''
    ), field);

    await page.goto('/');
    await expect(editor(page, 'first')).toHaveText('Original article');

    await page.getByRole('button', { name: 'Merge Tags' }).click();
    await page.getByRole('menuitem', { name: 'Site name' }).click();
    // TinyMCE stores protected markers as comments in its live DOM.
    await expect.poll(() => serialized('first')).toContain('{{site.name}}');
    await expect(editor(page, 'second')).toHaveText('Second article');
    expect(await serialized('second')).not.toContain('{{site.name}}');

    await page.getByRole('textbox', { name: 'Title' }).fill('Email template');
    await Promise.all([
        page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
        page.getByRole('button', { name: 'Save document' }).click(),
    ]);
    await expect.poll(() => serialized('first')).toContain('{{site.name}}');
});

async function serveLocalTinyMce(page, baseURL, { missingScript = false } = {}) {
    const origin = new URL(baseURL).origin;
    const external = [];
    const local = [];
    const prefix = `/vendor/tinymce/${version}/`;
    await page.context().addCookies([{ name: 'tinymce-source', value: 'local', url: baseURL }]);
    await page.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) {
            external.push(url.href);
            return route.abort();
        }
        if (!url.pathname.startsWith(prefix)) return route.continue();

        const path = url.pathname.slice(prefix.length);
        local.push(path);
        if (missingScript && path === 'tinymce.min.js') return route.fulfill({ status: 404 });

        const isLanguage = path.startsWith('langs/');
        const root = isLanguage ? languagePacks : distribution;
        const asset = resolve(root, isLanguage ? path.slice('langs/'.length) : path);
        if (!asset.startsWith(root + sep)) return route.abort();

        return route.fulfill({ path: asset });
    });
    return { external, local };
}

test('self-hosts the editor and translated assets without an external request', async ({ page, baseURL }) => {
    const { external, local } = await serveLocalTinyMce(page, baseURL);
    await page.goto('/');

    await expect(editor(page, 'first')).toHaveText('Original article');
    await expect(page.getByRole('button', { name: '粗體', exact: true }).first()).toBeVisible();
    await expect(editor(page, 'second')).toHaveText('Second article');

    await editor(page, 'first').fill('Saved from the self-hosted editor');
    await page.getByRole('textbox', { name: 'Title' }).fill('Local editor');
    await Promise.all([
        page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
        page.getByRole('button', { name: 'Save document' }).click(),
    ]);
    await expect(editor(page, 'first')).toHaveText('Saved from the self-hosted editor');

    expect(local).toEqual(expect.arrayContaining([
        'tinymce.min.js',
        'langs/zh-TW.js',
        'plugins/image/plugin.min.js',
        'themes/silver/theme.min.js',
        'icons/default/icons.min.js',
        'skins/ui/oxide/skin.min.css',
    ]));
    expect(external).toEqual([]);
});

test('does not fall back to a CDN when the local script is missing', async ({ page, baseURL }) => {
    const { external, local } = await serveLocalTinyMce(page, baseURL, { missingScript: true });
    await page.goto('/');
    await expect(page.getByRole('textbox', { name: 'First' })).toHaveValue('<p>Original article</p>');

    await page.getByRole('button', { name: 'Retry editor' }).first().click();
    await expect(page.getByRole('textbox', { name: 'First' })).toBeVisible();
    await expect.poll(() => local.filter((path) => path === 'tinymce.min.js').length).toBeGreaterThan(1);
    expect(external).toEqual([]);
});

test('does not reuse a CDN global in self-hosted mode, even at the same version', async ({ page, baseURL }) => {
    const [majorVersion, ...minor] = version.split('.');
    await page.addInitScript(({ majorVersion, minorVersion, baseURL }) => {
        window.tinymce = { majorVersion, minorVersion, baseURL };
    }, { majorVersion, minorVersion: minor.join('.'), baseURL: assets });

    const { external, local } = await serveLocalTinyMce(page, baseURL);
    await page.goto('/');

    await expect(page.getByRole('textbox', { name: 'First' })).toHaveValue('<p>Original article</p>');
    expect(local).toEqual([]);
    expect(external).toEqual([]);
});
