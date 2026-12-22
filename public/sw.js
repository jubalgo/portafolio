// Retirada de la PWA anterior. Mantener esta URL durante la transición.
const LEGACY_CACHES = ['jubalgo-portfolio-v1.0.0', 'jubalgo-runtime-v1.0.0'];

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Solo los nombres exactos del antiguo portfolio; no limpiar otros datos del origen.
    const results = await Promise.allSettled(LEGACY_CACHES.map(name => caches.delete(name)));
    if (results.some(result => result.status === 'rejected')) {
      console.warn('No se pudo completar la limpieza de alguna caché histórica.');
    }
    await self.registration.unregister();
  })());
});

// Deliberadamente sin listener fetch: toda petición utiliza la red/caché HTTP normal.
