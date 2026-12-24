#!/usr/bin/env node
/**
 * Minimal static server for the built site (build/) so the browser QA scripts
 * can run without a dev server or an extra dependency.
 *
 * Serves files as they are, maps extensionless routes to their .html file
 * (SvelteKit adapter-static prerender output) and falls back to build/404.html.
 *
 * Usage: node scripts/serve-build.mjs [port]
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const root = resolve('build');

if (!existsSync(join(root, 'index.html'))) {
	console.error('Nema build/index.html — pokreni prvo: npm run build');
	process.exit(1);
}

const types = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.webmanifest': 'application/manifest+json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain; charset=utf-8',
	'.woff2': 'font/woff2'
};

function fileIfExists(path) {
	try {
		if (statSync(path).isFile()) return path;
	} catch {
		// not a file
	}
	return null;
}

function resolveFile(pathname) {
	let rel = decodeURIComponent(pathname);
	if (rel.endsWith('/')) rel += 'index.html';
	const safe = normalize(rel).replace(/^(\.\.[/\\])+/, '');
	const full = join(root, safe);
	if (!full.startsWith(root)) return null;
	return (
		fileIfExists(full) ??
		fileIfExists(`${full}.html`) ??
		fileIfExists(join(full, 'index.html'))
	);
}

const server = createServer((req, res) => {
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		res.writeHead(405, { Allow: 'GET, HEAD' }).end();
		return;
	}
	const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
	const file = resolveFile(pathname);
	const status = file ? 200 : 404;
	const target = file ?? join(root, '404.html');
	if (!existsSync(target)) {
		res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404');
		return;
	}
	res.writeHead(status, {
		'Content-Type': types[extname(target)] ?? 'application/octet-stream',
		'Cache-Control': 'no-cache'
	});
	if (req.method === 'HEAD') {
		res.end();
		return;
	}
	createReadStream(target).pipe(res);
});

server.listen(port, () => {
	console.log(`QA server: http://localhost:${port} (${root})`);
});
