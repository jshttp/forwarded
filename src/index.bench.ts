import { describe, test } from "vitest";
import { forwardedFor, parseForwarded } from "./index.js";

describe("forwardedFor", () => {
  const cases = [
    ["no header", {}],
    ["1 address", { "x-forwarded-for": "192.168.0.10" }],
    ["2 addresses", { "x-forwarded-for": "192.168.0.10, 192.168.1.20" }],
    [
      "5 addresses",
      {
        "x-forwarded-for":
          "192.168.0.10, 192.168.1.20, 192.168.1.21, 192.168.1.22, 192.168.1.23",
      },
    ],
  ] as const;

  for (const [name, headers] of cases) {
    test(name, async ({ bench }) => {
      await bench("forwardedFor", () => {
        forwardedFor(headers);
      }).run();
    });
  }
});

describe("parseForwarded", () => {
  const cases = [
    ["one IPv4 address", "for=192.0.2.43"],
    [
      "multiple elements",
      "for=192.0.2.43, for=198.51.100.17;by=203.0.113.60;proto=https",
    ],
    ["quoted values", 'for="[2001:db8::17]:4711";host="example.com:443"'],
    ["escaped values", String.raw`for=_proxy;ext="a,b;c=d\"\\\q"`],
  ] as const;

  for (const [name, header] of cases) {
    test(name, async ({ bench }) => {
      await bench("parseForwarded", () => {
        parseForwarded(header);
      }).run();
    });
  }
});
