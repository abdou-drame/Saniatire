/** Lecture d'un CSV « ; » ou « , » (export Excel), guillemets compris. */
export function parseCsv(text: string): string[][] {
  const content = text.replace(/^\uFEFF/, "");
  const firstLine = content.split(/\r?\n/, 1)[0] ?? "";
  const separator = firstLine.includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quoted) {
      if (char === '"' && content[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  row.push(cell);
  rows.push(row);

  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

export interface ImportColumn {
  key: string;
  label: string;
  required?: boolean;
  type?: "price";
  /** Valeurs acceptées telles quelles par le serveur. */
  options?: readonly string[];
}

export interface ImportResult {
  lignes: Record<string, string | number>[];
  erreurs: string[];
}

/** Associe les colonnes par leur nom d'en-tête et signale chaque ligne invalide. */
export function readImport(text: string, columns: ImportColumn[]): ImportResult {
  const [header = [], ...rows] = parseCsv(text);
  const names = header.map((h) => h.toLowerCase());
  const missing = columns.filter((c) => c.required && !names.includes(c.key));
  if (missing.length > 0) {
    return { lignes: [], erreurs: [`Colonnes manquantes : ${missing.map((c) => c.key).join(", ")}.`] };
  }

  const erreurs: string[] = [];
  const lignes = rows.map((row, index) => {
    const ligne: Record<string, string | number> = {};
    for (const column of columns) {
      const raw = row[names.indexOf(column.key)] ?? "";
      const where = `Ligne ${index + 2}, « ${column.label} »`;
      if (raw === "") {
        if (column.required) erreurs.push(`${where} : valeur manquante.`);
      } else if (column.type === "price") {
        // Entiers uniquement : « 1.200 » voudrait dire 1 200 pour l'un et 1,2 pour l'autre.
        if (/^\d+$/.test(raw)) ligne[column.key] = Number(raw);
        else erreurs.push(`${where} : « ${raw} » n'est pas un montant entier (ex. 1200).`);
      } else if (column.options && !column.options.includes(raw)) {
        erreurs.push(`${where} : « ${raw} » doit être ${column.options.join(", ")}.`);
      } else ligne[column.key] = raw;
    }
    return ligne;
  });

  if (rows.length === 0) erreurs.push("Le fichier ne contient aucune ligne.");
  return { lignes, erreurs };
}
