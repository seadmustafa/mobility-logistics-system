import i18n from "@admin/i18n/config";
import { classifyInput } from "@admin/features/checkin/useCheckIn";
import { canOfferCancellation } from "@admin/features/reservations/mappers";
import { inDepartureWindow } from "@admin/features/journeys/mappers";
import { ApiError } from "@admin/services/api/ApiError";
import { errorMessage } from "@admin/utils/errors";
import { durationParts, formatCurrency } from "@admin/utils/format";
import { USERS, makeReservation } from "@admin/test/fixtures";

describe("formatting", () => {
  it("formats currency from the API currency code and the active locale", () => {
    expect(formatCurrency(45, "EUR", "en")).toBe("€45.00");
    expect(formatCurrency(45, "ALL", "en")).toContain("ALL");
    expect(formatCurrency(45, "EUR", "it")).toMatch(/45,00\s?€/);
  });

  it("computes durations", () => {
    expect(durationParts("2026-10-15T06:30:00Z", "2026-10-15T17:45:00Z")).toEqual({
      hours: 11,
      minutes: 15,
    });
  });

  it("filters by departure window in local time", () => {
    const local = new Date();
    local.setHours(8, 0, 0, 0);
    expect(inDepartureWindow(local.toISOString(), "morning")).toBe(true);
    expect(inDepartureWindow(local.toISOString(), "evening")).toBe(false);
  });
});

describe("errors", () => {
  it("maps backend codes to localized messages and falls back to the backend text", () => {
    expect(errorMessage(new ApiError(409, "SEAT_ALREADY_RESERVED", "x"), i18n.t)).toMatch(
      /just reserved by another customer/,
    );
    expect(errorMessage(new ApiError(400, "SOME_NEW_CODE", "Backend text"), i18n.t)).toBe(
      "Backend text",
    );
    expect(errorMessage(new Error("boom"), i18n.t)).toBe("Something went wrong. Please try again.");
  });
});

describe("check-in input", () => {
  it("recognises reservation numbers, ticket numbers and QR payloads", () => {
    expect(classifyInput(" res-20261001-000001 ")).toEqual({
      kind: "reservation",
      value: "RES-20261001-000001",
    });
    expect(classifyInput("tkt-20261001-000001")).toEqual({
      kind: "ticket",
      value: "TKT-20261001-000001",
    });
    expect(classifyInput("TKT-20261001-000001.AbC_d-9")).toEqual({
      kind: "qr",
      value: "TKT-20261001-000001.AbC_d-9",
    });
  });
});

describe("cancellation offer (UX hint only)", () => {
  it("is offered to the owner of an active upcoming reservation", () => {
    expect(canOfferCancellation(makeReservation(), USERS.USER)).toBe(true);
  });
  it("is not offered for cancelled reservations or to other customers", () => {
    expect(canOfferCancellation(makeReservation({ status: "CANCELLED" }), USERS.USER)).toBe(false);
    expect(canOfferCancellation(makeReservation({ userId: "someone-else" }), USERS.USER)).toBe(
      false,
    );
  });
  it("is offered to staff with RESERVATION_CANCEL", () => {
    expect(
      canOfferCancellation(makeReservation({ userId: "someone-else" }), USERS.STORE_MANAGER),
    ).toBe(true);
  });
});
