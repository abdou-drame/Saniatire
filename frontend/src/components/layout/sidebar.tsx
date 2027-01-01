import { ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BRAND_NAME } from "@/components/brand/brand-logo";
import { StructureMark } from "@/components/brand/structure-mark";
import type { Navigation, NavItem, NavSection } from "@/config/navigation";
import { cn } from "@/lib/utils";

/** Jusqu'à ce nombre d'entrées, tout tient à l'écran : rien n'est replié. */
const SHORT_MENU_SIZE = 11;

export interface SidebarProps {
  navigation: Navigation;
  /** Nom de la clinique ; la marque Saliha Health prend sa place s'il manque. */
  structureName?: string | null;
  structureLogoPath?: string | null;
}

const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => (
        <li key={item.href}>
          <NavLink
            to={item.href}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-text-muted transition-colors",
                "hover:bg-surface-hover hover:text-text",
                FOCUS_RING,
                isActive && "bg-surface-hover text-text",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute -left-3 top-1/2 h-[18px] w-[3px] -translate-y-1/2 rounded-full bg-accent" />
                )}
                <item.icon size={17} strokeWidth={2} className="shrink-0" />
                {item.label}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <p className="mb-1.5 px-2.5 text-xs font-medium text-text-muted">{children}</p>;
}

/**
 * Groupe replié : son contenu est annoncé sous le titre, pour qu'on sache
 * où chercher sans avoir à ouvrir chaque groupe.
 */
function CollapsibleSection({
  section,
  open,
  onToggle,
  onNavigate,
}: {
  section: NavSection;
  open: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  // Un groupe du bas de liste s'ouvrirait sinon hors de l'écran.
  useEffect(() => {
    if (open) rootRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [open]);

  return (
    <div ref={rootRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={section.title}
        onClick={onToggle}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-surface-hover",
          FOCUS_RING,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-text">{section.title}</span>
          {!open && (
            <span className="block truncate text-xs text-text-muted">
              {section.items.map((item) => item.label).join(", ")}
            </span>
          )}
        </span>
        <ChevronDown
          size={15}
          className={cn(
            "shrink-0 text-text-muted transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <div id={panelId} hidden={!open} className="pb-2 pt-0.5">
        <NavList items={section.items} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

/**
 * Contenu commun à la barre latérale fixe (grand écran) et au tiroir
 * (petit écran) : les deux affichent exactement les mêmes liens.
 */
function SidebarContent({
  navigation,
  structureName,
  structureLogoPath,
  onNavigate,
}: SidebarProps & { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { daily, sections } = navigation;
  const currentSection =
    sections.find((section) =>
      section.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)),
    )?.title ?? null;

  // Un seul groupe ouvert à la fois, celui de la page affichée par défaut.
  const [openSection, setOpenSection] = useState(currentSection);
  useEffect(() => setOpenSection(currentSection), [currentSection, pathname]);

  const total = sections.reduce((count, section) => count + section.items.length, daily.length);
  const isShort = total <= SHORT_MENU_SIZE;

  return (
    <div className="flex h-full flex-col">
      <div className="glow-accent relative flex items-center gap-2.5 border-b border-border px-4 py-4">
        <StructureMark name={structureName} logoPath={structureLogoPath} className="relative" />
        {/* Marge à droite : place du bouton « Fermer » dans le tiroir. */}
        <div className="relative min-w-0 pr-6 lg:pr-0">
          <p className="line-clamp-2 text-balance break-words font-heading text-sm font-semibold leading-snug text-text">
            {structureName || BRAND_NAME}
          </p>
          {structureName && <p className="text-xs text-text-muted">{BRAND_NAME}</p>}
        </div>
      </div>

      <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 py-4">
        <SectionTitle>Au quotidien</SectionTitle>
        <NavList items={daily} onNavigate={onNavigate} />

        {sections.length > 0 && (
          <div className={cn("mt-4 border-t border-border pt-4", isShort ? "space-y-4" : "space-y-0.5")}>
            {sections.map((section) =>
              isShort ? (
                <div key={section.title}>
                  <SectionTitle>{section.title}</SectionTitle>
                  <NavList items={section.items} onNavigate={onNavigate} />
                </div>
              ) : (
                <CollapsibleSection
                  key={section.title}
                  section={section}
                  open={openSection === section.title}
                  onToggle={() => setOpenSection((title) => (title === section.title ? null : section.title))}
                  onNavigate={onNavigate}
                />
              ),
            )}
          </div>
        )}
      </nav>
    </div>
  );
}

/** Barre latérale fixe — affichée à partir de lg (1024px). */
export function Sidebar(props: SidebarProps) {
  return (
    <aside className="hidden h-screen w-[230px] shrink-0 border-r border-border bg-surface lg:block">
      <SidebarContent {...props} />
    </aside>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface SidebarDrawerProps extends SidebarProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Tiroir de navigation en dessous de lg, ouvert par le bouton menu de la
 * barre du haut. Il se superpose au contenu (overlay) au lieu de le
 * pousser. Même comportement que le tiroir de l'administration
 * plateforme : focus sur « Fermer », Échap ferme, focus piégé, défilement
 * de la page bloqué, fermeture au choix d'un lien.
 */
export function SidebarDrawer({ open, onClose, ...props }: SidebarDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !drawerRef.current) return;
    const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={cn("lg:hidden", !open && "pointer-events-none")}>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/60 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={drawerRef}
        id="app-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navigation"
        inert={!open}
        onKeyDown={trapFocus}
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] border-r border-border bg-surface shadow-xl transition-transform duration-200 ease-out",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Fermer le menu"
          className="absolute right-3 top-5 z-10 rounded-md p-1.5 text-text-muted hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X size={18} />
        </button>
        <SidebarContent {...props} onNavigate={onClose} />
      </div>
    </div>
  );
}
