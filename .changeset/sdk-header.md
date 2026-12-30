---
'@cloudflare/flagship': minor
'@cloudflare/flagship-python': minor
'@cloudflare/flagship-go': minor
---

Send a `Flagship-SDK` header with the SDK and its version, for example `python/0.8.0`. This covers the Python and Go clients and `FlagshipServerProvider` in TypeScript. The Go SDK sends `go/unknown` when the build has no version for it, such as with a local `replace`. `User-Agent` is unchanged, and a `Flagship-SDK` header you set yourself takes precedence.
