import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ProductDialog } from "@/components/pharmacie/product-dialog";
import { api } from "@/lib/api";
import type { Product } from "@/types/api";

vi.mock("@/lib/api", () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));

it("modifie un produit existant et efface un prix vidé", async () => {
  vi.mocked(api.patch).mockResolvedValue({ data: { data: { id: 7 } } });
  const onOpenChange = vi.fn();
  const product = {
    id: 7, nom_commercial: "Produit test", dci: "À préciser", forme_galenique: "Comprimé",
    dosage: null, categorie: "medicament", unite_vente: "Boîte", prix_vente_unitaire: 100,
  } as Product;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProductDialog open onOpenChange={onOpenChange} product={product} />
    </QueryClientProvider>,
  );

  const dci = screen.getByLabelText("DCI");
  expect(dci).toHaveValue("À préciser");
  await userEvent.clear(dci);
  await userEvent.type(dci, "Paracétamol");
  await userEvent.clear(screen.getByLabelText(/Prix de vente/));
  await userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  expect(api.patch).toHaveBeenCalledWith(
    "/products/7",
    expect.objectContaining({ dci: "Paracétamol", prix_vente_unitaire: null, dosage: null }),
  );
  expect(api.post).not.toHaveBeenCalled();
});
