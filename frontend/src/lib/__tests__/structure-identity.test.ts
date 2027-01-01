import { describe, expect, it } from "vitest";
import { structureInitials } from "@/lib/structure-identity";

describe("structureInitials", () => {
  it.each([
    ["Clinique Aube Claire", "AC"],
    ["Clinique Les Palmiers", "P"],
    ["Centre de Santé", "CD"],
    ["Hôpital L'Étoile du Nord", "ÉN"],
    ["   ", ""],
  ])("%s → %s", (name, expected) => expect(structureInitials(name)).toBe(expected));
});
