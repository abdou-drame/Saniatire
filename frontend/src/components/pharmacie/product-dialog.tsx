import { LoaderCircle } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useCreateProduct, useUpdateProduct } from "@/hooks/use-products";
import { apiErrorMessage } from "@/lib/api-error";
import { CATEGORIE_LABEL } from "@/pages/pharmacie/pharmacie-status";
import type { Product, ProductCategorie } from "@/types/api";

export interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Produit à modifier ; absent = création. */
  product?: Product;
  onCreated?: (productId: number) => void;
}

const CATEGORIE_OPTIONS: ProductCategorie[] = ["medicament", "consommable", "dispositif_medical"];

/**
 * Création ou modification d'un produit. Submits exactly what is entered here — the backend
 * is the sole authority on validity; any 422/403 is surfaced verbatim via apiErrorMessage.
 */
export function ProductDialog({ open, onOpenChange, product, onCreated }: ProductDialogProps) {
  const [nomCommercial, setNomCommercial] = useState("");
  const [dci, setDci] = useState("");
  const [formeGalenique, setFormeGalenique] = useState("");
  const [dosage, setDosage] = useState("");
  const [categorie, setCategorie] = useState<ProductCategorie>("medicament");
  const [uniteVente, setUniteVente] = useState("");
  const [prixVente, setPrixVente] = useState("");
  const [error, setError] = useState<string | null>(null);

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isPending = createProduct.isPending || updateProduct.isPending;

  // Rempli à l'ouverture seulement : un rafraîchissement en arrière-plan du
  // produit ne doit pas écraser une saisie en cours.
  useEffect(() => {
    if (!open) return;
    setNomCommercial(product?.nom_commercial ?? "");
    setDci(product?.dci ?? "");
    setFormeGalenique(product?.forme_galenique ?? "");
    setDosage(product?.dosage ?? "");
    setCategorie(product?.categorie ?? "medicament");
    setUniteVente(product?.unite_vente ?? "");
    setPrixVente(product?.prix_vente_unitaire != null ? String(product.prix_vente_unitaire) : "");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const canSubmit =
    nomCommercial.trim().length > 0 &&
    dci.trim().length > 0 &&
    formeGalenique.trim().length > 0 &&
    uniteVente.trim().length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    setError(null);
    const fields = {
      nom_commercial: nomCommercial.trim(),
      dci: dci.trim(),
      forme_galenique: formeGalenique.trim(),
      categorie,
      unite_vente: uniteVente.trim(),
    };
    const prix = prixVente !== "" ? parseFloat(prixVente) : null;
    const onError = (err: unknown) => setError(apiErrorMessage(err));

    if (product) {
      updateProduct.mutate(
        { ...fields, id: product.id, dosage: dosage.trim() || null, prix_vente_unitaire: prix },
        { onSuccess: () => onOpenChange(false), onError },
      );
      return;
    }

    createProduct.mutate(
      { ...fields, dosage: dosage.trim() || undefined, prix_vente_unitaire: prix ?? undefined },
      {
        onSuccess: (created) => {
          onCreated?.(created.id);
          onOpenChange(false);
        },
        onError,
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{product ? "Modifier le produit" : "Nouveau produit"}</DialogTitle>
          <DialogDescription>
            {product
              ? "Les stocks et les factures déjà créées ne changent pas."
              : "Enregistrer un nouveau produit au catalogue pharmacie."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="product-nom">Nom commercial</Label>
            <Input
              id="product-nom"
              value={nomCommercial}
              onChange={(e) => setNomCommercial(e.target.value)}
              placeholder="ex. Doliprane 500mg"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="product-dci">DCI</Label>
              <Input id="product-dci" value={dci} onChange={(e) => setDci(e.target.value)} placeholder="ex. Paracétamol" />
            </div>
            <div>
              <Label>Dosage (optionnel)</Label>
              <Input value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="ex. 500mg" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Forme galénique</Label>
              <Input
                value={formeGalenique}
                onChange={(e) => setFormeGalenique(e.target.value)}
                placeholder="ex. Comprimé"
              />
            </div>
            <div>
              <Label>Unité de vente</Label>
              <Input value={uniteVente} onChange={(e) => setUniteVente(e.target.value)} placeholder="ex. Boîte" />
            </div>
          </div>

          <div>
            <Label htmlFor="product-prix">Prix de vente unitaire en FCFA (optionnel)</Label>
            <Input
              id="product-prix"
              type="number"
              min="0"
              step="0.01"
              value={prixVente}
              onChange={(e) => setPrixVente(e.target.value)}
              placeholder="ex. 1500"
            />
          </div>

          <div>
            <Label>Catégorie</Label>
            <Select value={categorie} onChange={(e) => setCategorie(e.target.value as ProductCategorie)}>
              {CATEGORIE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {CATEGORIE_LABEL[option]}
                </option>
              ))}
            </Select>
          </div>

          {error && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isPending}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
            {isPending && <LoaderCircle size={16} className="animate-spin" />}
            {product ? "Enregistrer" : "Créer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
