# forwarded

[![NPM Version][npm-image]][npm-url]
[![NPM Downloads][downloads-image]][downloads-url]
[![Node.js Version][node-version-image]][node-version-url]
[![Build Status][ci-image]][ci-url]
[![Test Coverage][coverage-image]][coverage-url]

Parse HTTP `Forwarded` and `X-Forwarded-For` headers.

## Installation

```sh
$ npm install forwarded
```

## API

```js
import {
  forwardedFor,
  parseForwarded,
  parseForwardedParameter,
  parseXForwardedFor,
} from "forwarded";
```

### forwardedFor(headers, strategy = "x-forwarded-for")

```js
const addresses = forwardedFor(req.headers);
const forwardedAddresses = forwardedFor(req.headers, "forwarded");
```

Read the selected header from a headers object such as [Node.js `req.headers`][nodejs-http-incomingmessage]. Returns a string array in header order, or `[]` when the selected header is missing. An unsupported strategy throws a `TypeError`.

With the `"forwarded"` strategy, each parsed element contributes its `for` value. An element without `for` contributes an empty string to preserve its position.

### parseXForwardedFor(header)

```js
const addresses = parseXForwardedFor("192.0.2.43, 198.51.100.17");
// ["192.0.2.43", "198.51.100.17"]
```

Parse an `X-Forwarded-For` header string into addresses in header order. Spaces and tabs at the edges of each entry are removed, and empty entries are skipped. An empty string returns `[]`.

### parseForwarded(header)

```js
const elements = parseForwarded(
  'for=192.0.2.43;proto=https, for="[2001:db8::17]:4711";host=example.com',
);
// [
//   { for: "192.0.2.43", proto: "https" },
//   { for: "[2001:db8::17]:4711", host: "example.com" },
// ]
```

Parse an [RFC 7239 `Forwarded` header][rfc7239] value. For example, pass `req.headers.forwarded ?? ""` in Node.js or `request.headers.get("forwarded") ?? ""` with Fetch.

Returns an array in header order. Each element is a null-prototype object with lowercase parameter names and string values.

### parseForwardedParameter(header, name)

```js
const hosts = parseForwardedParameter(
  "for=192.0.2.43;host=example.com, for=198.51.100.17",
  "host",
);
// ["example.com", ""]
```

Read one parameter from each element in header order. Parameter names are case-insensitive. Elements without the selected parameter contribute an empty string.

## License

[MIT](LICENSE)

[nodejs-http-incomingmessage]: https://nodejs.org/dist/latest/docs/api/http.html#messageheaders
[rfc7239]: https://www.rfc-editor.org/rfc/rfc7239.html#section-4
[ci-image]: https://img.shields.io/github/actions/workflow/status/jshttp/forwarded/ci.yml?branch=master
[ci-url]: https://github.com/jshttp/forwarded/actions/workflows/ci.yml
[npm-image]: https://img.shields.io/npm/v/forwarded.svg
[npm-url]: https://npmjs.org/package/forwarded
[node-version-image]: https://img.shields.io/node/v/forwarded.svg
[node-version-url]: https://nodejs.org/en/download/
[coverage-image]: https://img.shields.io/codecov/c/gh/jshttp/forwarded/master
[coverage-url]: https://codecov.io/gh/jshttp/forwarded
[downloads-image]: https://img.shields.io/npm/dm/forwarded.svg
[downloads-url]: https://npmjs.org/package/forwarded
