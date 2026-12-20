interface Pricing {
  cap: number;
  threshold: number;
  fee: number;
}
interface Quote {
  gross: number;
  discount: number;
  net: number;
  shipping: number;
  total: number;
  allowed: boolean;
}
interface Example {
  q: number[];
  m: number;
  out: Quote;
}
interface Report {
  count: number;
  approved: boolean;
  results: {
    label: string;
    status: "PASS" | "FAIL" | "UNKNOWN";
    failures: number;
    applicable: number;
    example: Example | null;
  }[];
}
interface Metadata {
  catalog: [string, number][];
  labels: string[];
  faults: string[];
  standard: Pricing;
  original: boolean[];
}
interface Api extends WebAssembly.Exports {
  memory: WebAssembly.Memory;
  reserve: (length: number) => number;
  execute: () => number;
  size: () => number;
}
function makeEngine(bytes: Uint8Array<ArrayBuffer>) {
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes))
    .exports as Api;
  const encoder = new TextEncoder(),
    decoder = new TextDecoder();
  function call<T>(request: object): T {
    const input = encoder.encode(JSON.stringify(request));
    const offset = wasm.reserve(input.length);
    new Uint8Array(wasm.memory.buffer, offset, input.length).set(input);
    const start = wasm.execute();
    const result: { Ok: T } | { Err: string } = JSON.parse(
      decoder.decode(new Uint8Array(wasm.memory.buffer, start, wasm.size())),
    );
    if ("Err" in result) throw new TypeError(result.Err);
    return result.Ok;
  }
  const meta = call<Metadata>({ action: "metadata" });
  return {
    ...meta,
    call,
    checkout(q: number[], m: number, contract: Pricing, bugs: boolean[]) {
      return call<Quote>({
        action: "checkout",
        candidate: { contract, bugs },
        q,
        m,
      });
    },
    verify(contract = meta.standard, bugs = meta.original) {
      return call<Report>({ action: "verify", candidate: { contract, bugs } });
    },
  };
}
declare const module: { exports: unknown };
if (typeof module !== "undefined") module.exports = makeEngine;
