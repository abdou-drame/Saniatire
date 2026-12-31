import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DetailDialog } from "@/components/ui/detail-dialog";

describe("DetailDialog", () => {
  it("affiche le détail dans une fenêtre et se ferme par le bouton ou Échap", async () => {
    const onClose = vi.fn();
    render(
      <DetailDialog open onClose={onClose} title="Produit" actions={<button type="button">Nouveau lot</button>}>
        <p>Contenu</p>
      </DetailDialog>,
    );

    expect(screen.getByRole("dialog", { name: "Produit" })).toHaveTextContent("Contenu");
    expect(screen.getByRole("button", { name: "Nouveau lot" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Fermer" }));
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("ne se ferme pas au clic à côté, pour ne pas perdre une saisie en cours", async () => {
    const onClose = vi.fn();
    render(
      <DetailDialog open onClose={onClose} title="Demande d'analyses">
        <input aria-label="Valeur" />
      </DetailDialog>,
    );

    const overlay = document.querySelector<HTMLElement>("[data-state=open]:not([role=dialog])");
    await userEvent.click(overlay!, { pointerEventsCheck: 0 });
    expect(onClose).not.toHaveBeenCalled();
  });
});
