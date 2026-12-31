import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export interface DetailDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Boutons propres à l'élément affiché, à côté du titre. */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Détail d'une ligne de liste, au-dessus de la page : la liste garde sa
 * position. En-tête fixe, plein écran sur téléphone.
 *
 * Un clic à côté ne ferme pas : plusieurs détails contiennent une saisie
 * (résultat d'analyse, compte rendu) qui serait perdue.
 */
export function DetailDialog({ open, onClose, title, actions, children }: DetailDialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => event.preventDefault()}
          className="fixed inset-0 z-50 flex flex-col bg-surface shadow-lg focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[calc(100%-3rem)] sm:max-w-4xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:overflow-hidden sm:rounded-lg sm:border sm:border-border"
        >
          <header className="flex shrink-0 items-start gap-3 border-b border-border px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <DialogPrimitive.Title className="py-1 font-heading text-base font-semibold text-text">
                {title}
              </DialogPrimitive.Title>
              {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
            <DialogPrimitive.Close
              aria-label="Fermer"
              className="shrink-0 rounded-md p-2 text-text-muted hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X size={18} />
            </DialogPrimitive.Close>
          </header>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
