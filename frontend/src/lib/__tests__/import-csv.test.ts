import { describe, expect, it } from "vitest";
import { parseCsv, readImport, type ImportColumn } from "@/lib/import-csv";

const columns: ImportColumn[] = [
  { key: "libelle", label: "Libellé", required: true },
  { key: "prix", label: "Prix", required: true, type: "price" },
  { key: "code", label: "Code" },
];

describe("import CSV", () => {
  it("lit un export Excel : BOM, point-virgule, guillemets et lignes vides", () => {
    expect(parseCsv('\uFEFFa;b\r\n"x;y";"dit ""z"""\r\n;\r\n')).toEqual([["a", "b"], ["x;y", 'dit "z"']]);
  });

  it("associe les colonnes par nom, dans n'importe quel ordre", () => {
    expect(readImport("Prix;Libelle\n600;NFS", columns)).toEqual({ lignes: [{ libelle: "NFS", prix: 600 }], erreurs: [] });
  });

  it("refuse un prix ambigu, une valeur manquante et une colonne absente", () => {
    expect(readImport("libelle;prix\nNFS;1.200\n;100", columns).erreurs).toHaveLength(2);
    expect(readImport("libelle\nNFS", columns).erreurs[0]).toContain("prix");
    expect(readImport("libelle;prix", columns).erreurs).toHaveLength(1);
  });
});
