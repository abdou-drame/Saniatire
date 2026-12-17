import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { FieldError, Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/loading-state";
import { useAuth } from "@/hooks/use-auth";
import { useStructure, useUpdateStructure, useUploadStructureLogo } from "@/hooks/use-structure";
import { apiErrorMessage } from "@/lib/api-error";
import type { Structure } from "@/types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/api$/, "") ?? (import.meta.env.PROD ? "https://api.salihahealth.com" : "http://127.0.0.1:8000");

function logoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${API_BASE}/storage/${path}`;
}

function LogoSection({ structure, canEdit }: { structure: Structure; canEdit: boolean }) {
  const uploadLogo = useUploadStructureLogo();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const currentUrl = logoUrl(structure.logo_path);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setUploadError(null);
    setUploadSuccess(false);
    uploadLogo.mutate(file, {
      onSuccess: () => {
        setUploadSuccess(true);
        setPreview(null);
      },
      onError: (err) => setUploadError(apiErrorMessage(err)),
    });
    e.target.value = "";
  }

  const displayUrl = preview ?? currentUrl;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logo / Filigrane factures</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-text-muted">
          Ce logo s'affichera en en-tête et en filigrane sur vos factures imprimées. Format recommandé : PNG transparent, carré.
        </p>

        <div className="flex items-center gap-6">
          {displayUrl ? (
            <img
              src={displayUrl}
              alt="Logo structure"
              className="h-24 w-24 rounded-md border border-border object-contain bg-surface-hover p-1"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-border bg-surface-hover text-text-subtle">
              <ImagePlus size={28} />
            </div>
          )}

          <div className="space-y-2">
            {canEdit && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadLogo.isPending}
                >
                  <ImagePlus size={14} />
                  {uploadLogo.isPending ? "Envoi en cours…" : currentUrl ? "Changer le logo" : "Ajouter un logo"}
                </Button>
              </>
            )}
            {uploadSuccess && (
              <p className="text-xs text-success">Logo mis à jour.</p>
            )}
            {uploadError && (
              <p className="text-xs text-danger">{uploadError}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ProfilForm({ structure, canEdit }: { structure: Structure; canEdit: boolean }) {
  const updateStructure = useUpdateStructure();

  const [registrationNumber, setRegistrationNumber] = useState(structure.registration_number ?? "");
  const [ninea, setNinea] = useState(structure.tax_number ?? "");
  const [lineaire, setLineaire] = useState(structure.lineaire ?? "");
  const [phoneMobile, setPhoneMobile] = useState(structure.phone ?? "");
  const [phoneFixe, setPhoneFixe] = useState(structure.phone_fixe ?? "");
  const [email, setEmail] = useState(structure.email ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    setRegistrationNumber(structure.registration_number ?? "");
    setNinea(structure.tax_number ?? "");
    setLineaire(structure.lineaire ?? "");
    setPhoneMobile(structure.phone ?? "");
    setPhoneFixe(structure.phone_fixe ?? "");
    setEmail(structure.email ?? "");
  }, [structure]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    setFieldErrors({});

    try {
      await updateStructure.mutateAsync({
        code: structure.code,
        legal_name: structure.legal_name,
        trade_name: structure.trade_name,
        type: structure.type,
        address: structure.address,
        city: structure.city,
        country: structure.country,
        phone: phoneMobile.trim() || null,
        phone_fixe: phoneFixe.trim() || null,
        email: email.trim() || null,
        registration_number: registrationNumber.trim() || null,
        lineaire: lineaire.trim() || null,
        tax_number: ninea.trim() || null,
        is_active: structure.is_active,
      });
      setSubmitSuccess(true);
    } catch (error) {
      setSubmitError(apiErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitError && (
        <p className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">{submitError}</p>
      )}
      {submitSuccess && (
        <p className="rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
          Profil mis à jour.
        </p>
      )}

      <div>
        <Label htmlFor="profil-registration">Numéro d'agrément</Label>
        <Input
          id="profil-registration"
          value={registrationNumber}
          onChange={(e) => setRegistrationNumber(e.target.value)}
          disabled={!canEdit}
          placeholder="ex. sn.dkr.2025.a12430"
        />
        <p className="mt-1 text-xs text-text-muted">S'affichera dans le pied de page des factures.</p>
      </div>

      <div>
        <Label htmlFor="profil-ninea">NINEA</Label>
        <Input
          id="profil-ninea"
          value={ninea}
          onChange={(e) => setNinea(e.target.value)}
          disabled={!canEdit}
          placeholder="ex. 12345678901"
        />
        <p className="mt-1 text-xs text-text-muted">Numéro d’Identification National des Entreprises et Associations. S’affichera sur les factures.</p>
      </div>

      <div>
        <Label htmlFor="profil-lineaire">Accroche / Linéaire</Label>
        <Input
          id="profil-lineaire"
          value={lineaire}
          onChange={(e) => setLineaire(e.target.value)}
          disabled={!canEdit}
          placeholder="ex. Votre santé, notre priorité"
        />
        <p className="mt-1 text-xs text-text-muted">Slogan ou accroche affiché sous le nom sur les factures.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="profil-phone-mobile">Téléphone mobile</Label>
          <Input
            id="profil-phone-mobile"
            value={phoneMobile}
            onChange={(e) => setPhoneMobile(e.target.value)}
            disabled={!canEdit}
            placeholder="+221 77 000 00 00"
          />
        </div>
        <div>
          <Label htmlFor="profil-phone-fixe">Téléphone fixe</Label>
          <Input
            id="profil-phone-fixe"
            value={phoneFixe}
            onChange={(e) => setPhoneFixe(e.target.value)}
            disabled={!canEdit}
            placeholder="+221 33 000 00 00"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="profil-email">Email de contact</Label>
        <Input
          id="profil-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!canEdit}
        />
      </div>

      {Object.keys(fieldErrors).length > 0 && (
        <div>
          {Object.values(fieldErrors).map((err, i) => (
            <FieldError key={i}>{err}</FieldError>
          ))}
        </div>
      )}

      {canEdit && (
        <div className="flex justify-end">
          <Button type="submit" disabled={updateStructure.isPending}>
            {updateStructure.isPending ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      )}
    </form>
  );
}

export function StructureProfilPage() {
  const { hasPermission } = useAuth();
  const structureQuery = useStructure();
  const canEdit = hasPermission("structures.update");

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Profil de la structure</h1>

      {structureQuery.isError ? (
        <ErrorState message={apiErrorMessage(structureQuery.error)} onRetry={() => structureQuery.refetch()} />
      ) : structureQuery.isLoading || !structureQuery.data ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          <LogoSection structure={structureQuery.data} canEdit={canEdit} />

          <Card>
            <CardHeader>
              <CardTitle>Coordonnées & identité</CardTitle>
            </CardHeader>
            <CardContent>
              <ProfilForm structure={structureQuery.data} canEdit={canEdit} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

