import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: '/', // Rutas absolutas: la app también vive en /sitio/<sitio>, donde las relativas se romperían
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon.svg',
          'data/**/*.json',
        ],
        manifest: {
          id: '/',
          name: 'Xolotli',
          short_name: 'Xolotli',
          description: 'Xolotli: audioguías de museos y zonas arqueológicas de México. Funcionan sin internet.',
          theme_color: '#FBF6EE',
          background_color: '#FBF6EE',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          orientation: 'portrait',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Los mapas sin internet (maps/*.pmtiles, 1 a 5 MB cada uno) NO se guardan al instalar: se guardan los del sitio que la persona abre (ver abajo).
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff,woff2,pbf}'],
          // El tablero de uso (panel.html) es solo para el dueño: no se guarda en el teléfono de los visitantes.
          // data/pieces.json y data/rooms.json son copias de data/mna/ que usan los scripts, no la app: no se guardan dos veces.
          // sites.json (el catálogo) tampoco se guarda al instalar: se pide primero a la red (ver más abajo) para que nadie vea un catálogo viejo.
          globIgnores: ['panel.html', 'atlas/**', 'data/pieces.json', 'data/rooms.json', 'data/sites.json', 'operadores/**'],
          // Las páginas de guía (/guias/...) son páginas completas para Google: la app no debe reemplazarlas por su pantalla de inicio
          navigateFallbackDenylist: [/^\/panel\.html/, /^\/terminos\//, /^\/privacidad\//, /^\/sitemap\.xml/, /^\/robots\.txt/, /^\/guias\//, /^\/en\/guides\//, /^\/fr\/guides\//, /^\/pl\/przewodniki\//, /^\/de\/fuehrer\//, /^\/pt\/guias\//, /^\/it\/guide\//, /^\/operadores\//],
          // pieces.json crece con cada idioma traducido (más de 2 MB con inglés, francés y polaco).
          // Se sube el límite para que se siga guardando para usar sin internet.
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          runtimeCaching: [
            {
              // Mapa sin internet de cada sitio: se baja la primera vez que se abre el sitio (App.tsx) y queda guardado.
              urlPattern: ({ url }: { url: URL }) => /\/maps\/[^/]+\.pmtiles$/i.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'xolo-mapas-v1',
                expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 120 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Tipografías de Google: la hoja de estilos se revisa en segundo plano y los archivos de letra se guardan un año,
              // así la app conserva sus letras sin internet dentro del museo.
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-css',
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-files',
                expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/upload\.wikimedia\.org\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'wikimedia-images-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Audios MP3: se sirven desde el caché del modo sin conexión (el mismo que llena "Descargar recorrido",
              // ver CACHE_NAME en src/utils/offlineTourManager.ts). rangeRequests permite adelantar/retroceder sin internet.
              // ignoreSearch: la clave del pase va en la dirección (?t=...) y cambia, el archivo es el mismo.
              // Función y no expresión regular: Workbox solo acepta una expresión regular en otro dominio (los MP3 de pago
              // vienen del servidor de cobro) si coincide desde el principio de la dirección completa.
              urlPattern: ({ url }: { url: URL }) => /\/audio\/.+\.mp3$/i.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'mna-offline-tour-v1',
                rangeRequests: true,
                matchOptions: { ignoreSearch: true },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              // Mapas del piloto (/atlas/): se sirven del caché de "Descargar" y, si no están, se guardan al verlos. Se actualizan en segundo plano.
              urlPattern: ({ url }: { url: URL }) => /\/atlas\/[^/]+\.(json|svg|webp)$/i.test(url.pathname),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'mna-offline-tour-v1',
                matchOptions: { ignoreSearch: true },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              // Fotos de las obras: las .webp ya no se guardan al instalar la app (antes se guardaban los .png, 35 MB).
              // Ahora cada foto que se ve con internet queda guardada para verla sin conexión.
              urlPattern: ({ url }: { url: URL }) => /\/images\/pieces\/.+\.(webp|png|jpe?g)$/i.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'piece-images-v1',
                expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 90 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              // Catálogo de sitios: primero la red (hasta 4 s); sin internet o con señal mala se usa la última copia guardada.
              urlPattern: ({ url }: { url: URL }) => /\/data\/sites\.json$/i.test(url.pathname),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'museum-sites-v1',
                networkTimeoutSeconds: 4,
                expiration: { maxEntries: 2, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: /\/data\/.*\.json$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'museum-data-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 14,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
