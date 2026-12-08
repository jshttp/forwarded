/*!
 * forwarded
 * Copyright(c) 2014-2017 Douglas Christopher Wilson
 * MIT Licensed
 */

export interface ForwardedRequest {
  readonly headers: {
    readonly [name: string]: string | readonly string[] | undefined;
    readonly "x-forwarded-for"?: string | undefined;
  };
  readonly socket: {
    readonly remoteAddress?: string | undefined;
  };
}

/**
 * Get the socket address followed by the X-Forwarded-For addresses in reverse order.
 */
export function forwarded(
  req: ForwardedRequest,
): [string | undefined, ...string[]] {
  if (!req) {
    throw new TypeError("argument req is required");
  }

  const proxyAddrs = parse(req.headers["x-forwarded-for"] || "");
  return [req.socket.remoteAddress, ...proxyAddrs];
}

function parse(header: string): string[] {
  let end = header.length;
  let start = end;
  const list: string[] = [];

  // Gather addresses from right to left.
  for (let i = header.length - 1; i >= 0; i--) {
    switch (header.charCodeAt(i)) {
      case 0x20: // SP
      case 0x09: // HTAB
        if (start === end) {
          start = end = i;
        }
        break;
      case 0x2c: // Comma
        if (start !== end) {
          list.push(header.substring(start, end));
        }
        start = end = i;
        break;
      default:
        start = i;
        break;
    }
  }

  if (start !== end) {
    list.push(header.substring(start, end));
  }

  return list;
}
