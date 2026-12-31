// RUET — First Day: reassembles index.wasm / index.pck from base64 parts.
// The large game files are stored as <=12 MiB base64 text parts under parts/
// (GitHub connector push limit) and decoded here on demand.
'use strict';

const FILES = {
	'index.wasm': {
		size: 32012415,
		type: 'application/wasm',
		parts: [
			'parts/index.wasm.part00.b64',
			'parts/index.wasm.part01.b64',
			'parts/index.wasm.part02.b64',
			'parts/index.wasm.part03.b64',
			'parts/index.wasm.part04.b64',
			'parts/index.wasm.part05.b64',
			'parts/index.wasm.part06.b64',
			'parts/index.wasm.part07.b64',
			'parts/index.wasm.part08.b64',
			'parts/index.wasm.part09.b64',
			'parts/index.wasm.part10.b64',
			'parts/index.wasm.part11.b64',
			'parts/index.wasm.part12.b64',
			'parts/index.wasm.part13.b64',
			'parts/index.wasm.part14.b64',
			'parts/index.wasm.part15.b64',
			'parts/index.wasm.part16.b64',
			'parts/index.wasm.part17.b64',
			'parts/index.wasm.part18.b64',
			'parts/index.wasm.part19.b64',
			'parts/index.wasm.part20.b64',
			'parts/index.wasm.part21.b64',
			'parts/index.wasm.part22.b64',
			'parts/index.wasm.part23.b64',
			'parts/index.wasm.part24.b64',
			'parts/index.wasm.part25.b64',
			'parts/index.wasm.part26.b64',
			'parts/index.wasm.part27.b64',
			'parts/index.wasm.part28.b64',
			'parts/index.wasm.part29.b64',
			'parts/index.wasm.part30.b64',
		],
	},
	'index.pck': {
		size: 69565128,
		type: 'application/octet-stream',
		parts: [
			'parts/index.pck.part00.b64',
			'parts/index.pck.part01.b64',
			'parts/index.pck.part02.b64',
			'parts/index.pck.part03.b64',
			'parts/index.pck.part04.b64',
			'parts/index.pck.part05.b64',
			'parts/index.pck.part06.b64',
			'parts/index.pck.part07.b64',
			'parts/index.pck.part08.b64',
			'parts/index.pck.part09.b64',
			'parts/index.pck.part10.b64',
			'parts/index.pck.part11.b64',
			'parts/index.pck.part12.b64',
			'parts/index.pck.part13.b64',
			'parts/index.pck.part14.b64',
			'parts/index.pck.part15.b64',
			'parts/index.pck.part16.b64',
			'parts/index.pck.part17.b64',
			'parts/index.pck.part18.b64',
			'parts/index.pck.part19.b64',
			'parts/index.pck.part20.b64',
			'parts/index.pck.part21.b64',
			'parts/index.pck.part22.b64',
			'parts/index.pck.part23.b64',
			'parts/index.pck.part24.b64',
			'parts/index.pck.part25.b64',
			'parts/index.pck.part26.b64',
			'parts/index.pck.part27.b64',
			'parts/index.pck.part28.b64',
			'parts/index.pck.part29.b64',
			'parts/index.pck.part30.b64',
			'parts/index.pck.part31.b64',
			'parts/index.pck.part32.b64',
			'parts/index.pck.part33.b64',
			'parts/index.pck.part34.b64',
			'parts/index.pck.part35.b64',
			'parts/index.pck.part36.b64',
			'parts/index.pck.part37.b64',
			'parts/index.pck.part38.b64',
			'parts/index.pck.part39.b64',
			'parts/index.pck.part40.b64',
			'parts/index.pck.part41.b64',
			'parts/index.pck.part42.b64',
			'parts/index.pck.part43.b64',
			'parts/index.pck.part44.b64',
			'parts/index.pck.part45.b64',
			'parts/index.pck.part46.b64',
			'parts/index.pck.part47.b64',
			'parts/index.pck.part48.b64',
			'parts/index.pck.part49.b64',
			'parts/index.pck.part50.b64',
			'parts/index.pck.part51.b64',
			'parts/index.pck.part52.b64',
			'parts/index.pck.part53.b64',
			'parts/index.pck.part54.b64',
			'parts/index.pck.part55.b64',
			'parts/index.pck.part56.b64',
			'parts/index.pck.part57.b64',
			'parts/index.pck.part58.b64',
			'parts/index.pck.part59.b64',
			'parts/index.pck.part60.b64',
			'parts/index.pck.part61.b64',
			'parts/index.pck.part62.b64',
			'parts/index.pck.part63.b64',
			'parts/index.pck.part64.b64',
			'parts/index.pck.part65.b64',
			'parts/index.pck.part66.b64',
		],
	},
};

const PARTS_CACHE = 'ruet-first-day-parts-v1';
const assembled = new Map(); // filename -> Promise<ArrayBuffer>

self.addEventListener('install', (event) => {
	event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
	event.waitUntil((async () => {
		// Drop caches from older versions of this worker.
		const keys = await caches.keys();
		await Promise.all(keys.filter((k) => k !== PARTS_CACHE).map((k) => caches.delete(k)));
		await self.clients.claim();
	})());
});

function decodeBase64(text) {
	const clean = text.replace(/\s+/g, '');
	const binary = atob(clean);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

async function fetchPart(path) {
	const url = new URL(path, self.registration.scope).href;
	const cache = await caches.open(PARTS_CACHE);
	const hit = await cache.match(url);
	if (hit) {
		return hit.text();
	}
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to fetch ${path}: HTTP ${response.status}`);
	}
	// Cache a copy for fast reloads; ignore quota errors.
	try {
		await cache.put(url, response.clone());
	} catch (err) {
		console.warn('Part cache put failed:', err);
	}
	return response.text();
}

function assemble(name) {
	if (!assembled.has(name)) {
		const info = FILES[name];
		const promise = (async () => {
			const texts = await Promise.all(info.parts.map(fetchPart));
			const chunks = texts.map(decodeBase64);
			const total = chunks.reduce((sum, c) => sum + c.length, 0);
			if (total !== info.size) {
				throw new Error(`${name}: reassembled ${total} bytes, expected ${info.size}`);
			}
			const out = new Uint8Array(total);
			let offset = 0;
			for (const chunk of chunks) {
				out.set(chunk, offset);
				offset += chunk.length;
			}
			return out.buffer;
		})();
		// Don't cache failures; a later request may succeed.
		promise.catch(() => assembled.delete(name));
		assembled.set(name, promise);
	}
	return assembled.get(name);
}

self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	const name = url.pathname.split('/').pop();
	if (event.request.method !== 'GET' || !Object.prototype.hasOwnProperty.call(FILES, name)) {
		return; // Not ours: let the network handle it.
	}
	// Only intercept within our own scope (the game directory).
	if (!url.href.startsWith(self.registration.scope)) {
		return;
	}
	event.respondWith((async () => {
		const buffer = await assemble(name);
		return new Response(buffer, {
			status: 200,
			headers: {
				'Content-Type': FILES[name].type,
				'Content-Length': String(FILES[name].size),
			},
		});
	})());
});
