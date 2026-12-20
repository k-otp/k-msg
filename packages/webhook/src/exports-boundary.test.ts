import { describe, expect, test } from "bun:test";

describe("webhook export boundaries", () => {
  test("root exports runtime symbols only", async () => {
    const root = await import("./index.js");

    expect(typeof root.WebhookRuntimeService).toBe("function");
    expect(typeof root.createInMemoryWebhookPersistence).toBe("function");
    expect(typeof root.WebhookEndpointConflictError).toBe("function");

    expect("BatchDispatcher" in root).toBe(false);
    expect("LoadBalancer" in root).toBe(false);
    expect("QueueManager" in root).toBe(false);
    expect("EndpointManager" in root).toBe(false);
    expect("DeliveryStore" in root).toBe(false);
    expect("EventStore" in root).toBe(false);
    expect("MockHttpClient" in root).toBe(false);
  });

  test("toolkit subpath exports advanced symbols", async () => {
    const toolkit = await import("./toolkit/index.js");

    expect(typeof toolkit.LoadBalancer).toBe("function");
    expect(typeof toolkit.QueueManager).toBe("function");
    expect(typeof toolkit.EndpointManager).toBe("function");
    expect(typeof toolkit.DeliveryStore).toBe("function");
    expect(typeof toolkit.EventStore).toBe("function");
    expect(typeof toolkit.MockHttpClient).toBe("function");
  });

  // BatchDispatcher never sent a request: it reported simulated deliveries.
  // WebhookRuntimeService.emit() and WebhookDispatcher deliver for real.
  test("toolkit leaves out the simulated BatchDispatcher", async () => {
    const toolkit = await import("./toolkit/index.js");

    expect("BatchDispatcher" in toolkit).toBe(false);
    expect(typeof toolkit.WebhookDispatcher).toBe("function");
  });

  test("cloudflare adapter subpath exports persistence factory", async () => {
    const cloudflare = await import("./adapters/cloudflare/index.js");

    expect(typeof cloudflare.createD1WebhookPersistence).toBe("function");
    expect(typeof cloudflare.buildWebhookSchemaSql).toBe("function");
    expect(typeof cloudflare.initializeWebhookSchema).toBe("function");
  });
});
