import { CheckCircle2, LoaderCircle, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/loading-state";
import { SiteSelectField } from "@/components/clinical/site-select-field";
import { useCreateLabOrder } from "@/hooks/use-lab-orders";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLoincCodeSearch } from "@/hooks/use-loinc-codes";
import { useServiceCatalog } from "@/hooks/use-service-catalog";
import { useSiteSelection } from "@/hooks/use-site-selection";
import { apiErrorMessage } from "@/lib/api-error";
import { formatFcfa } from "@/lib/format";
import { normalizeSearch } from "@/lib/search";

/** Analyse sélectionnable : ligne de la grille de la structure, ou code LOINC. */
interface AnalysisOption {
  id: number;
  label: string;
  detail: string;
}

export interface PrescribeLabOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: number;
  /**
   * Site fixé par l'appelant (ex. le site de la consultation en cours) — le
   * sélecteur de site n'est alors pas affiché. Omettre cette prop pour que
   * le dialogue résolve lui-même le site : automatiquement si l'utilisateur
   * n'est rattaché qu'à un seul site, sinon via un sélecteur explicite (cas
   * de l'administrateur, qui supervise plusieurs sites par conception).
   */
  fixedSiteId?: number | null;
  practitionerId: number;
  consultationId?: number | null;
  onCreated?: () => void;
}

/**
 * "Prescrire une analyse" dialog. Submits the order exactly as composed here — the
 * backend is the sole authority on whether the request is valid; any 422/403 is
 * surfaced verbatim via apiErrorMessage rather than pre-validated client-side.
 */
export function PrescribeLabOrderDialog({
  open,
  onOpenChange,
  patientId,
  fixedSiteId,
  practitionerId,
  consultationId = null,
  onCreated,
}: PrescribeLabOrderDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedCodes, setSelectedCodes] = useState<AnalysisOption[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const catalogQuery = useServiceCatalog("laboratoire", open);
  const usesCatalog = (catalogQuery.data ?? []).length > 0;
  // Référentiel LOINC uniquement si la structure n'a pas sa propre liste.
  const loincQuery = useLoincCodeSearch(catalogQuery.isLoading || usesCatalog ? "" : debouncedSearch);
  const term = normalizeSearch(debouncedSearch);
  const options: AnalysisOption[] = usesCatalog
    ? (catalogQuery.data ?? [])
        .filter((t) => normalizeSearch(t.libelle).includes(term))
        .map((t) => ({ id: t.id, label: t.libelle, detail: formatFcfa(Number(t.prix_unitaire)) }))
    : (loincQuery.data ?? []).map((c) => ({ id: c.id, label: c.label, detail: c.code }));
  const listQuery = usesCatalog || catalogQuery.isLoading || catalogQuery.isError ? catalogQuery : loincQuery;
  const showOptions = usesCatalog || debouncedSearch.trim().length >= 2;
  const createLabOrder = useCreateLabOrder();
  const siteSelection = useSiteSelection();
  const siteId = fixedSiteId !== undefined ? fixedSiteId : siteSelection.siteId;
  const showSiteSelector = fixedSiteId === undefined && siteSelection.needsManualSelection;

  useEffect(() => {
    if (!open) {
      setSearch("");
      setSelectedCodes([]);
      setNotes("");
      setError(null);
      setCreatedOrderId(null);
    }
  }, [open]);

  function toggleCode(code: AnalysisOption) {
    setSelectedCodes((prev) =>
      prev.some((c) => c.id === code.id) ? prev.filter((c) => c.id !== code.id) : [...prev, code],
    );
  }

  function handleSubmit() {
    if (!siteId || selectedCodes.length === 0) return;
    setError(null);
    createLabOrder.mutate(
      {
        site_id: siteId,
        patient_id: patientId,
        prescriber_id: practitionerId,
        consultation_id: consultationId,
        notes: notes.trim() || undefined,
        items: selectedCodes.map((c) => (usesCatalog ? { service_tariff_id: c.id } : { loinc_code_id: c.id })),
      },
      {
        onSuccess: (order) => {
          setCreatedOrderId(order.id);
          onCreated?.();
        },
        onError: (err) => setError(apiErrorMessage(err)),
      },
    );
  }

  const canSubmit = Boolean(siteId) && selectedCodes.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Prescrire une analyse</DialogTitle>
          <DialogDescription>
            Recherchez les analyses de laboratoire à prescrire pour ce patient.
          </DialogDescription>
        </DialogHeader>

        {createdOrderId ? (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 size={24} />
            </div>
            <p className="text-sm text-text">Demande créée — #{createdOrderId}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {showSiteSelector ? (
              <SiteSelectField
                siteId={siteSelection.siteId}
                onChange={siteSelection.setSiteId}
                options={siteSelection.options}
                isLoading={siteSelection.isLoading}
              />
            ) : (
              !siteId && (
                <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
                  Aucun site associé à cette consultation — impossible de prescrire.
                </p>
              )
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-muted">Analyses demandées</label>
              {selectedCodes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedCodes.map((code) => (
                    <span
                      key={code.id}
                      className="flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs text-accent-light"
                    >
                      {code.label}
                      <button type="button" onClick={() => toggleCode(code)}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher une analyse (ex : glycémie, NFS...)"
                  className="h-9 w-full rounded-md border border-border bg-bg pl-8 pr-3 text-sm text-text focus:border-border-strong focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>
              {showOptions && (
                <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-surface">
                  {listQuery.isLoading ? (
                    <div className="space-y-1 p-2">
                      <Skeleton className="h-8" />
                      <Skeleton className="h-8" />
                    </div>
                  ) : listQuery.isError ? (
                    <p className="p-3 text-xs text-danger">{apiErrorMessage(listQuery.error)}</p>
                  ) : options.length === 0 ? (
                    <p className="p-3 text-xs text-text-muted">Aucune analyse trouvée.</p>
                  ) : (
                    options.map((code) => {
                      const isSelected = selectedCodes.some((c) => c.id === code.id);
                      return (
                        <button
                          key={code.id}
                          type="button"
                          onClick={() => toggleCode(code)}
                          className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-hover ${
                            isSelected ? "bg-accent/5" : ""
                          }`}
                        >
                          <span className="text-text">{code.label}</span>
                          <span className="shrink-0 text-xs text-text-muted">{code.detail}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="lab-order-notes" className="text-xs font-medium text-text-muted">
                Motif
              </label>
              <textarea
                id="lab-order-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text focus:border-border-strong focus:outline-none focus:ring-1 focus:ring-accent"
                placeholder="Contexte clinique, motif de la demande..."
              />
            </div>

            {error && (
              <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {createdOrderId ? (
            <Button onClick={() => onOpenChange(false)}>Fermer</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={createLabOrder.isPending}>
                Annuler
              </Button>
              <Button onClick={handleSubmit} disabled={!canSubmit || createLabOrder.isPending}>
                {createLabOrder.isPending && <LoaderCircle size={16} className="animate-spin" />}
                Créer la demande
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
