import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Sidebar } from "@/components/layout/sidebar";
import { buildNavigation } from "@/config/navigation";

function renderSidebar(path: string, roles: string[], permissions?: string[]) {
  const navigation = buildNavigation({
    roles,
    hasPermission: (permission) => !permissions || permissions.includes(permission),
    hasModule: () => true,
  });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar navigation={navigation} />
    </MemoryRouter>,
  );
}

describe("Sidebar", () => {
  it("replie les groupes d'un long menu et les ouvre un par un", async () => {
    renderSidebar("/dashboard", ["administrateur"]);
    expect(screen.getByRole("link", { name: "Facturation" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Laboratoire" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Soins" }));
    expect(screen.getByRole("link", { name: "Laboratoire" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Réglages" }));
    expect(screen.getByRole("link", { name: "Paramètres" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Laboratoire" })).not.toBeInTheDocument();
  });

  it("ouvre d'office le groupe de la page affichée", () => {
    renderSidebar("/achats", ["administrateur"]);
    expect(screen.getByRole("button", { name: "Stock & matériel" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Achats" })).toHaveAttribute("aria-current", "page");
  });

  it("montre tout d'un coup quand le menu est court", () => {
    renderSidebar("/dashboard", ["pharmacien"], ["patients.view", "stock.view"]);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Congés" })).toBeInTheDocument();
  });
});
