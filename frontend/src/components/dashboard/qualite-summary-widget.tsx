import { Clock, MessageSquareWarning, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { KpiCard } from "@/components/ui/kpi-card";
import { KpiRowSkeleton } from "@/components/ui/loading-state";
import { useQualiteDashboard } from "@/hooks/use-dashboards";
import { apiErrorMessage } from "@/lib/api-error";
import { formatNumber } from "@/lib/format";

export interface QualiteSummaryWidgetProps {
  from: string;
  to: string;
}

export function QualiteSummaryWidget({ from, to }: QualiteSummaryWidgetProps) {
  const navigate = useNavigate();
  const query = useQualiteDashboard({ from, to });

  const reclamationsOuvertes = query.data?.reclamations.par_statut.find((r) => r.statut === "ouverte")?.total ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Qualité</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => navigate("/qualite")}>
          Détail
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
              label="Satisfaction moyenne"
              value={query.data?.score_moyen_satisfaction != null ? query.data.score_moyen_satisfaction.toFixed(1) : "—"}
              icon={Star}
              onClick={() => navigate("/qualite")}
            />
            <KpiCard
              label="Réclamations ouvertes"
              value={formatNumber(reclamationsOuvertes)}
              icon={MessageSquareWarning}
              onClick={() => navigate("/qualite")}
            />
            <KpiCard
              label="Délai moyen de résolution"
              value={
                query.data?.delai_moyen_resolution_heures != null
                  ? `${Math.round(query.data.delai_moyen_resolution_heures)} h`
                  : "—"
              }
              icon={Clock}
              onClick={() => navigate("/qualite")}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
