import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, LoaderCircle } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-error";
import { readImport, type ImportColumn, type ImportResult } from "@/lib/import-csv";

interface ImportBilan {
  crees: number;
  modifies: number;
  inchanges: number;
}

export interface ImportCsvDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  url: string;
  columns: ImportColumn[];
  /** Colonnes montrées dans l'aperçu : [nom, prix]. */
  preview: [string, string];
  invalidateKeys: string[];
}

/** Lit le fichier, montre ce qui va être enregistré, puis envoie tout en une fois. */
export function ImportCsvDialog({
  open,
  onOpenChange,
  title,
  url,
  columns,
  preview,
  invalidateKeys,
}: ImportCsvDialogProps) {
  const queryClient = useQueryClient();
  const [result, setResult] = useState<ImportResult | null>(null);

  const importMutation = useMutation({
    mutationFn: async (lignes: ImportResult["lignes"]) => {
      const { data } = await api.post<{ data: ImportBilan }>(url, { lignes });
      return data.data;
    },
    onSuccess: () => invalidateKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  });
  const { reset } = importMutation;

  useEffect(() => {
    if (!open) {
      setResult(null);
      reset();
    }
  }, [open, reset]);

  async function handleFile(file: File | undefined) {
    reset();
    setResult(file ? readImport(await file.text(), columns) : null);
  }

  const bilan = importMutation.data;
  const canImport = result !== null && result.erreurs.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Fichier CSV avec les colonnes : {columns.map((c) => (c.required ? c.key : `${c.key} (facultatif)`)).join(", ")}.
            Une ligne déjà présente est mise à jour, jamais dupliquée.
          </DialogDescription>
        </DialogHeader>

        {bilan ? (
          <div className="flex items-center gap-2 py-4 text-sm text-success">
            <CheckCircle2 size={18} />
            {bilan.crees} créé(s), {bilan.modifies} modifié(s), {bilan.inchanges} inchangé(s).
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="import-csv-file">Fichier</Label>
              <input
                id="import-csv-file"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="w-full text-sm text-text"
              />
            </div>

            {result && result.erreurs.length > 0 && (
              <ul className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {result.erreurs.map((erreur) => (
                  <li key={erreur}>{erreur}</li>
                ))}
              </ul>
            )}

            {canImport && (
              <>
                <p className="text-sm text-text">{result.lignes.length} ligne(s) prête(s) à être importée(s).</p>
                <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-md border border-border">
                  {result.lignes.map((ligne, index) => (
                    <li key={index} className="flex justify-between gap-3 px-3 py-1.5 text-xs text-text">
                      <span>{ligne[preview[0]]}</span>
                      <span className="shrink-0 font-tabular">
                        {Number(ligne[preview[1]]).toLocaleString("fr-FR")} FCFA
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {importMutation.isError && (
              <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {apiErrorMessage(importMutation.error)}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {bilan ? (
            <Button onClick={() => onOpenChange(false)}>Fermer</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={importMutation.isPending}>
                Annuler
              </Button>
              <Button
                onClick={() => result && importMutation.mutate(result.lignes)}
                disabled={!canImport || importMutation.isPending}
              >
                {importMutation.isPending && <LoaderCircle size={16} className="animate-spin" />}
                Importer
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
