import { defineConfig } from '@playwright/test';

const address = `127.0.0.1:${process.env.PLAYWRIGHT_PORT || '8123'}`;
const origin = `http://${address}`;
const php = process.env.PHP_BINARY || 'php';

export default defineConfig({
    testDir: 'tests/Browser',
    outputDir: 'build/playwright',
    use: {
        baseURL: origin,
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    },
    webServer: {
        command: `"${php}" -S ${address} -t vendor/orchestra/testbench-core/laravel/public tests/Browser/server.php`,
        url: origin,
        env: { APP_URL: origin },
    },
});
