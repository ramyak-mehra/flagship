import { version } from '../package.json';

const NAME = 'Flagship-SDK';
const VALUE = `typescript/${version}`;

/**
 * Wraps a transport so every request names this SDK. A `Flagship-SDK` header set by the caller wins, and plain-object
 * headers stay plain objects for custom transports that spread them.
 */
export function withSdkHeader(transport: typeof globalThis.fetch | undefined): typeof globalThis.fetch {
	return (input, init) => (transport ?? globalThis.fetch)(input, { ...init, headers: addSdkHeader(init?.headers) });
}

function addSdkHeader(headers: HeadersInit = {}): HeadersInit {
	if (Symbol.iterator in headers) {
		const copy = new Headers(headers);
		if (!copy.has(NAME)) {
			copy.set(NAME, VALUE);
		}
		return copy;
	}
	const isSet = Object.keys(headers).some((name) => name.toLowerCase() === NAME.toLowerCase());
	return isSet ? headers : { ...headers, [NAME]: VALUE };
}
