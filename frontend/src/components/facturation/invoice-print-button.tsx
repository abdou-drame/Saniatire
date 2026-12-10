import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useStructure } from "@/hooks/use-structure";
import { findTemplate, printInvoice } from "@/components/facturation/invoice-templates/template-registry";
import type { Invoice } from "@/types/api";

interface InvoicePrintButtonProps {
  invoice: Invoice;
}

export function InvoicePrintButton({ invoice }: InvoicePrintButtonProps) {
  const { user } = useAuth();
  const structureQuery = useStructure();
  const structure = structureQuery.data;

  if (!structure) return null;

  const template = findTemplate(structure);
  if (!template) return null;

  const printedBy = user ? `${user.first_name} ${user.last_name}` : "Inconnu";

  function handlePrint() {
    if (!structure) return;
    printInvoice(invoice, structure, printedBy);
  }

  return (
    <Button size="sm" variant="secondary" onClick={handlePrint}>
      <Printer size={14} />
      Imprimer
    </Button>
  );
}
