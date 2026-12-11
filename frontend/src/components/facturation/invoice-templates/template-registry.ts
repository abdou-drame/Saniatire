import type { Invoice, Structure } from '@/types/api';
import { isMed24Structure } from './med24-config';
import { generateMed24Html } from './med24-html';

export interface InvoicePrintData {
  invoice: Invoice;
  structure: Structure;
  printedBy: string;
}

export interface InvoiceTemplate {
  id: string;
  matches: (code: string, tradeName: string | null, legalName: string) => boolean;
  generate: (data: InvoicePrintData) => string;
}

const TEMPLATES: InvoiceTemplate[] = [
  {
    id: 'med24',
    matches: (code, tradeName, legalName) =>
      isMed24Structure(code, tradeName ?? legalName),
    generate: generateMed24Html,
  },
];

// Template par défaut : toute structure qui n'a pas de template spécifique
// utilise le même générateur (il est déjà générique — logo, nom, coords
// viennent tous du profil de la structure).
const DEFAULT_TEMPLATE: InvoiceTemplate = {
  id: 'generic',
  matches: () => true,
  generate: generateMed24Html,
};

export function findTemplate(structure: Structure): InvoiceTemplate {
  return (
    TEMPLATES.find((t) =>
      t.matches(structure.code, structure.trade_name, structure.legal_name),
    ) ?? DEFAULT_TEMPLATE
  );
}

export function printInvoice(
  invoice: Invoice,
  structure: Structure,
  printedBy: string,
): boolean {
  const template = findTemplate(structure);
  if (!template) return false;

  const html = template.generate({
    invoice,
    structure,
    printedBy,
  });

  const win = window.open('', '_blank', 'width=900,height=1200');
  if (!win) return false;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  // Petit délai pour que les images se chargent avant l'impression.
  setTimeout(() => win.print(), 600);
  return true;
}
