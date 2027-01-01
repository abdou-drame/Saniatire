import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StructureMark } from "@/components/brand/structure-mark";
import { structureInitials } from "@/lib/structure-identity";

describe("StructureMark", () => {
  it("affiche le logo de la structure", () => {
    const { container } = render(<StructureMark name="Clinique Les Palmiers" logoPath="logos/a.png" />);
    expect(container.querySelector("img")?.getAttribute("src")).toMatch(/\/storage\/logos\/a\.png$/);
  });

  it("passe aux initiales si le logo ne se charge pas, puis accepte un nouveau logo", () => {
    const { container, rerender } = render(<StructureMark name="Clinique Aube Claire" logoPath="logos/a.png" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container).toHaveTextContent("AC");
    rerender(<StructureMark name="Clinique Aube Claire" logoPath="logos/b.png" />);
    expect(container.querySelector("img")?.getAttribute("src")).toMatch(/b\.png$/);
  });

  it("affiche les initiales sans logo", () => {
    const { container } = render(<StructureMark name="Clinique Aube Claire" logoPath={null} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("AC");
  });
});

describe("structureInitials", () => {
  it.each([
    ["Clinique Les Palmiers", "P"],
    ["Centre de Santé", "CD"],
    ["Hôpital L'Étoile du Nord", "ÉN"],
    ["   ", ""],
  ])("%s → %s", (name, expected) => expect(structureInitials(name)).toBe(expected));
});
