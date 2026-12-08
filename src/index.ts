/*!
 * forwarded
 * Copyright(c) 2014-2017 Douglas Christopher Wilson
 * MIT Licensed
 */

const SP = 0x20;
const HTAB = 0x09;
const COMMA = 0x2c;
const SEMICOLON = 0x3b;
const EQUALS = 0x3d;
const DQUOTE = 0x22;
const BACKSLASH = 0x5c;

export interface Headers {
  readonly forwarded?: string | readonly string[] | undefined;
  readonly "x-forwarded-for"?: string | readonly string[] | undefined;
  readonly [name: string]: string | readonly string[] | undefined;
}

export type Strategy = "x-forwarded-for" | "forwarded";

/**
 * Get the addresses from the selected header in wire order.
 */
export function forwardedFor(
  headers: Headers,
  strategy: Strategy = "x-forwarded-for",
): string[] {
  if (strategy === "x-forwarded-for") {
    const value = headers[strategy];
    if (value == null) return [];
    return parseXForwardedFor(String(value));
  }

  if (strategy === "forwarded") {
    const value = headers[strategy];
    if (value == null) return [];
    return scanForwarded(String(value), "for");
  }

  throw new TypeError(`Unsupported strategy: ${strategy}`);
}

const NullObject = /* @__PURE__ */ (() => {
  const C = function () {};
  C.prototype = Object.create(null);
  return C;
})() as unknown as { new (): Record<string, string> };

export type ForwardedElement = Record<string, string>;

/**
 * Parse the elements of an RFC 7239 Forwarded header in wire order.
 */
export function parseForwarded(header: string): ForwardedElement[] {
  return scanForwarded(header);
}

/**
 * Read one parameter from each Forwarded element, using an empty string when absent.
 */
export function parseForwardedParameter(
  header: string,
  name: string,
): string[] {
  return scanForwarded(header, name.toLowerCase());
}

function scanForwarded(header: string): ForwardedElement[];
function scanForwarded(header: string, selected: string): string[];
function scanForwarded(
  header: string,
  selected?: string,
): (ForwardedElement | string)[] {
  const length = header.length;
  const result: (ForwardedElement | string)[] = [];
  // When selecting a field, null marks an element without a value for it yet.
  let element: ForwardedElement | string | null | undefined;
  let key: string | undefined;
  let quoted: string | undefined;
  let start = 0;
  let end = 0;

  // The end of the input terminates the final element.
  for (let index = 0; index <= length; index++) {
    const code = index === length ? COMMA : header.charCodeAt(index);
    switch (code) {
      case SP:
      case HTAB:
        if (start === end) start = end = index + 1;
        break;
      case COMMA:
      case SEMICOLON:
        if (key !== undefined || start !== end || code === SEMICOLON) {
          if (selected !== undefined) {
            if (key === selected && element == null) {
              element = quoted ?? header.slice(start, end);
            } else if (element === undefined) {
              element = null;
            }
          } else {
            element = (element ?? new NullObject()) as ForwardedElement;
            if (key !== undefined) {
              element[key] ??= quoted ?? header.slice(start, end);
            }
          }
        }

        if (code !== SEMICOLON) {
          if (element !== undefined) result.push(element ?? "");
          element = undefined;
        }

        key = quoted = undefined;
        start = end = index + 1;
        break;
      case EQUALS:
        if (key === undefined) {
          key = header.slice(start, end).toLowerCase();
          start = end = index + 1;
        } else {
          end = index + 1;
        }
        break;
      case DQUOTE: {
        // Only the first non-whitespace character of a value opens a quote.
        if (key === undefined || quoted !== undefined || start !== end) {
          end = index + 1;
          break;
        }

        let quotedStart = ++index;
        quoted = "";
        while (index < length) {
          const code = header.charCodeAt(index);
          if (code === DQUOTE) break;
          if (code === BACKSLASH) {
            quoted += header.slice(quotedStart, index);
            quotedStart = ++index;
          }
          index++;
        }

        if (index >= length) {
          result.push(
            element ?? (selected === undefined ? new NullObject() : ""),
          );
          return result;
        }
        quoted += header.slice(quotedStart, index);
        start = end = index + 1;
        break;
      }
      default:
        end = index + 1;
        break;
    }
  }

  return result;
}

/**
 * Parse the addresses in an X-Forwarded-For header in wire order.
 */
export function parseXForwardedFor(header: string): string[] {
  const result: string[] = [];
  let start = 0;
  let end = 0;

  for (let i = 0; i < header.length; i++) {
    switch (header.charCodeAt(i)) {
      case SP:
      case HTAB:
        if (start === end) start = end = i + 1;
        break;
      case COMMA:
        if (start !== end) result.push(header.slice(start, end));
        start = end = i + 1;
        break;
      default:
        end = i + 1;
        break;
    }
  }

  if (start !== end) result.push(header.slice(start, end));

  return result;
}
