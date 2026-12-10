import type { AuthenticatedUser, Invoice, Structure } from '@/types/api';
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

export function findTemplate(structure: Structure): InvoiceTemplate | null {
  return (
    TEMPLATES.find((t) =>
      t.matches(structure.code, structure.trade_name, structure.legal_name),
    ) ?? null
  );
}

export function printInvoice(
  invoice: Invoice,
  structure: Structure,
  user: AuthenticatedUser,
): boolean {
  const template = findTemplate(structure);
  if (!template) return false;

  const html = template.generate({
    invoice,
    structure,
    printedBy: `${user.first_name} ${user.last_name}`,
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
