import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarIdentity } from "@/components/layout/sidebar-identity";
import { api } from "@/lib/api";
import { prepareLogo } from "@/lib/logo-image";

vi.mock("@/lib/api", () => ({ api: { get: vi.fn() } }));
vi.mock("@/lib/logo-image", () => ({ prepareLogo: vi.fn() }));

function renderIdentity(logoPath: string | null) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } })}>
      <SidebarIdentity name="Clinique Aube Claire" logoPath={logoPath} />
    </QueryClientProvider>,
  );
}

describe("SidebarIdentity", () => {
  beforeEach(() => vi.resetAllMocks());

  it("affiche le logo adapté au thème", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: new Blob() });
    vi.mocked(prepareLogo).mockResolvedValue({ light: "data:clair", dark: "data:sombre" });
    const { container } = renderIdentity("logos/a.png");
    await waitFor(() => expect(container.querySelector("img")).toHaveAttribute("src", "data:sombre"));
    expect(container).toHaveTextContent("Clinique Aube Claire");
  });

  it("passe aux initiales si le logo ne se charge pas", async () => {
    vi.mocked(api.get).mockRejectedValue(new Error("404"));
    const { container } = renderIdentity("logos/a.png");
    await waitFor(() => expect(container).toHaveTextContent("AC"));
  });

  it("affiche les initiales sans rien demander quand il n'y a pas de logo", () => {
    expect(renderIdentity(null).container).toHaveTextContent("AC");
    expect(api.get).not.toHaveBeenCalled();
  });
});
