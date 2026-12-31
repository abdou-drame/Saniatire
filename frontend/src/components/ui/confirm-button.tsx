import { LoaderCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export interface ConfirmButtonProps extends Omit<ButtonProps, "onClick" | "title"> {
  title: string;
  description: string;
  confirmLabel: string;
  isPending?: boolean;
  onConfirm: () => void;
  children: ReactNode;
}

/** Bouton d'une action difficile à défaire : rien n'est envoyé avant la confirmation. */
export function ConfirmButton({
  title,
  description,
  confirmLabel,
  isPending = false,
  onConfirm,
  disabled,
  children,
  ...buttonProps
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    // Le portail React laisse remonter les clics : sans cet arrêt, confirmer
    // depuis une ligne de tableau ouvrirait aussi le détail de la ligne.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <Button {...buttonProps} disabled={disabled || isPending} onClick={() => setOpen(true)}>
        {isPending && <LoaderCircle size={14} className="animate-spin" />}
        {children}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel="Retour"
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </span>
  );
}
