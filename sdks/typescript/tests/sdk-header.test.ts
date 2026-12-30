import { describe, it, expect, vi } from 'vitest';
import type { Logger } from '@openfeature/server-sdk';
import { version } from '../package.json';
import { FlagshipClient } from '../src/client.js';
import { FlagshipServerProvider } from '../src/server-provider.js';

const endpoint = 'https://api.example.com/evaluate';
const logger: Logger = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };
const sdk = `typescript/${version}`;

function mockFetch() {
	return vi.fn(async (_url: unknown, _init?: RequestInit) => Response.json({ flagKey: 'k', value: true }));
}

function sent(fetch: ReturnType<typeof mockFetch>, name: string) {
	return fetch.mock.calls.map(([, init]) => new Headers(init?.headers).get(name));
}

describe('Flagship-SDK header', () => {
	it('is sent for GET, POST and retried requests', async () => {
		const fetch = mockFetch().mockResolvedValueOnce(new Response(null, { status: 503 }));
		const provider = new FlagshipServerProvider({ endpoint, fetch, retryDelay: 0 });
		await provider.resolveBooleanEvaluation('k', false, {}, logger);
		await provider.resolveBooleanEvaluation('k', false, { nested: { plan: 'pro' } }, logger);
		expect(fetch.mock.calls.map(([, init]) => init?.method ?? 'GET')).toEqual(['GET', 'GET', 'POST']);
		expect(sent(fetch, 'Flagship-SDK')).toEqual([sdk, sdk, sdk]);
	});

	it('keeps plain-object headers spreadable for custom transports', async () => {
		const fetch = mockFetch();
		const provider = new FlagshipServerProvider({ endpoint, fetch, fetchOptions: { headers: { 'X-API-Key': 'secret' } } });
		await provider.resolveBooleanEvaluation('k', false, {}, logger);
		expect({ ...(fetch.mock.calls[0][1]?.headers as Record<string, string>) }).toEqual({ 'X-API-Key': 'secret', 'Flagship-SDK': sdk });
	});

	it('follows changes to a caller-owned Headers instance without modifying it', async () => {
		const fetch = mockFetch();
		const headers = new Headers({ Authorization: 'old' });
		const provider = new FlagshipServerProvider({ endpoint, fetch, fetchOptions: { headers } });
		await provider.resolveBooleanEvaluation('k', false, {}, logger);
		headers.set('Authorization', 'new');
		await provider.resolveBooleanEvaluation('k', false, {}, logger);
		expect(sent(fetch, 'Authorization')).toEqual(['old', 'new']);
		expect(headers.has('Flagship-SDK')).toBe(false);
	});

	it.each([{ 'flagship-sdk': 'wrapper/1.0.0' }, new Headers({ 'Flagship-SDK': 'wrapper/1.0.0' })])(
		'lets the caller override it (%o)',
		async (headers) => {
			const fetch = mockFetch();
			const provider = new FlagshipServerProvider({ endpoint, fetch, fetchOptions: { headers } });
			await provider.resolveBooleanEvaluation('k', false, {}, logger);
			expect(sent(fetch, 'Flagship-SDK')).toEqual(['wrapper/1.0.0']);
		},
	);

	it('is not sent by FlagshipClient, which browsers use', async () => {
		const fetch = mockFetch();
		await new FlagshipClient({ endpoint, fetch }).evaluate('k', {});
		expect(sent(fetch, 'Flagship-SDK')).toEqual([null]);
	});
});
