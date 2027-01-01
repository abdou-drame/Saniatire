import {
  BadgeInfo,
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  FlaskConical,
  ArrowRightLeft,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Pill,
  Receipt,
  Scan,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Siren,
  Stethoscope,
  Syringe,
  TrendingDown,
  UserCog,
  UserPlus,
  Users,
  Video,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Rôles admis sur l'écran d'accueil / rendez-vous (garde de route dans App.tsx). */
export const RECEPTION_ROLES = ["secretaire", "administrateur", "direction", "directeur_medical"];
/** Reprend les rôles qui portent dashboards.direction (RolePermissionSeeder). */
export const DIRECTION_ROLES = ["administrateur", "direction", "directeur_medical"];

/** Ce que le menu a besoin de savoir du compte connecté (fourni par useAuth). */
export interface NavAccess {
  roles: string[];
  hasPermission: (permission: string) => boolean;
  hasModule: (module: string) => boolean;
}

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Modules (clés ModuleCatalog) dont un seul actif suffit à afficher l'entrée ; absent = socle, toujours actif. */
  modules?: string[];
  /** Rôles dont un seul suffit à afficher l'entrée ; absent = tous les rôles. */
  roles?: string[];
  /** Permission exigée par la garde de la page : sans elle, l'entrée mènerait à « Accès non autorisé ». */
  permission?: string;
  /** Règle propre à une page dont les sections n'ont pas toutes la même garde. */
  visibleIf?: (access: NavAccess) => boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const DASHBOARD: NavItem = { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard };

/**
 * Toutes les pages, rangées par domaine. L'accès décrit ici reprend la
 * garde de chaque page : il évite les liens morts, la sécurité reste
 * assurée par la page et surtout par l'API.
 */
export const navigationSections: NavSection[] = [
  {
    title: "Soins",
    items: [
      { label: "Patients", href: "/patients", icon: Users, permission: "patients.view" },
      { label: "Rendez-vous", href: "/rendez-vous", icon: CalendarDays, roles: RECEPTION_ROLES },
      { label: "Consultations", href: "/consultations", icon: Stethoscope, permission: "consultations.view" },
      { label: "Téléconsultation", href: "/teleconsultations", icon: Video, modules: ["teleconsultation"], permission: "teleconsultation.view" },
      { label: "Laboratoire", href: "/laboratoire", icon: FlaskConical, modules: ["laboratoire"], permission: "laboratoire.view" },
      { label: "Imagerie", href: "/imagerie", icon: Scan, modules: ["imagerie"], permission: "imagerie.view" },
      { label: "Hospitalisation", href: "/hospitalisation", icon: BedDouble, modules: ["hospitalisation"], permission: "hospitalisation.view" },
      { label: "Bloc opératoire", href: "/bloc-operatoire", icon: Syringe, modules: ["bloc_operatoire"], permission: "bloc_operatoire.view" },
      { label: "Référencement", href: "/referencement", icon: ArrowRightLeft, modules: ["referrals"], permission: "referrals.view" },
      { label: "Prescripteurs externes", href: "/prescripteurs-externes", icon: UserPlus, modules: ["prescripteurs"], permission: "prescripteurs.view" },
    ],
  },
  {
    title: "Finances",
    items: [
      { label: "Facturation", href: "/facturation", icon: Receipt, permission: "facturation.view" },
      { label: "Caisse", href: "/caisse", icon: Wallet, permission: "caisse.view" },
      { label: "Assurances / IPM", href: "/assurances", icon: Landmark, modules: ["finance_avancee"], permission: "assurance.view" },
      { label: "Créances", href: "/creances", icon: TrendingDown, modules: ["finance_avancee"], permission: "facturation.creances" },
    ],
  },
  {
    title: "Stock & matériel",
    items: [
      { label: "Pharmacie", href: "/pharmacie", icon: Pill, modules: ["stock"], permission: "stock.view" },
      { label: "Achats", href: "/achats", icon: ShoppingCart, modules: ["achats"], permission: "achats.view" },
      { label: "Équipements biomédicaux", href: "/equipements", icon: Wrench, modules: ["biomedical"], permission: "biomedical.view" },
    ],
  },
  {
    title: "Équipe",
    items: [
      // Plannings, congés et gardes : ouverts à tous, chacun y voit les siens.
      { label: "Plannings", href: "/plannings", icon: CalendarClock, modules: ["rh"] },
      { label: "Congés", href: "/conges", icon: CalendarOff, modules: ["rh"] },
      { label: "Gardes / astreintes", href: "/gardes-astreintes", icon: Siren, modules: ["rh"] },
      { label: "Personnel", href: "/personnel", icon: UserCog, modules: ["rh"], permission: "rh.view" },
      { label: "Comptes utilisateurs", href: "/comptes-utilisateurs", icon: KeyRound, permission: "users.view" },
    ],
  },
  {
    title: "Suivi",
    items: [
      { label: "Rapports", href: "/rapports", icon: BarChart3, roles: DIRECTION_ROLES },
      {
        label: "Qualité & Réclamations",
        href: "/qualite",
        icon: ClipboardList,
        modules: ["qualite", "reclamations"],
        // Une réclamation peut être confiée à n'importe quel compte : avec
        // ce module, la page reste accessible à tous.
        visibleIf: ({ hasModule, hasPermission }) =>
          hasModule("reclamations") || hasPermission("qualite.view") || hasPermission("dashboards.qualite"),
      },
      { label: "Audit", href: "/audit", icon: ShieldCheck, permission: "audit.view" },
    ],
  },
  {
    title: "Réglages",
    items: [
      { label: "Profil de la structure", href: "/profil", icon: BadgeInfo, permission: "structures.view" },
      { label: "Structures & sites", href: "/structures", icon: Building2, permission: "structures.view" },
      { label: "Templates de notification", href: "/templates-notification", icon: Bell, permission: "notifications.view" },
      { label: "Mon abonnement", href: "/mon-abonnement", icon: CreditCard, roles: ["administrateur", "direction"] },
      { label: "Paramètres", href: "/parametres", icon: Settings },
    ],
  },
];

/**
 * Les pages que chaque métier ouvre tous les jours, dans l'ordre de son
 * travail. Elles passent en tête du menu ; une page sans accès (module
 * coupé, droit retiré) est simplement ignorée. Un métier absent de cette
 * liste garde le tableau de bord et les patients.
 */
const DAILY_PAGES: Record<string, string[]> = {
  administrateur: ["/patients", "/rendez-vous", "/consultations", "/facturation", "/caisse", "/pharmacie"],
  direction: ["/rapports", "/facturation", "/caisse", "/patients", "/rendez-vous"],
  directeur_medical: ["/patients", "/rendez-vous", "/consultations", "/hospitalisation", "/rapports"],
  medecin: ["/consultations", "/patients", "/laboratoire", "/imagerie", "/hospitalisation"],
  infirmier: ["/patients", "/consultations", "/hospitalisation", "/laboratoire"],
  secretaire: ["/rendez-vous", "/patients", "/teleconsultations", "/prescripteurs-externes"],
  caissier: ["/caisse", "/facturation", "/patients"],
  comptable: ["/facturation", "/creances", "/assurances", "/caisse"],
  rh: ["/personnel", "/plannings", "/conges", "/gardes-astreintes", "/comptes-utilisateurs"],
  manager: ["/conges", "/plannings", "/gardes-astreintes"],
  pharmacien: ["/pharmacie", "/patients"],
  gestionnaire_stock: ["/pharmacie", "/achats"],
  achats: ["/achats", "/pharmacie"],
  biomedical: ["/equipements"],
  biologiste: ["/laboratoire", "/patients"],
  technicien_laboratoire: ["/laboratoire", "/patients"],
  radiologue: ["/imagerie", "/patients"],
  manipulateur_radio: ["/imagerie", "/patients"],
  chirurgien: ["/bloc-operatoire", "/patients"],
  anesthesiste: ["/bloc-operatoire", "/patients"],
  conformite: ["/audit"],
};
const DEFAULT_DAILY_PAGES = ["/patients"];

const ALL_ITEMS = [DASHBOARD, ...navigationSections.flatMap((section) => section.items)];

function canOpen(item: NavItem, access: NavAccess): boolean {
  return (
    (!item.modules || item.modules.some(access.hasModule)) &&
    (!item.roles || item.roles.some((role) => access.roles.includes(role))) &&
    (!item.permission || access.hasPermission(item.permission)) &&
    (!item.visibleIf || item.visibleIf(access))
  );
}

export interface Navigation {
  /** Pages du quotidien, toujours visibles en tête. */
  daily: NavItem[];
  /** Le reste, rangé par domaine ; une page du quotidien n'y est pas répétée. */
  sections: NavSection[];
}

/** Menu du compte connecté : ses pages du quotidien, puis le reste de ce qu'il peut ouvrir. */
export function buildNavigation(access: NavAccess): Navigation {
  const dailyHrefs = new Set([
    DASHBOARD.href,
    ...access.roles.flatMap((role) => DAILY_PAGES[role] ?? DEFAULT_DAILY_PAGES),
  ]);
  const daily = [...dailyHrefs]
    .map((href) => ALL_ITEMS.find((item) => item.href === href))
    .filter((item): item is NavItem => item !== undefined && canOpen(item, access));

  const sections = navigationSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !dailyHrefs.has(item.href) && canOpen(item, access)),
    }))
    .filter((section) => section.items.length > 0);

  return { daily, sections };
}

/** Nom de la page du menu qui correspond à l'adresse, si elle existe. */
export function navigationLabel(pathname: string): string | undefined {
  return ALL_ITEMS.find((item) => item.href === pathname)?.label;
}
