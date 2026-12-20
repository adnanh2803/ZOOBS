import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: '404.html' }),
			// FreeMilk serves the preview and published site at the domain root, so
			// `npm run build` uses base ''. GitHub Pages serves a project site under
			// /ZOOBS, so that publish is built with `vite build --mode github`.
			paths: { base: mode === 'github' ? '/ZOOBS' : '' }
		}),
		// Offline PWA: precache app shell; pages cached on first visit
		// (StaleWhileRevalidate), so the handbook works roadside without internet.
		// Manifest is hand-written in static/ (relative URLs work under any base).
		VitePWA({
			// prompt: a new service worker waits until the user taps "Osvježi" in the
			// app's new-version banner, instead of swapping the app under their hands.
			registerType: 'prompt',
			// Registered from the layout (virtual:pwa-register) so it knows the base.
			injectRegister: null,
			base: mode === 'github' ? '/ZOOBS/' : '/',
			manifest: false,
			devOptions: { enabled: false },
			workbox: {
				// The new worker claims open pages on activation, so the app reloads
				// into the new version as soon as the user taps "Osvježi".
				clientsClaim: true,
				globPatterns: ['**/*.{js,css,svg,png,webmanifest,ico}'],
				// Precache the app shell HTML too (written by the adapter, so it can't
				// be globbed): enables offline cold start. revision:null re-fetches it
				// on every SW install, so deploys never serve a stale shell.
				additionalManifestEntries: [{ url: 'index.html', revision: null }],
				// Disable the plugin's auto NavigationRoute (bound to index.html):
				// it would shadow our pages route below and serve the home shell
				// for every navigation instead of the precached/cached page.
				navigateFallbackDenylist: [/.*/],
				runtimeCaching: [
					// Law pages (/zakon, /zakon/N): cached on first visit so a
					// visited article and the section index open offline. The law
					// pages warm this cache with a fetch of their own URL
					// (src/lib/offline.ts); the route also covers navigations.
					{
						urlPattern: ({ url }) => url.pathname.includes('/zakon'),
						handler: 'StaleWhileRevalidate',
						options: {
							cacheName: 'zakon',
							cacheableResponse: { statuses: [0, 200] }
						}
					},
					{
						urlPattern: ({ request }) => request.mode === 'navigate',
						handler: 'StaleWhileRevalidate',
						options: { cacheName: 'pages' }
					}
				]
			}
		})
	]
}));
