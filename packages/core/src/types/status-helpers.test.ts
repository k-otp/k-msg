import { describe, expect, test } from "bun:test";
import {
  getPollableStatuses,
  isKMsgDeliveryStatus,
  isKMsgMessageType,
  isKMsgTerminalStatus,
  isPollableDeliveryStatus,
  isTerminalDeliveryStatus,
  KMSG_DELIVERY_STATUSES,
  KMSG_MESSAGE_TYPES,
  KMSG_POLLABLE_STATUSES,
  KMSG_TERMINAL_STATUSES,
  resolveFailedPrimaryDeliveryStatus,
} from "./index.js";

describe("k-msg status/message helpers", () => {
  test("exports canonical message and delivery constants", () => {
    expect(KMSG_MESSAGE_TYPES).toContain("ALIMTALK");
    expect(KMSG_MESSAGE_TYPES).toContain("RCS_LTPL");
    expect(KMSG_DELIVERY_STATUSES).toEqual([
      "PENDING",
      "SENT",
      "DELIVERED",
      "FAILED",
      "CANCELLED",
      "UNKNOWN",
    ]);
  });

  test("guards validate known values", () => {
    expect(isKMsgMessageType("SMS")).toBe(true);
    expect(isKMsgMessageType("WHATSAPP")).toBe(false);
    expect(isKMsgDeliveryStatus("FAILED")).toBe(true);
    expect(isKMsgDeliveryStatus("DONE")).toBe(false);
    expect(isKMsgTerminalStatus("FAILED")).toBe(true);
    expect(isKMsgTerminalStatus("PENDING")).toBe(false);
  });

  test("terminal and pollable helper sets stay consistent", () => {
    expect(KMSG_TERMINAL_STATUSES).toEqual([
      "DELIVERED",
      "FAILED",
      "CANCELLED",
      "UNKNOWN",
    ]);
    expect(KMSG_POLLABLE_STATUSES).toEqual(["PENDING", "SENT"]);
    expect(getPollableStatuses()).toEqual(KMSG_POLLABLE_STATUSES);

    expect(isTerminalDeliveryStatus("DELIVERED")).toBe(true);
    expect(isTerminalDeliveryStatus("PENDING")).toBe(false);
    expect(isPollableDeliveryStatus("PENDING")).toBe(true);
    expect(isPollableDeliveryStatus("FAILED")).toBe(false);
  });

  test("settles a failed primary send by its fallback, then by the grace window", () => {
    const failedAt = new Date("2030-01-01T00:00:00.000Z");
    const now = new Date(failedAt.getTime() + 60_000);
    expect(
      resolveFailedPrimaryDeliveryStatus({
        fallback: { status: "DELIVERED", statusCode: "OK" },
        failedAt,
        graceMs: 600_000,
        now,
      }),
    ).toBe("DELIVERED");
    expect(
      resolveFailedPrimaryDeliveryStatus({
        fallback: { status: "FAILED", statusCode: "SMS_20" },
        failedAt,
        graceMs: 600_000,
        now,
      }),
    ).toBe("FAILED");
    expect(
      resolveFailedPrimaryDeliveryStatus({ failedAt, graceMs: 600_000, now }),
    ).toBe("PENDING");
    expect(
      resolveFailedPrimaryDeliveryStatus({
        failedAt,
        graceMs: 60_000,
        now,
      }),
    ).toBe("FAILED");
    expect(resolveFailedPrimaryDeliveryStatus({ failedAt, now })).toBe(
      "FAILED",
    );
    expect(resolveFailedPrimaryDeliveryStatus({ graceMs: 600_000, now })).toBe(
      "FAILED",
    );
  });
});
