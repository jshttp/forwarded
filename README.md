# forwarded

[![NPM Version][npm-image]][npm-url]
[![NPM Downloads][downloads-image]][downloads-url]
[![Node.js Version][node-version-image]][node-version-url]
[![Build Status][ci-image]][ci-url]
[![Test Coverage][coverage-image]][coverage-url]

Parse HTTP X-Forwarded-For header

## Installation

```sh
$ npm install forwarded
```

## API

```js
import { forwarded } from "forwarded";
```

### forwarded(req)

```js
const addresses = forwarded(req);
```

Parse the `X-Forwarded-For` header from the given [Node.js `IncomingMessage` object][nodejs-http-incomingmessage].
Returns an array of the addresses, including `req.socket.remoteAddress`, in reverse
order (i.e. index `0` is the socket address and the last index is the furthest address,
typically the end-user).
The socket address can be `undefined` if the socket has no remote address.

## License

[MIT](LICENSE)

[nodejs-http-incomingmessage]: https://nodejs.org/dist/latest/docs/api/http.html#class-httpincomingmessage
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
