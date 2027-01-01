import { describe, expect, it } from "vitest";
import { formatFcfa, formatMontant } from "@/lib/format";

const plain = (value: string) => value.replace(/\s/g, " ");

describe("formatMontant", () => {
  it("writes the currency after the amount, whether the API sends a number or a string", () => {
    expect(plain(formatMontant(1250000))).toBe("1 250 000 FCFA");
    expect(plain(formatMontant("15000.00"))).toBe("15 000 FCFA");
    expect(plain(formatMontant(-500))).toBe("-500 FCFA");
  });

  it("keeps decimals that formatFcfa rounds away", () => {
    expect(plain(formatMontant("1250.75"))).toBe("1 250,75 FCFA");
    expect(plain(formatFcfa(1250.75))).toBe("1 251 FCFA");
  });

  it("never lets the currency wrap onto its own line", () => {
    expect(formatMontant(100)).toBe("100\u00a0FCFA");
  });
});
