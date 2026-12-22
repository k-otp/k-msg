import { describe, expect, test } from "bun:test";

describe("provider export boundaries", () => {
  test("root export is runtime-neutral", async () => {
    const root = await import("./index.js");

    expect("SolapiProvider" in root).toBe(false);
    expect(typeof root.AligoProvider).toBe("function");
    expect(typeof root.IWINVProvider).toBe("function");
    expect(typeof root.NhnProvider).toBe("function");
    expect(typeof root.providerCliMetadata).toBe("object");
    expect(root.providerCliMetadata.solapi.label).toBe("SOLAPI");
  });

  test("solapi subpath exports solapi symbols", async () => {
    const solapi = await import("./solapi/index.js");

    expect(typeof solapi.SolapiProvider).toBe("function");
  });

  test("nhn subpath exports nhn symbols", async () => {
    const nhn = await import("./nhn/index.js");

    expect(typeof nhn.NhnProvider).toBe("function");
  });

  test("aligo subpath exports aligo symbols", async () => {
    const aligo = await import("./aligo/index.js");

    expect(typeof aligo.AligoProvider).toBe("function");
  });
});
