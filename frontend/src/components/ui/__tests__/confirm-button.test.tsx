import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ConfirmButton } from "@/components/ui/confirm-button";

it("n'agit qu'après confirmation, sans déclencher le clic de la ligne", async () => {
  const onConfirm = vi.fn();
  const onRowClick = vi.fn();
  render(
    <div onClick={onRowClick}>
      <ConfirmButton title="Annuler la facture ?" description="Définitif." confirmLabel="Annuler la facture" onConfirm={onConfirm}>
        Annuler
      </ConfirmButton>
    </div>,
  );

  await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
  expect(onConfirm).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Retour" }));
  expect(onConfirm).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
  await userEvent.click(screen.getByRole("button", { name: "Annuler la facture" }));
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onRowClick).not.toHaveBeenCalled();
});
