import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CashSessionWidget } from "@/components/dashboard/cash-session-widget";
import { ComplaintsWidget } from "@/components/dashboard/complaints-widget";
import { DirectionSummaryWidget } from "@/components/dashboard/direction-summary-widget";
import { EquipmentMaintenanceWidget } from "@/components/dashboard/equipment-maintenance-widget";
import { FinancialSummaryWidget } from "@/components/dashboard/financial-summary-widget";
import { LeaveRequestsWidget } from "@/components/dashboard/leave-requests-widget";
import { MedicalSummaryWidget } from "@/components/dashboard/medical-summary-widget";
import { OnCallWidget } from "@/components/dashboard/on-call-widget";
import { PurchaseOrdersWidget } from "@/components/dashboard/purchase-orders-widget";
import { QualiteSummaryWidget } from "@/components/dashboard/qualite-summary-widget";
import { QueueWidget } from "@/components/dashboard/queue-widget";
import { StockAlertsWidget } from "@/components/dashboard/stock-alerts-widget";
import { TodayAppointmentsWidget } from "@/components/dashboard/today-appointments-widget";
import { useAuth } from "@/hooks/use-auth";
import { useSites } from "@/hooks/use-sites";
import { defaultDashboardRange } from "@/lib/date-range";

/**
 * Grille de widgets indépendants, chacun gardé par la permission backend
 * exacte de son endpoint (jamais par nom de rôle) et rendu avec son propre
 * état loading/erreur — un widget en erreur n'affecte jamais les autres.
 * `OnCallWidget` n'a pas de garde de permission : /on-call/now est ouvert
 * à tout utilisateur authentifié (urgence). Livraison B : les widgets des
 * modules premium (RH, stock, biomédical, achats, réclamations) suivent en
 * plus l'activation du module, sinon leur endpoint répond 403.
 */
export function DashboardPage() {
  const { user, hasPermission, hasModule } = useAuth();
  const sitesQuery = useSites();
  const defaults = defaultDashboardRange();
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [siteId, setSiteId] = useState<number | null>(null);

  return (
    <div className="space-y-6">
      <Card className="glow-accent relative overflow-hidden p-6">
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-text-muted">Bienvenue,</p>
            <h2 className="font-heading text-xl font-semibold text-text">
              {user ? `${user.first_name} ${user.last_name}` : "Utilisateur"}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {user?.structure_name
                ? `Voici un aperçu de l'activité de ${user.structure_name}.`
                : "Voici un aperçu de l'activité de votre structure."}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-subtle">Du</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-36" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-subtle">Au</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-36" />
            </div>
            {(sitesQuery.data?.length ?? 0) > 1 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-text-subtle">Site</label>
                <Select
                  value={siteId ?? "all"}
                  onChange={(e) => setSiteId(e.target.value === "all" ? null : Number(e.target.value))}
                  className="w-44"
                >
                  <option value="all">Tous les sites</option>
                  {(sitesQuery.data ?? []).map((site) => (
                    <option key={site.id} value={site.id}>{site.name}</option>
                  ))}
                </Select>
              </div>
            )}
          </div>
        </div>
      </Card>

      {hasPermission("dashboards.direction") && <DirectionSummaryWidget from={from} to={to} />}
      {hasPermission("dashboards.financier") && <FinancialSummaryWidget from={from} to={to} siteId={siteId} />}
      {hasPermission("dashboards.medical") && <MedicalSummaryWidget from={from} to={to} siteId={siteId} />}
      {hasPermission("dashboards.qualite") && <QualiteSummaryWidget from={from} to={to} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {hasPermission("appointments.view") && <TodayAppointmentsWidget />}
        {hasPermission("queue.view") && <QueueWidget />}
        {hasPermission("caisse.view") && <CashSessionWidget />}
        {hasModule("rh") && hasPermission("conges.validate") && <LeaveRequestsWidget />}
        {hasModule("rh") && <OnCallWidget />}
        {hasModule("stock") && hasPermission("stock.view") && <StockAlertsWidget />}
        {hasModule("biomedical") && hasPermission("biomedical.view") && <EquipmentMaintenanceWidget />}
        {hasModule("achats") && hasPermission("achats.view") && <PurchaseOrdersWidget />}
        {hasModule("reclamations") && hasPermission("reclamations.manage_all") && <ComplaintsWidget />}
      </div>
    </div>
  );
}
