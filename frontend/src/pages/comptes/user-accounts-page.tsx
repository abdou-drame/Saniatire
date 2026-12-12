import { Lock, Plus, PowerOff, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { UserAccountFormDialog } from "@/components/comptes/user-account-form-dialog";
import { EmployeeProfileFormDialog } from "@/components/personnel/employee-profile-form-dialog";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateTwoFactorRequirement, useUpdateUserAccount, useUserAccounts, useUserRoles } from "@/hooks/use-user-accounts";
import { useSites } from "@/hooks/use-sites";
import { roleLabel } from "@/config/role-labels";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/datetime";
import type { UserAccount } from "@/types/api";

/**
 * Écran Comptes utilisateurs — distinct de /personnel (fiches RH). Gère les
 * comptes de connexion (User) : création avec mot de passe initial saisi
 * (mécanisme retenu après discussion — cf. commentaire dans
 * user-account-form-dialog.tsx), rôle, sites, statut actif/inactif. Aucune
 * suppression n'est proposée ici : la désactivation (is_active=false) est
 * l'action réversible attendue, cohérente avec le fait que seul
 * l'administrateur détient users.delete côté backend.
 */
export function UserAccountsPage() {
  const { hasPermission, hasModule, hasRole } = useAuth();
  const canCreate = hasPermission("users.create");
  const canUpdate = hasPermission("users.update");
  const isAdmin = hasRole("administrateur");
  const twoFactorMutation = useUpdateTwoFactorRequirement();
  const toggleActiveMutation = useUpdateUserAccount();
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null);
  const [toggleActiveError, setToggleActiveError] = useState<string | null>(null);

  const accountsQuery = useUserAccounts();
  const rolesQuery = useUserRoles();
  const sitesQuery = useSites();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "actif" | "inactif">("");
  const [siteFilter, setSiteFilter] = useState<number | "">("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [rhDialogUserId, setRhDialogUserId] = useState<number | null>(null);

  function openCreateDialog() {
    setEditingAccount(null);
    setFormOpen(true);
  }

  function openEditDialog(account: UserAccount) {
    if (!canUpdate) return;
    setEditingAccount(account);
    setFormOpen(true);
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (accountsQuery.data ?? []).filter((account) => {
      if (roleFilter && !account.roles.includes(roleFilter)) return false;
      if (statusFilter === "actif" && !account.is_active) return false;
      if (statusFilter === "inactif" && account.is_active) return false;
      if (siteFilter && !account.sites.some((s) => s.id === siteFilter)) return false;
      if (!term) return true;
      const haystack = `${account.first_name} ${account.last_name} ${account.email}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [accountsQuery.data, search, roleFilter, statusFilter, siteFilter]);

  const columns: DataTableColumn<UserAccount>[] = [
    {
      key: "name",
      header: "Nom",
      render: (row) => (
        <div>
          <p className="font-medium text-text">
            {row.first_name} {row.last_name}
          </p>
          <p className="text-xs text-text-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Rôle(s)",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((r) => (
            <Badge key={r} status="neutral" dot={false}>
              {roleLabel(r)}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: "sites",
      header: "Site(s)",
      render: (row) => (row.sites.length > 0 ? row.sites.map((s) => s.name).join(", ") : "—"),
    },
    {
      key: "status",
      header: "Statut",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge status={row.is_active ? "success" : "neutral"}>{row.is_active ? "Actif" : "Inactif"}</Badge>
          {canUpdate && (
            <Button
              size="sm"
              variant="ghost"
              title={row.is_active ? "Désactiver immédiatement" : "Réactiver"}
              disabled={toggleActiveMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                setToggleActiveError(null);
                toggleActiveMutation.mutate(
                  { id: row.id, is_active: !row.is_active },
                  { onError: (err) => setToggleActiveError(apiErrorMessage(err)) },
                );
              }}
            >
              <PowerOff size={13} />
              {row.is_active ? "Désactiver" : "Activer"}
            </Button>
          )}
        </div>
      ),
    },
    {
      key: "two_factor",
      header: "2FA",
      // État réel du compte, exigée ou non. Seul l'administrateur peut
      // exiger la 2FA (PUT /users/{id}/two-factor-requirement).
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          {row.two_factor_enabled ? (
            <Badge status="success">Activée</Badge>
          ) : row.two_factor_required ? (
            <Badge status="warning">À configurer</Badge>
          ) : (
            <Badge status="neutral">Non activée</Badge>
          )}
          {row.two_factor_required && <span className="text-xs text-text-subtle">Exigée</span>}
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              disabled={twoFactorMutation.isPending}
              onClick={(event) => {
                event.stopPropagation();
                setTwoFactorError(null);
                twoFactorMutation.mutate(
                  { id: row.id, required: !row.two_factor_required },
                  { onError: (error) => setTwoFactorError(apiErrorMessage(error)) },
                );
              }}
            >
              {row.two_factor_required ? "Ne plus exiger" : "Exiger"}
            </Button>
          )}
        </div>
      ),
    },
    {
      key: "last_login",
      hideBelow: "lg",
      header: "Dernière connexion",
      render: (row) => (row.last_login_at ? formatDateTime(row.last_login_at) : "Jamais"),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-xl font-semibold text-text">Comptes utilisateurs</h1>
          <p className="mt-1 text-sm text-text-muted">
            Comptes de connexion du personnel — rôle, sites et statut d'accès.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Comptes</CardTitle>
          {canCreate && (
            <Button size="sm" onClick={openCreateDialog}>
              <Plus size={14} />
              Nouveau compte
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Recherche</Label>
              <Input
                placeholder="Nom ou email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div>
              <Label>Rôle</Label>
              <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} disabled={rolesQuery.isLoading}>
                <option value="">Tous les rôles</option>
                {(rolesQuery.data ?? []).map((r) => (
                  <option key={r} value={r}>
                    {roleLabel(r)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Site</Label>
              <Select
                value={siteFilter}
                onChange={(e) => setSiteFilter(e.target.value === "" ? "" : Number(e.target.value))}
                disabled={sitesQuery.isLoading}
              >
                <option value="">Tous les sites</option>
                {(sitesQuery.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "" | "actif" | "inactif")}>
                <option value="">Tous</option>
                <option value="actif">Actif</option>
                <option value="inactif">Inactif</option>
              </Select>
            </div>
          </div>

          {toggleActiveError && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{toggleActiveError}</p>
          )}

          {twoFactorError && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{twoFactorError}</p>
          )}

          {accountsQuery.isError ? (
            <ErrorState message={apiErrorMessage(accountsQuery.error)} onRetry={() => accountsQuery.refetch()} />
          ) : (
            <DataTable
              columns={columns}
              data={filtered}
              rowKey={(row) => row.id}
              isLoading={accountsQuery.isLoading}
              onRowClick={canUpdate ? openEditDialog : undefined}
              emptyState={
                <EmptyState
                  icon={Users}
                  title="Aucun compte trouvé"
                  description="Aucun compte ne correspond aux filtres sélectionnés."
                  actionLabel={canCreate ? "Nouveau compte" : undefined}
                  onAction={canCreate ? openCreateDialog : undefined}
                />
              }
            />
          )}
        </CardContent>
      </Card>

      <UserAccountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        account={editingAccount}
        onRequestEmployeeProfile={hasModule("rh") && hasPermission("rh.create") ? (userId) => setRhDialogUserId(userId) : undefined}
      />

      {rhDialogUserId !== null && (
        <EmployeeProfileFormDialog
          open={rhDialogUserId !== null}
          onOpenChange={(open) => {
            if (!open) setRhDialogUserId(null);
          }}
          initialUserId={rhDialogUserId}
        />
      )}
    </div>
  );
}

export function UserAccountsRoute() {
  const { hasPermission } = useAuth();
  if (!hasPermission("users.view")) {
    return (
      <div className="flex h-full items-center justify-center">
        <EmptyState
          icon={Lock}
          title="Accès non autorisé"
          description="Cet écran est réservé au personnel habilité sur la gestion des comptes."
          className="w-full max-w-md py-24"
        />
      </div>
    );
  }
  return <UserAccountsPage />;
}
