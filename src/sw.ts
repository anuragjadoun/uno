export {};

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends SwExtendableEvent {
  readonly request: Request;
  respondWith(response: Promise<Response> | Response): void;
}

interface SwClients {
  claim(): Promise<void>;
}

interface SwGlobalScope {
  skipWaiting(): Promise<void>;
  clients: SwClients;
  location: Location;
  addEventListener(type: 'install', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
}

const sw = self as unknown as SwGlobalScope;
const CACHE_NAME = 'letsplayuno-runtime-v2';

sw.addEventListener('install', (event) => {
  event.waitUntil(sw.skipWaiting());
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((oldName) => caches.delete(oldName))
      );
      await sw.clients.claim();
    })()
  );
});

async function networkFirst(request: Request, isNavigation: boolean): Promise<Response> {
  const cache = await caches.open(CACHE_NAME);
  try {
    const networkRequest = isNavigation
      ? new Request(request.url, { cache: 'no-cache', credentials: request.credentials })
      : request;
    const response = await fetch(networkRequest);
    if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (isNavigation) {
      const shell = await cache.match('/');
      if (shell) return shell;
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isNavigation =
    request.mode === 'navigate' ||
    request.destination === 'document' ||
    (request.headers.get('accept') || '').includes('text/html');

  const isSameOriginAppAsset =
    url.origin === sw.location.origin &&
    /\.(js|mjs|css|html|json|png|svg|ico|woff2?)$/i.test(url.pathname);

  if (isNavigation || isSameOriginAppAsset || url.origin === sw.location.origin) {
    event.respondWith(networkFirst(request, isNavigation));
  }
});
