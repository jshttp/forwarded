import { once } from "node:events";
import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import {
  forwardedFor,
  parseForwarded,
  parseForwardedParameter,
  parseXForwardedFor,
} from "./index.js";

describe("forwardedFor(headers, strategy)", () => {
  it("requires headers", () => {
    // @ts-expect-error Check the runtime error for JavaScript callers.
    expect(() => forwardedFor()).toThrow(TypeError);
  });

  it("returns an empty array when X-Forwarded-For is missing", () => {
    expect(forwardedFor({ forwarded: "for=10.0.0.1" })).toEqual([]);
  });

  it("combines repeated X-Forwarded-For field values in order", () => {
    expect(
      forwardedFor({
        "x-forwarded-for": ["192.0.2.43, 198.51.100.17", "203.0.113.60"],
      }),
    ).toEqual(["192.0.2.43", "198.51.100.17", "203.0.113.60"]);
  });

  it("selects either header explicitly", () => {
    const headers = {
      "x-forwarded-for": "192.0.2.43",
      forwarded: 'for="[2001:db8::17]:4711"',
    };
    expect(forwardedFor(headers, "x-forwarded-for")).toEqual(["192.0.2.43"]);
    expect(forwardedFor(headers, "forwarded")).toEqual(["[2001:db8::17]:4711"]);
  });

  it("rejects an unsupported strategy even when the header exists", () => {
    expect(() =>
      // @ts-expect-error Check the runtime error for JavaScript callers.
      forwardedFor({ "x-real-ip": "192.0.2.43" }, "x-real-ip"),
    ).toThrow(TypeError);
  });

  it("returns an empty array when Forwarded is missing", () => {
    expect(
      forwardedFor({ "x-forwarded-for": "192.0.2.43" }, "forwarded"),
    ).toEqual([]);
  });

  it("preserves hop positions across repeated Forwarded field values", () => {
    expect(
      forwardedFor(
        { forwarded: ["for=192.0.2.43, proto=https", "for=198.51.100.17"] },
        "forwarded",
      ),
    ).toEqual(["192.0.2.43", "", "198.51.100.17"]);
  });

  it.each([
    ['host="a,b;c";For="one\\q";for=other, for=two', ["oneq", "two"]],
    ['for="";FOR=other, for=two', ["", "two"]],
    ['for=one;ext="unterminated, for=two', ["one"]],
    ['for="unterminated, for=two', [""]],
  ])("collects for values from %j", (forwarded, expected) => {
    expect(forwardedFor({ forwarded }, "forwarded")).toEqual(expected);
  });

  it.each([
    ["returns entries in header order", "10.0.0.2, 10.0.0.1"],
    ["skips blank entries", "10.0.0.2,, 10.0.0.1"],
    ["trims spaces", " 10.0.0.2 ,  , 10.0.0.1 "],
    ["trims tabs", "\t10.0.0.2\t,\t10.0.0.1\t"],
  ])("%s", (_description, header) => {
    expect(forwardedFor({ "x-forwarded-for": header })).toEqual([
      "10.0.0.2",
      "10.0.0.1",
    ]);
  });

  it("accepts Node.js request headers", async () => {
    const server = createServer((req, res) => {
      res.end(JSON.stringify(forwardedFor(req.headers)));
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
      expect(await response.json()).toEqual(["10.0.0.2", "10.0.0.1"]);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});

describe("parseXForwardedFor(header)", () => {
  it("returns addresses in header order, skipping blank entries", () => {
    expect(parseXForwardedFor(" 192.0.2.43,\t, 198.51.100.17\t")).toEqual([
      "192.0.2.43",
      "198.51.100.17",
    ]);
  });

  it("returns an empty array for an empty header", () => {
    expect(parseXForwardedFor("")).toEqual([]);
  });
});

describe("parseForwardedParameter(header, name)", () => {
  it.each([
    ["HOST", ["example.com", "", ""]],
    ["ext", ["", "a,b", ""]],
    ["proto", ["", "", "https"]],
    ["missing", ["", "", ""]],
  ])("selects the %j parameter from each element", (name, expected) => {
    expect(
      parseForwardedParameter(
        'host=example.com;Host=other.example, EXT="a,b", proto=https',
        name,
      ),
    ).toEqual(expected);
  });
});

describe("parseForwarded(header)", () => {
  it("preserves wire order and elements without a for parameter", () => {
    expect(
      parseForwarded(
        'For=192.0.2.43;PROTO=https, host=Example.com, for="[2001:db8::17]:4711";by=_proxy, for=unknown',
      ),
    ).toEqual([
      { for: "192.0.2.43", proto: "https" },
      { host: "Example.com" },
      { for: "[2001:db8::17]:4711", by: "_proxy" },
      { for: "unknown" },
    ]);
  });

  it("handles optional whitespace and empty comma-separated entries", () => {
    expect(parseForwarded("\t, for=_client \t,,\t for=_proxy, \t")).toEqual([
      { for: "_client" },
      { for: "_proxy" },
    ]);
  });

  it("accepts omitted pairs at semicolons", () => {
    expect(parseForwarded(";for=_client;;proto=https;,;,for=_proxy")).toEqual([
      { for: "_client", proto: "https" },
      {},
      { for: "_proxy" },
    ]);
  });

  it("decodes quoted extension values with delimiters and escapes", () => {
    expect(
      parseForwarded('EXT="a,b;c=d\\"\\\\\\q";empty="";text="é\t\\é"'),
    ).toEqual([{ ext: 'a,b;c=d"\\q', empty: "", text: "é\té" }]);
  });

  it("stores extension names as own properties", () => {
    const [element] = parseForwarded("__proto__=a;constructor=b");
    expect(Object.entries(element)).toEqual([
      ["__proto__", "a"],
      ["constructor", "b"],
    ]);
  });

  it.each(["", " \t", ", ,"])("returns no elements for %j", (header) => {
    expect(parseForwarded(header)).toEqual([]);
  });

  it.each([
    [
      "For \t= \t_client ; proto \t= HTTPS \t",
      [{ for: "_client", proto: "HTTPS" }],
    ],
    [
      "for=[2001:db8::17]:4711;by=_proxy:443",
      [{ for: "[2001:db8::17]:4711", by: "_proxy:443" }],
    ],
    ["for=;FOR=_proxy,for=_other", [{ for: "" }, { for: "_other" }]],
    ['ext="one";EXT="two,;";proto=https', [{ ext: "one", proto: "https" }]],
    [
      "invalid;for=unknown, invalid, for=_proxy;trailing",
      [{ for: "unknown" }, {}, { for: "_proxy" }],
    ],
    [
      'ext="value"junk;proto=https,for=_proxy',
      [{ ext: "value", proto: "https" }, { for: "_proxy" }],
    ],
    [
      'ext = ""="junk;for=_client,proto=https',
      [{ ext: "", for: "_client" }, { proto: "https" }],
    ],
    ['foo bar=a"b=c d \t;FÖÖ=Ā', [{ "foo bar": 'a"b=c d', föö: "Ā" }]],
    ["=value", [{ "": "value" }]],
    ['for=_client;ext="unterminated, for=_proxy', [{ for: "_client" }]],
    ['ext="dangling\\', [{}]],
  ])("recovers parameters from %j", (header, expected) => {
    expect(parseForwarded(header)).toEqual(expected);
  });
});

it.each([[undefined], [null], [["for=_client"]]] as const)(
  "rejects non-string parser input %j",
  (header) => {
    // @ts-expect-error Check the runtime error for JavaScript callers.
    expect(() => parseForwarded(header)).toThrow(TypeError);
    // @ts-expect-error Check the runtime error for JavaScript callers.
    expect(() => parseXForwardedFor(header)).toThrow(TypeError);
  },
);
