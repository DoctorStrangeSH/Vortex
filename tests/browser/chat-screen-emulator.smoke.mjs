import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const visualOutput = process.env.VORTEX_VISUAL_OUTPUT;

async function capture(page, name) {
    if (!visualOutput) return;
    mkdirSync(visualOutput, { recursive: true });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.screenshot({ path: join(visualOutput, name), animations: 'disabled' });
}

const port = 4192;
const origin = `http://127.0.0.1:${port}`;
const built = process.argv.includes('--built');
const appPath = built ? '/Vortex/' : '/tests/browser/chat-screen-emulator.html';
const demoEnv = {
    ...process.env,
    GITHUB_PAGES: 'true',
    VITE_APP_ENV: 'staging',
    VITE_USE_FIREBASE_EMULATORS: 'true',
    VITE_FIREBASE_API_KEY: 'demo-api-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'demo-vortex.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'demo-vortex',
    VITE_FIREBASE_STORAGE_BUCKET: 'demo-vortex.appspot.com',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '1234567890',
    VITE_FIREBASE_APP_ID: '1:1234567890:web:demo-vortex'
};
const vite = 'node_modules/vite/bin/vite.js';
const builtDir = built ? mkdtempSync(join(tmpdir(), 'vortex-offline-preview-')) : null;
if (builtDir) {
    process.on('exit', () => rmSync(builtDir, { recursive: true, force: true }));
    execFileSync(process.execPath, [vite, 'build', '--outDir', builtDir], { env: demoEnv, stdio: 'inherit' });
}
let browser;
let serverOutput = '';
const startServer = () => {
    const child = spawn(process.execPath, [vite, ...(built ? ['preview', '--outDir', builtDir] : []), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
        stdio: 'pipe', env: { ...demoEnv, GITHUB_PAGES: built ? 'true' : 'false' }
    });
    child.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
    child.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
    return child;
};
let server = startServer();
async function waitForServer() {
    for (let attempt = 0; attempt < 60; attempt++) {
        if (server.exitCode !== null) throw new Error('Vite exited before ChatScreen E2E');
        try {
            const response = await fetch(`${origin}${appPath}`);
            if (response.ok) return;
        } catch { /* Wait for preview startup. */ }
        await delay(250);
    }
    throw new Error(`Vite fixture did not become ready: ${serverOutput || '(no output)'}`);
}

const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const usernameSuffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const alice = { name: 'Vortex Alice', username: `a${usernameSuffix}`, email: `alice-${unique}@example.test` };
const bob = { name: 'Vortex Bob', username: `b${usernameSuffix}`, email: `bob-${unique}@example.test` };
const password = 'Vortex-test-password-123!';
const firstMessage = `Привет! Проверим новую сборку Vortex? ${unique}`;
const secondMessage = `Да, начну со списка чатов и отправки без сети. ${unique}`;
const offlineMessage = `Сообщение без сети ${unique}`;
const reopenMessage = `Сообщение из закрытой вкладки ${unique}`;

async function waitForApp(page) {
    await page.locator('.vortex-auth-screen, .vortex-sidebar').first().waitFor({ timeout: 15000 });
}
async function register(page, user) {
    await page.getByRole('tab', { name: 'Регистрация' }).click();
    await page.getByLabel('Имя').fill(user.name);
    await page.getByLabel('Логин').fill(user.username);
    await page.getByLabel('Электронная почта').fill(user.email);
    await page.locator('#vortex-auth-password').fill(password);
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await page.waitForFunction(() => (
        document.querySelector('.vortex-sidebar')
        || document.querySelector('[role="alert"]')
    ), { timeout: 20000 }).catch(() => {});
    if (!await page.locator('.vortex-sidebar').isVisible().catch(() => false)) {
        const state = await page.evaluate(() => ({
            url: location.href,
            authVisible: Boolean(document.querySelector('.vortex-auth-screen')),
            alert: document.querySelector('[role="alert"]')?.textContent?.trim() || null,
            status: document.querySelector('[role="status"]')?.textContent?.trim() || null,
            body: document.body.innerText.slice(0, 1600),
            localUser: localStorage.getItem('vortex-user'),
            diagnostics: window.__vortexTestDiagnostics || null
        }));
        throw new Error(`Registration did not reach ChatScreen: ${JSON.stringify(state)}`);
    }
}
async function login(page, user) {
    await page.getByLabel('Электронная почта').fill(user.email);
    await page.locator('#vortex-auth-password').fill(password);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await page.locator('.vortex-sidebar').waitFor({ timeout: 20000 });
}
async function openChatFromSearch(page, user) {
    const search = page.getByRole('textbox', { name: 'Поиск чатов и людей' });
    await search.fill(`@${user.username}`);
    const result = page.getByRole('button', { name: new RegExp(`@${user.username}`) });
    await result.waitFor({ timeout: 10000 });
    await result.click();
    await page.locator('.vortex-chat-header').waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('textbox', { name: 'Текст сообщения' }).waitFor({ state: 'visible' });
}
async function waitForMessage(page, text) {
    // The same content is also rendered in the Sidebar preview; assert the
    // actual message body to avoid matching both the preview and the bubble.
    await page.locator('.vortex-message-text').filter({ hasText: text }).first().waitFor({ timeout: 15000 });
}
async function sendMessage(page, text) {
    await page.getByRole('textbox', { name: 'Текст сообщения' }).fill(text);
    await page.getByRole('button', { name: 'Отправить сообщение' }).click();
    await waitForMessage(page, text);
}
function messageBubble(page, text) {
    return page.getByText(text, { exact: true }).and(page.locator('.vortex-message-text'));
}
function queueStatus(page) {
    return page.getByRole('status', { name: 'Сообщения в очереди' });
}
async function submitOfflineMessage(page, text) {
    await page.getByText(/Нет соединения\. Текстовые сообщения/).waitFor({ state: 'visible' });
    await page.getByRole('textbox', { name: 'Текст сообщения' }).fill(text);
    await page.getByRole('button', { name: 'Отправить сообщение' }).click();
    await queueStatus(page).getByText(text, { exact: true }).waitFor({ state: 'visible' });
    await queueStatus(page).getByRole('note').getByText(/в том же браузере и аккаунте/).waitFor({ state: 'visible' });
}
async function assertActiveMenuItem(page, expected) {
    const active = await page.evaluate(() => document.activeElement?.textContent?.trim());
    assert.equal(active, expected, `Expected focused menu item "${expected}", got "${active}"`);
}
async function assertResponsiveShell(page, width, height = 900) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const geometry = await page.evaluate(() => {
        const header = document.querySelector('.vortex-chat-header')?.getBoundingClientRect();
        const composer = document.querySelector('.vortex-composer')?.getBoundingClientRect();
        const input = document.querySelector('.vortex-composer-input')?.getBoundingClientRect();
        return {
            viewport: window.innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            header: header && { left: header.left, right: header.right, width: header.width },
            composer: composer && { left: composer.left, right: composer.right, width: composer.width },
            input: input && { left: input.left, right: input.right, width: input.width }
        };
    });
    assert.ok(geometry.header, `ChatHeader missing at ${width}px`);
    assert.ok(geometry.composer, `Composer missing at ${width}px`);
    assert.ok(geometry.input && geometry.input.width >= 48, `Composer input is too narrow at ${width}px: ${JSON.stringify(geometry)}`);
    assert.ok(geometry.header.left >= 0 && geometry.header.right <= width + 1, `Header overflow at ${width}px: ${JSON.stringify(geometry)}`);
    assert.ok(geometry.composer.left >= 0 && geometry.composer.right <= width + 1, `Composer overflow at ${width}px: ${JSON.stringify(geometry)}`);
    assert.ok(geometry.documentWidth <= width + 1, `Document horizontal overflow at ${width}px: ${JSON.stringify(geometry)}`);
    return geometry;
}

try {
    await waitForServer();

    const browserPath = process.env.VORTEX_CHROMIUM_PATH;
    const browserBinary = browserPath
        ? { executablePath: browserPath }
        : existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : { channel: 'chrome' };
    browser = await chromium.launch({ ...browserBinary, headless: true, args: ['--no-sandbox'] });
    const contextA = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const contextB = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    let pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    const pageErrors = [];
    let senderNetworkPaused = false;
    let concurrentOutboxDrain = false;
    pageB.on('pageerror', error => pageErrors.push(`B pageerror: ${error.message}`));
    // External HTTPS requests are deliberately aborted below so the E2E stays
    // isolated from third-party services. Chromium reports those intentional
    // aborts as generic ERR_FAILED console errors; keep real page errors fatal.
    const watchSender = page => {
        page.on('pageerror', error => pageErrors.push(`A pageerror: ${error.message}`));
        page.on('console', message => {
            if (message.type() !== 'error' || message.text().includes('net::ERR_FAILED')) return;
            // Deliberate disconnection interrupts the sender's active Firestore stream.
            if (senderNetworkPaused && message.text().includes('net::ERR_INTERNET_DISCONNECTED')) return;
            const resource = message.location().url;
            // Chromium can log a deliberately disconnected stream just after the
            // online event. The expected emulator transport error is not an
            // application error; delivery and queue convergence are asserted.
            if (resource.startsWith('http://127.0.0.1:8080/google.firestore.v1.Firestore/')
                && message.text() === 'Failed to load resource: net::ERR_INTERNET_DISCONNECTED') return;
            // Under competing retries Firestore may reject a redundant Commit.
            // Only tolerate the transport-level conflict during the two-tab
            // drain; the test still requires both exact records after reload.
            if (concurrentOutboxDrain
                && resource.startsWith('http://127.0.0.1:8080/')
                && resource.split('?')[0].endsWith(':commit')
                && message.text().includes('status of 409 (Conflict)')) return;
            pageErrors.push(`A console: ${message.text()} (${resource.split('?')[0]})`);
        });
    };
    watchSender(pageA);
    pageB.on('console', message => {
        if (message.type() !== 'error' || message.text().includes('net::ERR_FAILED')) return;
        pageErrors.push(`B console: ${message.text()}`);
    });
    await contextA.route(/^https:\/\//, route => route.abort());
    await pageB.route(/^https:\/\//, route => route.abort());

    await pageA.goto(`${origin}${appPath}`, { waitUntil: 'domcontentloaded' });
    await pageB.goto(`${origin}${appPath}`, { waitUntil: 'domcontentloaded' });
    await Promise.all([waitForApp(pageA), waitForApp(pageB)]);
    await capture(pageA, '01-vortex-login.png');

    // Two separate browser contexts create independent Firebase Auth sessions.
    await register(pageA, alice);
    await register(pageB, bob);
    assert.notEqual(await pageA.evaluate(() => localStorage.getItem('vortex-user')), null);
    assert.notEqual(await pageB.evaluate(() => localStorage.getItem('vortex-user')), null);

    // Alice discovers Bob through the real public username search and creates a DM.
    await openChatFromSearch(pageA, bob);
    await sendMessage(pageA, firstMessage);

    // Bob receives the chat via the real Firestore subscription and opens it.
    const bobChat = pageB.getByRole('button', { name: new RegExp(`Открыть чат ${alice.name}`) });
    await bobChat.waitFor({ timeout: 15000 });
    await bobChat.click();
    await waitForMessage(pageB, firstMessage);
    await sendMessage(pageB, secondMessage);
    await waitForMessage(pageA, secondMessage);

    // Only an existing local conversation can open from the search box with Enter.
    // Searching the latest message must not create an account lookup result or send anything.
    const localSearch = pageA.getByRole('textbox', { name: 'Поиск чатов и людей' });
    await localSearch.fill('отправки без сети');
    const existingBob = pageA.getByRole('button', { name: 'Открыть чат Vortex Bob' });
    await existingBob.waitFor({ state: 'visible' });
    await localSearch.press('ArrowDown');
    assert.equal(await existingBob.evaluate(el => document.activeElement === el), true);
    await localSearch.fill('отправки без сети');
    await localSearch.press('Enter');
    assert.equal(await localSearch.inputValue(), '');
    await pageA.waitForFunction(() => document.activeElement?.classList.contains('vortex-composer-input'));
    const composer = pageA.getByRole('textbox', { name: 'Текст сообщения' });
    assert.equal(await composer.inputValue(), '');
    const keyboardReply = `Ответ с клавиатуры ${unique}`;
    const initialComposerHeight = await composer.evaluate(el => el.clientHeight);
    await pageA.keyboard.insertText(keyboardReply);
    await pageA.keyboard.press('Shift+Enter');
    await pageA.keyboard.insertText('Вторая строка');
    assert.equal(await composer.inputValue(), keyboardReply + '\nВторая строка');
    if (await composer.evaluate(() => CSS.supports('field-sizing', 'content'))) {
        assert.ok(await composer.evaluate(el => el.clientHeight) > initialComposerHeight, 'composer grows with multiline input');
    }
    await pageA.keyboard.press('Enter');
    await waitForMessage(pageB, keyboardReply);
    const receivedMultiline = pageB.locator('.vortex-message-text').filter({ hasText: keyboardReply });
    assert.equal(await receivedMultiline.textContent(), keyboardReply + '\nВторая строка');
    await localSearch.fill('несуществующий диалог');
    await localSearch.press('Escape');
    assert.equal(await localSearch.inputValue(), '');
    assert.equal(await localSearch.evaluate(el => document.activeElement === el), true);

    await pageA.getByText('Переписки', { exact: true }).waitFor({ state: 'visible' });
    await queueStatus(pageA).waitFor({ state: 'hidden' });
    assert.equal(await pageA.getByText('В очереди отправки', { exact: true }).count(), 0,
        'the composer must not show a stale queue notice after delivery');
    await capture(pageA, '02-vortex-desktop-dark.png');
    if (visualOutput) {
        try {
            await pageA.evaluate(() => document.documentElement.dataset.theme = 'light');
            await capture(pageA, '03-vortex-desktop-light.png');
        } finally {
            await pageA.evaluate(() => document.documentElement.dataset.theme = 'dark');
        }
    }

    // RC-P07 companion: exercise the production queue and real Firebase SDK
    // against Auth/Firestore emulators rather than a stubbed message sink.
    const recipientBubble = messageBubble(pageB, offlineMessage);
    senderNetworkPaused = true;
    try {
        await contextA.setOffline(true);
        await submitOfflineMessage(pageA, offlineMessage);
        assert.equal(await recipientBubble.count(), 0, 'recipient must not see an unsent offline message');
    } finally {
        await contextA.setOffline(false);
        senderNetworkPaused = false;
    }
    await recipientBubble.waitFor({ state: 'visible', timeout: 30000 });
    await queueStatus(pageA).waitFor({ state: 'hidden', timeout: 30000 });
    assert.equal(await recipientBubble.count(), 1, 'reconnect must deliver exactly one message');
    await pageB.reload({ waitUntil: 'domcontentloaded' });
    await bobChat.waitFor({ timeout: 20000 });
    await bobChat.click();
    await recipientBubble.waitFor({ state: 'visible', timeout: 15000 });
    assert.equal(await recipientBubble.count(), 1, 'exactly one delivery must persist after a recipient reload');

    // RC-P08 companion: the old page never reconnects. A fresh page in the
    // same browser profile and account must drain the stored queue on startup.
    const recoveredBubble = messageBubble(pageB, reopenMessage);
    senderNetworkPaused = true;
    try {
        await contextA.setOffline(true);
        await submitOfflineMessage(pageA, reopenMessage);
        assert.equal(await recoveredBubble.count(), 0, 'recipient must not see the queued message before tab close');
        await pageA.close();
        assert.equal(contextA.pages().length, 0, 'no sender page should remain to flush the queue');
    } finally {
        await contextA.setOffline(false);
        senderNetworkPaused = false;
    }
    assert.equal(await recoveredBubble.count(), 0, 'message cannot arrive before the sender opens another tab');
    pageA = await contextA.newPage();
    watchSender(pageA);
    await pageA.goto(`${origin}${appPath}`, { waitUntil: 'domcontentloaded' });
    await pageA.getByRole('button', { name: new RegExp(`Открыть чат ${bob.name}`) }).click({ timeout: 20000 });
    await recoveredBubble.waitFor({ state: 'visible', timeout: 30000 });
    await queueStatus(pageA).waitFor({ state: 'hidden', timeout: 30000 });
    assert.equal(await recoveredBubble.count(), 1, 'reopened sender tab must deliver exactly one queued message');
    await waitForMessage(pageA, reopenMessage);

    if (built) {
        // Keep the sender tab open and actually navigate while disconnected.
        await pageA.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
        const fallbackMessage = `Из очереди после офлайн-экрана ${unique}`;
        const fallbackDelivery = messageBubble(pageB, fallbackMessage);
        senderNetworkPaused = true;
        try {
            await contextA.setOffline(true);
            await submitOfflineMessage(pageA, fallbackMessage);
            // Playwright's offline override reaches the page but a service worker
            // may still use the network. Stop the static server to model a real
            // navigation failure without touching the background emulator.
            const stopped = once(server, 'exit');
            server.kill('SIGTERM');
            await stopped;
            await pageA.reload({ waitUntil: 'domcontentloaded' });
            await pageA.getByRole('heading', { name: 'Пока нет связи' }).waitFor({ state: 'visible' });
            assert.equal(await fallbackDelivery.count(), 0, 'recipient cannot see the queued message while sender is offline');
            await Promise.all([
                pageA.waitForEvent('domcontentloaded'),
                pageA.getByRole('button', { name: 'Попробовать снова' }).click()
            ]);
            await pageA.getByRole('heading', { name: 'Пока нет связи' }).waitFor({ state: 'visible' });
            assert.deepEqual(await pageA.evaluate(() => caches.keys()), [], 'offline screen does not use Cache Storage');
        } finally {
            if (server.signalCode || server.exitCode !== null) server = startServer();
            await waitForServer();
            await contextA.setOffline(false);
        }
        await pageA.locator('.vortex-sidebar').waitFor({ state: 'visible', timeout: 20000 });
        senderNetworkPaused = false;
        await fallbackDelivery.waitFor({ state: 'visible', timeout: 30000 });
        await pageB.reload({ waitUntil: 'domcontentloaded' });
        await bobChat.click({ timeout: 20000 });
        await fallbackDelivery.waitFor({ state: 'visible', timeout: 20000 });
        assert.equal(await fallbackDelivery.count(), 1, 'reconnection delivers once, including after recipient reload');
        console.log('Built offline navigation passed: retry offline, automatic recovery and one persisted delivery.');
        assert.deepEqual(pageErrors, [], 'built offline navigation must have no uncaught browser errors');
        await contextA.close();
        await contextB.close();
    } else {
    // RC-P09 companion: the real Firebase SDK and queue must handle two
    // sender tabs sharing one account and browser storage, not a fake delivery sink.
    const tabMessages = [`Из первой вкладки ${unique}`, `Из второй вкладки ${unique}`];
    const senderTab2 = await contextA.newPage();
    watchSender(senderTab2);
    try {
        await senderTab2.goto(`${origin}${appPath}`, { waitUntil: 'domcontentloaded' });
        await senderTab2.getByRole('button', { name: `Открыть чат ${bob.name}` }).click({ timeout: 20000 });
        await waitForMessage(senderTab2, reopenMessage);
        senderNetworkPaused = true;
        concurrentOutboxDrain = true;
        try {
            await contextA.setOffline(true);
            await Promise.all([
                submitOfflineMessage(pageA, tabMessages[0]),
                submitOfflineMessage(senderTab2, tabMessages[1])
            ]);
            for (const text of tabMessages) {
                assert.equal(await messageBubble(pageB, text).count(), 0, 'recipient must see neither message until reconnect');
            }
        } finally {
            await contextA.setOffline(false);
        }

        for (const text of tabMessages) {
            await messageBubble(pageB, text).waitFor({ state: 'visible', timeout: 30000 });
        }
        await Promise.all([pageA, senderTab2].map(page => queueStatus(page).waitFor({ state: 'hidden', timeout: 30000 })));
        await pageB.reload({ waitUntil: 'domcontentloaded' });
        await bobChat.click({ timeout: 20000 });
        for (const text of tabMessages) {
            const received = messageBubble(pageB, text);
            await received.waitFor({ state: 'visible', timeout: 15000 });
            assert.equal(await received.count(), 1, 'each tab must produce exactly one persisted message');
        }
    } finally {
        senderNetworkPaused = false;
        concurrentOutboxDrain = false;
        await senderTab2.close();
    }

    // On desktop, selecting a chat keeps the split view visible. When the viewport
    // first crosses into mobile, ChatScreen intentionally returns to the sidebar;
    // reopen the conversation through its real mobile navigation before measuring.
    await pageA.setViewportSize({ width: 320, height: 812 });
    await pageA.getByRole('button', { name: new RegExp(`Открыть чат ${bob.name}`) }).click();
    await pageA.locator('.vortex-chat-header').waitFor({ state: 'visible' });

    await capture(pageA, '04-vortex-mobile-320.png');

    // Verify a long Unicode message remains readable and does not force horizontal overflow.
    const longMessage = `Длинное сообщение для проверки переноса текста на узком экране. ${'Vortex_тест_сообщения_без_горизонтального_скролла '.repeat(24)}`;
    await assertResponsiveShell(pageA, 320, 812);
    await sendMessage(pageA, longMessage);
    await waitForMessage(pageB, longMessage);
    const longBubble = await pageA.locator('.vortex-message-text').filter({ hasText: longMessage }).first().evaluate(element => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
    });
    assert.ok(longBubble.left >= 0 && longBubble.right <= 321, `Long message exceeds 320px viewport: ${JSON.stringify(longBubble)}`);
    assert.ok(longBubble.scrollWidth <= longBubble.clientWidth + 1, `Long message text overflows its bubble: ${JSON.stringify(longBubble)}`);

    // Mobile header menu supports keyboard navigation and restores focus on Escape.
    await pageA.getByRole('button', { name: 'Дополнительные действия' }).click();
    const headerMenu = pageA.getByRole('menu', { name: 'Дополнительные действия с чатом' });
    await headerMenu.waitFor({ state: 'visible' });
    // Wait for ChatHeader's post-render effect to move focus into the menu
    // before sending the navigation key; visibility can precede focus by a frame.
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
    await pageA.keyboard.press('ArrowDown');
    await assertActiveMenuItem(pageA, 'Статус');
    await pageA.keyboard.press('Escape');
    await headerMenu.waitFor({ state: 'hidden' });
    assert.equal(await pageA.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Дополнительные действия');

    // Verify the chat information dialog is keyboard-operable: initial focus,
    // forward/reverse focus wrapping, Escape dismissal and focus restoration.
    const infoTrigger = pageA.getByRole('button', { name: 'Информация о чате' });
    await infoTrigger.click();
    const infoDialog = pageA.locator('.vortex-info-dialog');
    await infoDialog.waitFor({ state: 'visible' });
    const infoClose = pageA.getByRole('button', { name: 'Закрыть информацию о чате' });
    const infoExport = pageA.getByRole('button', { name: 'Экспорт переписки' });
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Закрыть информацию о чате');
    await infoExport.focus();
    await pageA.keyboard.press('Tab');
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Закрыть информацию о чате');
    await pageA.keyboard.press('Shift+Tab');
    await pageA.waitForFunction(() => document.activeElement?.textContent?.includes('Экспорт переписки'));
    await pageA.keyboard.press('Escape');
    await infoDialog.waitFor({ state: 'hidden' });
    assert.equal(await infoTrigger.evaluate(element => element === document.activeElement), true,
        'closing chat information with Escape must restore focus to its opener');

    // The gallery is also a modal dialog. Verify its focus boundary and Escape path.
    const galleryTrigger = pageA.getByRole('button', { name: 'Открыть галерею' });
    await galleryTrigger.click();
    const galleryDialog = pageA.getByRole('dialog', { name: 'Медиа и файлы' });
    await galleryDialog.waitFor({ state: 'visible' });
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Закрыть галерею');
    await pageA.keyboard.press('Shift+Tab');
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Вложения');
    await pageA.keyboard.press('Tab');
    await pageA.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Закрыть галерею');
    await pageA.keyboard.press('Escape');
    await galleryDialog.waitFor({ state: 'hidden' });
    assert.equal(await galleryTrigger.evaluate(element => element === document.activeElement), true,
        'closing the gallery with Escape must restore focus to its opener');

    // Check real composer/header geometry at every important narrow and wide breakpoint.
    for (const width of [320, 375, 390, 768, 769, 1024, 1440]) {
        await assertResponsiveShell(pageA, width, width === 320 ? 812 : 900);
    }

    // Desktop header exposes its actions without the mobile overflow menu.
    await pageA.getByRole('button', { name: 'Оформление' }).waitFor({ state: 'visible' });
    await pageA.getByRole('button', { name: 'Статус' }).waitFor({ state: 'visible' });
    await pageA.getByRole('button', { name: 'Экспорт переписки' }).waitFor({ state: 'visible' });

    // Message context menu is available from the actual message bubble.
    await pageA.locator('.vortex-bubble-own').filter({ hasText: firstMessage }).click({ button: 'right' });
    const messageMenu = pageA.getByRole('menu', { name: 'Действия с сообщением' });
    await messageMenu.waitFor({ state: 'visible' });
    await pageA.getByRole('menuitem', { name: /Редактировать/ }).waitFor({ state: 'visible' });
    await pageA.getByRole('menuitem', { name: /Удалить/ }).waitFor({ state: 'visible' });
    // ContextMenu focuses its first item in an effect after mounting. Wait
    // for that focus before sending Escape so the key reaches the menu handler.
    await pageA.waitForFunction(() => {
        const active = document.activeElement;
        return active?.getAttribute('role') === 'menuitem'
            && active.closest('[aria-label="Действия с сообщением"]');
    });
    await pageA.keyboard.press('Escape');
    await messageMenu.waitFor({ state: 'hidden' });

    const draftText = `Черновик на потом ${unique}\nЕщё одна строка`;
    const draftField = pageA.getByRole('textbox', { name: 'Текст сообщения' });
    await draftField.fill(draftText);
    await pageA.locator('.vortex-bubble-own').filter({ hasText: firstMessage }).click({ button: 'right' });
    await pageA.getByRole('menuitem', { name: /Редактировать/ }).click();
    const editField = pageA.getByRole('textbox', { name: 'Редактировать сообщение' });
    assert.equal(await editField.inputValue(), firstMessage);
    await editField.fill('Не сохранять эту правку');
    await editField.press('Escape');
    assert.equal(await draftField.inputValue(), draftText, 'canceling edit must restore the unrelated unsent draft');

    await pageA.reload({ waitUntil: 'domcontentloaded' });
    const draftChat = pageA.getByRole('button', { name: `Открыть чат ${bob.name}` });
    await draftChat.getByText('Черновик', { exact: true }).waitFor({ state: 'visible' });
    await draftChat.click();
    assert.equal(await draftField.inputValue(), draftText, 'draft survives reloading the same tab');
    assert.equal(await messageBubble(pageB, draftText).count(), 0, 'draft is never sent to the recipient');

    // Exercise the actual ChatScreen mobile navigation and breakpoint transitions.
    const aliceChat = pageA.getByRole('button', { name: new RegExp(`Открыть чат ${bob.name}`) });
    await pageA.setViewportSize({ width: 375, height: 812 });
    await aliceChat.waitFor({ state: 'visible', timeout: 10000 });
    await aliceChat.click();
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).waitFor({ state: 'visible', timeout: 10000 });
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).click();
    await aliceChat.waitFor({ state: 'visible', timeout: 10000 });
    const mobileSearch = pageA.getByRole('textbox', { name: 'Поиск чатов и людей' });
    await mobileSearch.fill(bob.name);
    await mobileSearch.press('Enter');
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).waitFor({ state: 'visible' });
    const mobileComposer = pageA.getByRole('textbox', { name: 'Текст сообщения' });
    await pageA.waitForFunction(() => document.activeElement?.classList.contains('vortex-composer-input'));
    assert.equal(await mobileComposer.inputValue(), draftText, 'back, reopening and viewport changes preserve the draft');
    assert.equal(await mobileSearch.isVisible(), false);
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).click();
    await mobileSearch.waitFor({ state: 'visible' });
    assert.equal(await mobileSearch.inputValue(), '');
    await aliceChat.waitFor({ state: 'visible', timeout: 10000 });
    await pageA.setViewportSize({ width: 1024, height: 900 });
    await pageA.locator('.vortex-chat-header').waitFor({ state: 'visible', timeout: 10000 });
    await pageA.setViewportSize({ width: 769, height: 900 });
    await pageA.locator('.vortex-chat-header').waitFor({ state: 'visible', timeout: 10000 });
    await pageA.setViewportSize({ width: 768, height: 900 });
    await aliceChat.waitFor({ state: 'visible', timeout: 10000 });
    await aliceChat.click();
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).waitFor({ state: 'visible', timeout: 10000 });
    await pageA.getByRole('button', { name: 'Назад к списку чатов' }).click();
    await pageA.setViewportSize({ width: 1024, height: 900 });

    // RC-P10 companion: leave an actual pending send in a shared browser, then
    // sign out before reconnecting. Bob must not inherit Alice's queue or draft.
    const queuedByAlice = `Офлайн-сообщение Алисы при смене аккаунта ${unique}`;
    const controlByBob = `Контрольное сообщение Боба ${unique}`;
    const receivedFromAlice = messageBubble(pageB, queuedByAlice);
    const logout = async () => {
        await pageA.getByRole('button', { name: 'Открыть меню' }).click();
        await pageA.getByRole('button', { name: /Выйти из аккаунта/ }).click();
        await pageA.locator('.vortex-auth-screen').waitFor({ timeout: 15000 });
    };

    // The existing draft is part of the account-isolation test, so keep it
    // after queuing a separate message using the normal composer.
    senderNetworkPaused = true;
    try {
        await contextA.setOffline(true);
        await submitOfflineMessage(pageA, queuedByAlice);
        await draftField.fill(draftText);
        await logout();
        assert.equal(await receivedFromAlice.count(), 0, 'pending message must be unsent at sign-out');
    } finally {
        await contextA.setOffline(false);
        senderNetworkPaused = false;
    }
    await login(pageA, bob);
    await pageA.locator('.vortex-chat-header').waitFor({ state: 'hidden', timeout: 10000 });
    await pageA.getByRole('button', { name: new RegExp(`Открыть чат ${alice.name}`) }).click();
    await waitForMessage(pageA, firstMessage);
    await waitForMessage(pageA, secondMessage);
    assert.equal(await draftField.inputValue(), '', 'Bob must not see the draft Alice left in this same tab');
    assert.equal(await pageA.getByText('Черновик', { exact: true }).count(), 0);
    await queueStatus(pageA).waitFor({ state: 'hidden' });
    await sendMessage(pageA, controlByBob);
    await waitForMessage(pageB, controlByBob);
    assert.equal(await receivedFromAlice.count(), 0, 'Alice’s queue must not be sent while Bob is able to send');

    await logout();
    await login(pageA, alice);
    await aliceChat.click({ timeout: 20000 });
    await receivedFromAlice.waitFor({ state: 'visible', timeout: 30000 });
    await queueStatus(pageA).waitFor({ state: 'hidden', timeout: 30000 });
    assert.equal(await receivedFromAlice.count(), 1, 'when Alice returns her queued message is delivered once');
    assert.equal(await receivedFromAlice.evaluate(el => Boolean(el.closest('.vortex-bubble-other'))), true,
        'the received message is attributed to Alice, not to Bob');
    assert.equal(await draftField.inputValue(), draftText, 'Alice’s separate draft survives switching back');

    assert.deepEqual(pageErrors, [], 'real authenticated ChatScreen must have no uncaught browser errors');
    console.log('Authenticated ChatScreen Emulator E2E passed:', {
        users: 2,
        realtimeMessages: 3,
        offlineDelivery: 'queued -> reconnected -> one persisted Firestore message',
        offlineMultiTab: 'two sender tabs queued offline; two messages persisted once each',
        offlineSenderReopen: 'closed offline -> fresh tab after reconnect -> delivered once',
        navigation: 'sidebar -> chat -> back; mobile keyboard search -> composer -> back',
        viewports: [320, 375, 390, 768, 769, 1024, 1440],
        longMessage: 'wrapped without horizontal overflow',
        headerActions: 'mobile keyboard menu + info/gallery dialogs + desktop actions',
        messageContextMenu: 'edit/delete actions available',
        accountSwitch: 'A outbox hidden from B and unsent until A signs back in; one delivery'
    });

    await contextA.close();
    await contextB.close();
    }
} finally {
    await browser?.close();
    server.kill('SIGTERM');
}
