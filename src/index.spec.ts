import { once } from "node:events";
import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { forwarded } from "./index.js";

describe("forwarded(req)", () => {
  const socket = { remoteAddress: "127.0.0.1" };

  it("requires a request", () => {
    // @ts-expect-error Check the runtime error for JavaScript callers.
    expect(() => forwarded()).toThrow(/argument req.*required/);
  });

  it("returns the socket address when there is no header", () => {
    expect(forwarded({ headers: {}, socket })).toEqual(["127.0.0.1"]);
  });

  it.each([
    ["returns entries in reverse order", "10.0.0.2, 10.0.0.1"],
    ["skips blank entries", "10.0.0.2,, 10.0.0.1"],
    ["trims spaces", " 10.0.0.2 ,  , 10.0.0.1 "],
    ["trims tabs", "\t10.0.0.2\t,\t10.0.0.1\t"],
  ])("%s", (_description, header) => {
    expect(
      forwarded({ headers: { "x-forwarded-for": header }, socket }),
    ).toEqual(["127.0.0.1", "10.0.0.1", "10.0.0.2"]);
  });

  it("keeps the first slot when the socket has no remote address", () => {
    expect(
      forwarded({
        headers: { "x-forwarded-for": "10.0.0.1" },
        socket: {},
      }),
    ).toEqual([undefined, "10.0.0.1"]);
  });

  it("accepts a Node.js IncomingMessage", async () => {
    const server = createServer((req, res) => {
      res.end(JSON.stringify(forwarded(req)));
    });

    server.listen(0, "127.0.0.1");
    await once(server, "listening");

    try {
      const address = server.address();
      if (!address || typeof address === "string") {
        throw new Error("Expected a TCP address");
      }
      const response = await fetch(`http://127.0.0.1:${address.port}`, {
        headers: { "X-Forwarded-For": "10.0.0.2, 10.0.0.1" },
      });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([
        "127.0.0.1",
        "10.0.0.1",
        "10.0.0.2",
      ]);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
