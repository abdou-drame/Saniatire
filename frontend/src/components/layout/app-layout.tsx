import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { BRAND_NAME } from "@/components/brand/brand-logo";
import { Sidebar, SidebarDrawer } from "@/components/layout/sidebar";
import { SubscriptionBanner } from "@/components/layout/subscription-banner";
import { Topbar } from "@/components/layout/topbar";
import { buildNavigation, navigationLabel } from "@/config/navigation";
import { roleLabel } from "@/config/role-labels";
import { useAuth } from "@/hooks/use-auth";
import { usePatientSearch } from "@/hooks/use-patient-search";

function currentPageTitle(pathname: string): string {
  if (/^\/patients\/\d+/.test(pathname)) return "Dossier patient";
  return navigationLabel(pathname) ?? BRAND_NAME;
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission, hasModule } = useAuth();
  const search = usePatientSearch();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Le menu ne montre que ce que le compte peut ouvrir (rôle, permission,
  // module actif) ; l'API refuse de toute façon le reste.
  const navigation = buildNavigation({ roles: user?.roles ?? [], hasPermission, hasModule });

  const identity = { structureName: user?.structure_name, structureLogoPath: user?.structure_logo_path };

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // Changement de page (lien du tiroir, recherche patient…) : tiroir fermé.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // À la fermeture du tiroir, le focus revient au bouton menu.
  useEffect(() => {
    if (drawerOpen) {
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      menuButtonRef.current?.focus();
    }
  }, [drawerOpen]);

  function handleLogout() {
    setDrawerOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex h-screen bg-bg">
      <Sidebar navigation={navigation} {...identity} />
      <SidebarDrawer navigation={navigation} {...identity} open={drawerOpen} onClose={closeDrawer} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={currentPageTitle(location.pathname)}
          userName={user ? `${user.first_name} ${user.last_name}` : "Utilisateur"}
          userRole={roleLabel(user?.roles[0])}
          onLogout={handleLogout}
          menuButtonRef={menuButtonRef}
          isMenuOpen={drawerOpen}
          onOpenMenu={() => setDrawerOpen(true)}
          searchQuery={search.query}
          onSearchQueryChange={search.setQuery}
          searchResults={search.results}
          isSearching={search.isSearching}
          isSearchOpen={search.isOpen}
          searchTooShort={search.tooShort}
          onSelectPatient={(patient) => {
            search.setQuery("");
            navigate(`/patients/${patient.id}`);
          }}
        />
        <SubscriptionBanner subscription={user?.subscription} />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
