import { describe, expect, it } from "vitest";
import { buildNavigation, navigationLabel, type NavAccess } from "@/config/navigation";

function access(roles: string[], permissions: string[] | "*", disabledModules: string[] = []): NavAccess {
  return {
    roles,
    hasPermission: (permission) => permissions === "*" || permissions.includes(permission),
    hasModule: (module) => !disabledModules.includes(module),
  };
}

const hrefs = (items: { href: string }[]) => items.map((item) => item.href);
const allHrefs = (nav: ReturnType<typeof buildNavigation>) => [
  ...hrefs(nav.daily),
  ...nav.sections.flatMap((section) => hrefs(section.items)),
];

describe("buildNavigation", () => {
  it("donne à l'administrateur toutes les pages, sans doublon", () => {
    const pages = allHrefs(buildNavigation(access(["administrateur"], "*")));
    expect(pages).toHaveLength(31);
    expect(new Set(pages).size).toBe(31);
  });

  it("met les outils du pharmacien en tête et cache ce qu'il ne peut pas ouvrir", () => {
    const nav = buildNavigation(access(["pharmacien"], ["patients.view", "sites.view", "stock.view", "stock.dispense"]));
    expect(hrefs(nav.daily)).toEqual(["/dashboard", "/pharmacie", "/patients"]);
    const pages = allHrefs(nav);
    for (const hidden of ["/facturation", "/caisse", "/consultations", "/rendez-vous", "/audit", "/mon-abonnement"]) {
      expect(pages).not.toContain(hidden);
    }
    expect(pages).toContain("/parametres");
  });

  it("ignore une page du quotidien dont le module est coupé", () => {
    const nav = buildNavigation(access(["administrateur"], "*", ["stock"]));
    expect(allHrefs(nav)).not.toContain("/pharmacie");
  });

  it("réunit les outils d'un compte qui a deux métiers", () => {
    const nav = buildNavigation(access(["caissier", "secretaire"], ["patients.view", "caisse.view", "facturation.view"]));
    expect(hrefs(nav.daily)).toEqual(["/dashboard", "/caisse", "/facturation", "/patients", "/rendez-vous"]);
  });

  it("donne les patients à un métier sans liste dédiée", () => {
    const nav = buildNavigation(access(["dentiste"], ["patients.view"]));
    expect(hrefs(nav.daily)).toEqual(["/dashboard", "/patients"]);
  });

  it("garde les réclamations ouvertes à tous tant que le module est actif", () => {
    expect(allHrefs(buildNavigation(access(["medecin"], [])))).toContain("/qualite");
    expect(allHrefs(buildNavigation(access(["medecin"], [], ["reclamations"])))).not.toContain("/qualite");
  });
});

describe("navigationLabel", () => {
  it("retrouve le nom d'une page", () => {
    expect(navigationLabel("/dashboard")).toBe("Tableau de bord");
    expect(navigationLabel("/inconnue")).toBeUndefined();
  });
});
