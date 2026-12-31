import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrescribeLabOrderDialog } from "@/components/laboratoire/prescribe-lab-order-dialog";
import { api } from "@/lib/api";

vi.mock("@/lib/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/hooks/use-site-selection", () => ({
  useSiteSelection: () => ({ siteId: 5, setSiteId: vi.fn(), options: [], isLoading: false, needsManualSelection: false }),
}));

const mockedGet = vi.mocked(api.get);
const mockedPost = vi.mocked(api.post);

function setup(catalog: unknown[]) {
  mockedGet.mockImplementation(async (url: string) => {
    if (url === "/service-catalog") return { data: { data: catalog } };
    if (url === "/loinc-codes") return { data: { data: [{ id: 3, code: "718-7", label: "Hémoglobine" }] } };
    throw new Error(`Unexpected GET ${url}`);
  });
  mockedPost.mockResolvedValue({ data: { data: { id: 1 } } });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PrescribeLabOrderDialog open onOpenChange={() => {}} patientId={11} fixedSiteId={5} practitionerId={63} />
    </QueryClientProvider>,
  );
}

describe("PrescribeLabOrderDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("propose la grille de la structure et envoie le tarif choisi", async () => {
    setup([
      { id: 7, libelle: "Glycémie à jeun", prix_unitaire: "350.00" },
      { id: 8, libelle: "NFS", prix_unitaire: "600.00" },
    ]);
    expect(await screen.findByText("NFS")).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText(/Rechercher une analyse/), "glycemie");
    await waitFor(() => expect(screen.queryByText("NFS")).not.toBeInTheDocument());
    await userEvent.click(screen.getByText("Glycémie à jeun"));
    await userEvent.click(screen.getByRole("button", { name: "Créer la demande" }));
    await waitFor(() =>
      expect(mockedPost).toHaveBeenCalledWith("/lab-orders", expect.objectContaining({ items: [{ service_tariff_id: 7 }] })),
    );
  });

  it("garde la recherche LOINC si la structure n'a pas de grille détaillée", async () => {
    setup([]);
    await userEvent.type(screen.getByPlaceholderText(/Rechercher une analyse/), "hemo");
    await userEvent.click(await screen.findByText("Hémoglobine"));
    await userEvent.click(screen.getByRole("button", { name: "Créer la demande" }));
    await waitFor(() =>
      expect(mockedPost).toHaveBeenCalledWith("/lab-orders", expect.objectContaining({ items: [{ loinc_code_id: 3 }] })),
    );
  });
});
