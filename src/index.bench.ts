import { describe, test } from "vitest";
import { forwarded } from "./index.js";

describe("forwarded", () => {
  const socket = { remoteAddress: "10.0.0.1" };
  const requests = [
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

  for (const [name, headers] of requests) {
    const request = { headers, socket };
    test(name, async ({ bench }) => {
      await bench("forwarded", () => {
        forwarded(request);
      }).run();
    });
  }
});
