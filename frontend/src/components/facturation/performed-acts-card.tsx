import { LoaderCircle, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useCancelPerformedAct, useCreatePerformedAct, usePerformedActs } from "@/hooks/use-performed-acts";
import { useServiceCatalog } from "@/hooks/use-service-catalog";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/datetime";
import { formatFcfa } from "@/lib/format";

/** Mêmes permissions que PerformedActController (le serveur reste seul juge). */
const RECORD_PERMISSIONS = ["patients.update", "consultations.update", "maternite.create", "facturation.create"];

/** Actes sans module dédié (suture, pansement...), au prix de la grille tarifaire. */
export function PerformedActsCard({ patientId }: { patientId: number }) {
  const { hasPermission } = useAuth();
  const canRecord = RECORD_PERMISSIONS.some((permission) => hasPermission(permission));
  const catalogQuery = useServiceCatalog("acte", canRecord);
  const actsQuery = usePerformedActs(patientId);
  const createAct = useCreatePerformedAct();
  const cancelAct = useCancelPerformedAct();
  const [tariffId, setTariffId] = useState("");
  const [quantite, setQuantite] = useState("1");

  const catalog = catalogQuery.data ?? [];
  const acts = actsQuery.data ?? [];
  const quantity = Number(quantite);
  const canSubmit = tariffId !== "" && Number.isInteger(quantity) && quantity >= 1 && quantity <= 100;
  const error = createAct.error ?? cancelAct.error ?? catalogQuery.error ?? actsQuery.error;

  if (catalog.length === 0 && acts.length === 0 && !error) return null;

  function handleAdd() {
    if (!canSubmit) return;
    cancelAct.reset();
    createAct.mutate(
      { patient_id: patientId, service_tariff_id: Number(tariffId), quantite: quantity },
      {
        onSuccess: () => {
          setTariffId("");
          setQuantite("1");
        },
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Actes réalisés</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {canRecord && catalog.length > 0 && (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <Label htmlFor="performed-act-tariff">Acte</Label>
              <Select id="performed-act-tariff" value={tariffId} onChange={(e) => setTariffId(e.target.value)}>
                <option value="">Choisir un acte</option>
                {catalog.map((tariff) => (
                  <option key={tariff.id} value={tariff.id}>
                    {tariff.libelle} — {formatFcfa(Number(tariff.prix_unitaire))}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-24">
              <Label htmlFor="performed-act-quantity">Quantité</Label>
              <Input
                id="performed-act-quantity"
                type="number"
                min={1}
                max={100}
                value={quantite}
                onChange={(e) => setQuantite(e.target.value)}
              />
            </div>
            <Button onClick={handleAdd} disabled={!canSubmit || createAct.isPending}>
              {createAct.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />}
              Ajouter
            </Button>
          </div>
        )}

        {error && (
          <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {apiErrorMessage(error)}
          </p>
        )}

        {acts.length > 0 && (
          <ul className="divide-y divide-border rounded-md border border-border">
            {acts.map((act) => (
              <li key={act.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className={act.cancelled_at ? "text-text-subtle line-through" : "text-text"}>
                  {act.libelle}
                  {act.quantite > 1 && ` × ${act.quantite}`}
                  <p className="text-xs text-text-muted">
                    {formatDateTime(act.performed_at)}
                    {act.performer_label && ` · ${act.performer_label}`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-tabular text-text">{formatFcfa(Number(act.montant_total ?? 0))}</span>
                  {act.cancelled_at ? (
                    <span className="text-xs text-text-muted">Annulé</span>
                  ) : act.billing_statut === "facturee" ? (
                    <span className="text-xs text-success">Facturé</span>
                  ) : (
                    canRecord && (
                      <ConfirmButton
                        variant="ghost"
                        size="sm"
                        title="Annuler cet acte ?"
                        description="Il ne sera pas facturé au patient."
                        confirmLabel="Annuler l'acte"
                        disabled={cancelAct.isPending}
                        onConfirm={() => {
                          createAct.reset();
                          cancelAct.mutate(act.id);
                        }}
                      >
                        Annuler
                      </ConfirmButton>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
