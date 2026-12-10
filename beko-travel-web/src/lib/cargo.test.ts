import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CARGO_RATE_PER_KG, cargoLineBetween, cargoLineOf, cargoPrice } from "./cargo";

const yml = readFileSync(
  resolve(__dirname, "../../../bus-reservation-backend/src/main/resources/application.yml"),
  "utf8",
);

describe("cargo pricing", () => {
  it("uses the backend's rates", () => {
    const block = yml.slice(yml.indexOf("cargo-rate-per-kg:"));
    const rate = (line: string) =>
      Number(new RegExp(`\\n\\s+${line}:\\s*([0-9.]+)`).exec(block)?.[1]);
    expect(rate("IT")).toBe(CARGO_RATE_PER_KG.IT);
    expect(rate("FR")).toBe(CARGO_RATE_PER_KG.FR);
  });

  it("prices by the kilo on the Italy and France lines", () => {
    expect(cargoLineOf("ch")).toBe("FR");
    expect(cargoLineBetween("AL", "IT")).toBe("IT");
    expect(cargoLineBetween("AL", "AL")).toBeNull();
    expect(cargoPrice("FR", 12.5)).toBe(25);
    expect(cargoPrice("IT", 20)).toBe(30);
    expect(cargoPrice(null, 3)).toBeNull();
    expect(cargoPrice(null, 0)).toBe(0);
  });
});
