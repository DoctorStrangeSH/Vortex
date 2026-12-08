// Navigation fallback only. The worker never caches app or API responses,
// conversations, credentials, or files. The outbox remains client-managed.
const landing = new URL(self.registration.scope);
const index = new URL('index.html', landing);

const offlineScreen = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Vortex · Нет связи</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 20px; font: 16px/1.55 system-ui, sans-serif; color: #f3efff; background: radial-gradient(ellipse at 30% 0%, #31224e, #141320 60%); }
  main { width: min(100%, 430px); padding: clamp(20px, 6vw, 36px); border-radius: 24px; border: 1px solid #5b4975; background: #1d192b; }
  small { font-weight: 650; color: #cabbf0; letter-spacing: .14em; }
  h1 { margin: 8px 0; line-height: 1.15; font-size: clamp(24px, 7vw, 34px); }
  p { color: #d7cde9; margin: 12px 0 24px; }
  button { font: inherit; font-weight: 650; min-height: 44px; padding: 8px 16px; border: 0; border-radius: 12px; color: #211436; background: #d6bdff; cursor: pointer; }
  button:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
</style>
<main>
  <small>VORTEX</small>
  <h1>Пока нет связи</h1>
  <p>Когда интернет вернётся, Vortex снова откроется. Сообщения, уже добавленные в очередь, отправятся из твоего аккаунта.</p>
  <button type="button" id="retry">Попробовать снова</button>
</main>
<script>
  const retry = () => window.location.reload();
  window.addEventListener('online', retry, { once: true });
  document.getElementById('retry').addEventListener('click', retry);
</script>
</html>`;

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || request.mode !== 'navigate') return;
    const url = new URL(request.url);
    if (url.origin !== landing.origin || ![landing.pathname, index.pathname].includes(url.pathname)) return;

    event.respondWith(fetch(request).catch(() => new Response(offlineScreen, {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store'
        }
    })));
});
