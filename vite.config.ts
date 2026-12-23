import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
	// A new value per build: a waiting service worker caches its own shell under
	// its own key instead of replacing the shell the active worker still serves.
	const verzijaSkoljke = Date.now().toString(36);

	return {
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
				// Old stylesheet aliases below are only for pages cached by browsers
				// before the stable name; the service worker needs just app.css.
				globIgnores: ['**/0.*.css'],
				// app.css has a stable name outside _app/immutable, so it is not
				// content-hashed; let Workbox give it a revision instead of treating
				// it as unversioned (which would keep an old copy cached forever).
				dontCacheBustURLsMatching: /\/_app\/immutable\/assets\//,
				// Precache the app shell HTML too (written by the adapter, so it can't
				// be globbed): enables offline cold start. A fresh revision per build
				// re-fetches it on every SW install, so deploys never serve a stale
				// shell — and the waiting worker keeps its own copy.
				additionalManifestEntries: [{ url: 'index.html', revision: verzijaSkoljke }],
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
		}),
		{
			name: 'zoobs:stable-css',
			enforce: 'post',
			// Keep the stylesheet at one stable URL: a page cached from an earlier
			// deploy still finds its CSS, and Cloudflare's first moments of deploy
			// skew cannot serve HTML whose hashed CSS does not exist yet. Workbox
			// still versions the file by revision inside the PWA.
			configResolved(config) {
				const izlazi = config.build.rollupOptions.output;
				const izlaz = Array.isArray(izlazi) ? izlazi[0] : izlazi;
				if (!izlaz) return;
				const staro = izlaz.assetFileNames;
				izlaz.assetFileNames = (asset) => {
					let putanja = 'assets/[name]-[hash][extname]';
					if (typeof staro === 'function') {
						putanja = String(staro(asset));
					} else if (typeof staro === 'string') {
						const info = asset as { names?: string[]; name?: string };
						const ime = info.names?.[0] ?? info.name ?? 'asset';
						const tacka = ime.lastIndexOf('.');
						const osnovno = tacka > 0 ? ime.slice(0, tacka) : ime;
						const ekstenzija = tacka > 0 ? ime.slice(tacka) : '';
						putanja = staro.replace('[name]', osnovno).replace('[extname]', ekstenzija);
					}
					// Outside _app/immutable on purpose: Cloudflare serves that folder
					// with a one-year immutable cache header, and a stable filename
					// there would stay stale after a deploy. Outside it, hosts
					// revalidate app.css on every load.
					return putanja.endsWith('.css') ? 'assets/app.css' : putanja;
				};
			},
			// Pages cached from earlier deploys still ask for the stylesheet under its
			// old hashed name; copy app.css there so they render styled too.
			generateBundle(_, bundle) {
				const glavni = bundle['assets/app.css'];
				if (!glavni || glavni.type !== 'asset') return;
				for (const staro of [
					'0.6UearrYy.css',
					'0.BA0ehIJV.css',
					'0.BxIZkAUL.css',
					'0.Cj6J1DbR.css'
				]) {
					this.emitFile({
						type: 'asset',
						fileName: `_app/immutable/assets/${staro}`,
						source: glavni.source
					});
				}
			}
		}
	]
	};
});
