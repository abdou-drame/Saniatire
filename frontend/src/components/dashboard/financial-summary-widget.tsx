import { PiggyBank, Receipt, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { KpiCard } from "@/components/ui/kpi-card";
import { KpiRowSkeleton } from "@/components/ui/loading-state";
import { useFinancialDashboard } from "@/hooks/use-dashboards";
import { apiErrorMessage } from "@/lib/api-error";
import { formatFcfa, formatRatioAsPercent } from "@/lib/format";

export interface FinancialSummaryWidgetProps {
  from: string;
  to: string;
  siteId?: number | null;
}

export function FinancialSummaryWidget({ from, to, siteId }: FinancialSummaryWidgetProps) {
  const navigate = useNavigate();
  const query = useFinancialDashboard({ from, to, siteId });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Finances</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => navigate("/rapports")}>
          Rapport complet
        </Button>
      </CardHeader>
      <CardContent>
        {query.isError ? (
          <ErrorState message={apiErrorMessage(query.error)} onRetry={() => query.refetch()} />
        ) : query.isLoading ? (
          <KpiRowSkeleton count={3} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              label="Encaissements"
              value={formatFcfa(query.data?.encaissements_total ?? 0)}
              icon={PiggyBank}
              onClick={() => navigate("/caisse")}
            />
            <KpiCard
              label="Taux de recouvrement"
              value={formatRatioAsPercent(query.data?.taux_recouvrement ?? null)}
              icon={TrendingUp}
              onClick={() => navigate("/creances")}
            />
            <KpiCard
              label="Part patient facturée"
              value={formatFcfa(query.data?.repartition_assureur_patient.part_patient ?? 0)}
              icon={Receipt}
              onClick={() => navigate("/facturation")}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
