import { Bell, CheckCircle2, LogOut, Menu, Moon, Search, Sun, User as UserIcon, XCircle } from "lucide-react";
import { useState, type ReactNode, type Ref } from "react";
import { useTheme } from "@/hooks/use-theme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMyNotifications } from "@/hooks/use-my-notifications";
import { formatDateTime } from "@/lib/datetime";
import type { NotificationLog, Patient } from "@/types/api";

const CANAL_LABEL: Record<string, string> = {
  email: "Email",
  sms: "SMS",
  whatsapp: "WhatsApp",
  push: "Push",
};

function NotificationItem({ log }: { log: NotificationLog }) {
  return (
    <div className="flex items-start gap-2 px-3 py-2.5 text-sm">
      {log.statut === "envoyee" ? (
        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" />
      ) : (
        <XCircle size={14} className="mt-0.5 shrink-0 text-danger" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-text">{log.sujet_final ?? log.type_evenement}</p>
        <p className="text-xs text-text-subtle">
          {CANAL_LABEL[log.canal] ?? log.canal} · {log.envoye_at ? formatDateTime(log.envoye_at) : "—"}
        </p>
      </div>
    </div>
  );
}

export interface TopbarProps {
  title: string;
  breadcrumb?: ReactNode;
  /** @deprecated — le compte est maintenant auto-calculé via useMyNotifications */
  notificationCount?: number;
  userName?: string;
  userRole?: string;
  onLogout?: () => void;
  /** Bouton menu (en dessous de lg) qui ouvre le tiroir de navigation. */
  onOpenMenu?: () => void;
  isMenuOpen?: boolean;
  menuButtonRef?: Ref<HTMLButtonElement>;
  searchQuery?: string;
  onSearchQueryChange?: (value: string) => void;
  searchResults?: Patient[];
  isSearching?: boolean;
  isSearchOpen?: boolean;
  searchTooShort?: boolean;
  onSelectPatient?: (patient: Patient) => void;
}

export function Topbar({
  title,
  breadcrumb,
  notificationCount = 0,
  userName = "Utilisateur",
  userRole = "—",
  onLogout,
  onOpenMenu,
  isMenuOpen = false,
  menuButtonRef,
  searchQuery = "",
  onSearchQueryChange,
  searchResults = [],
  isSearching = false,
  isSearchOpen = false,
  searchTooShort = false,
  onSelectPatient,
}: TopbarProps) {
  const [isFocused, setIsFocused] = useState(false);
  const dropdownVisible = isFocused && isSearchOpen;
  const { theme, toggleTheme } = useTheme();
  const notifQuery = useMyNotifications();
  const notifications = notifQuery.data ?? [];
  const unreadCount = notifications.length;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-3 sm:gap-4 sm:px-6">
      {onOpenMenu && (
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenMenu}
          aria-label="Ouvrir le menu"
          aria-expanded={isMenuOpen}
          aria-controls="app-drawer"
          className="shrink-0 rounded-md p-2 text-text-muted hover:bg-surface-hover hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
        >
          <Menu size={20} />
        </button>
      )}
      {/* Titre masqué sur téléphone : la page affiche déjà le sien. */}
      <div className="hidden min-w-0 sm:block">
        {breadcrumb ?? (
          <h1 className="truncate font-heading text-base font-semibold text-text">{title}</h1>
        )}
      </div>

      <div className="relative flex min-w-0 max-w-md flex-1 items-center">
        <div className="relative w-full">
          <Search
            size={15}
            strokeWidth={2}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle"
          />
          <input
            type="search"
            placeholder="Rechercher un patient…"
            aria-label="Rechercher un patient (nom, n° dossier)"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange?.(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 150)}
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-subtle focus:border-border-strong focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        {dropdownVisible && (
          <div className="absolute left-0 top-11 z-50 w-full overflow-hidden rounded-md border border-border bg-surface shadow-lg">
            {searchTooShort && (
              <p className="px-3 py-2.5 text-xs text-text-subtle">Tapez au moins 2 caractères.</p>
            )}
            {!searchTooShort && isSearching && (
              <p className="px-3 py-2.5 text-xs text-text-muted">Recherche…</p>
            )}
            {!searchTooShort && !isSearching && searchResults.length === 0 && (
              <p className="px-3 py-2.5 text-xs text-text-muted">Aucun patient trouvé.</p>
            )}
            {!searchTooShort && !isSearching && searchResults.length > 0 && (
              <ul className="max-h-72 overflow-y-auto py-1">
                {searchResults.map((patient) => (
                  <li key={patient.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onSelectPatient?.(patient)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-surface-hover"
                    >
                      <span className="text-sm text-text">
                        {patient.first_name} {patient.last_name}
                      </span>
                      <span className="font-tabular text-xs text-text-subtle">{patient.patient_number}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
          className="rounded-md p-2 text-text-muted hover:bg-surface-hover hover:text-text"
        >
          {theme === "dark" ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-md p-2 text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <Bell size={18} strokeWidth={2} />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-80">
            <DropdownMenuLabel>Mes notifications récentes</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifQuery.isLoading && (
              <p className="px-3 py-2.5 text-xs text-text-subtle">Chargement…</p>
            )}
            {!notifQuery.isLoading && notifications.length === 0 && (
              <p className="px-3 py-2.5 text-xs text-text-subtle">Aucune notification récente.</p>
            )}
            {notifications.map((log) => (
              <NotificationItem key={log.id} log={log} />
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label={`Mon compte — ${userName}`}
              className="flex items-center gap-2.5 rounded-md p-1 hover:bg-surface-hover md:pr-2"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-hover text-text-muted">
                <UserIcon size={16} />
              </div>
              {/* Nom et rôle à partir de md ; avatar seul en dessous. */}
              <div className="hidden text-left leading-tight md:block">
                <p className="text-sm font-medium text-text">{userName}</p>
                <p className="text-xs text-text-subtle">{userRole}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>
              Mon compte
              <span className="block truncate text-xs font-normal text-text-muted md:hidden">
                {userName} · {userRole}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLogout} className="text-danger focus:bg-danger/10">
              <LogOut size={15} />
              Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
