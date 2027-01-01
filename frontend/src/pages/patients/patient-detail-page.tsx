import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Droplet,
  FlaskConical,
  LoaderCircle,
  Pencil,
  Phone,
  Receipt,
  Scan,
  Send,
  Shield,
  Stethoscope,
  User,
} from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ConsultationForm } from "@/components/clinical/consultation-form";
import { PerformedActsCard } from "@/components/facturation/performed-acts-card";
import { InvoicePrintButton } from "@/components/facturation/invoice-print-button";
import { PatientEditDialog } from "@/pages/patients/patient-edit-dialog";
import { PrescribeImagingOrderDialog } from "@/components/imagerie/prescribe-imaging-order-dialog";
import { PrescribeLabOrderDialog } from "@/components/laboratoire/prescribe-lab-order-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/loading-state";
import { useAuth } from "@/hooks/use-auth";
import { useInvoices } from "@/hooks/use-invoices";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-error";
import { age, formatDate } from "@/lib/datetime";

function isMinor(birthDate: string): boolean {
  const today = new Date();
  const dob = new Date(birthDate);
  const a = today.getFullYear() - dob.getFullYear() - (
    today.getMonth() < dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate()) ? 1 : 0
  );
  return a < 18;
}
import { cn } from "@/lib/utils";
import { PatientHospitalizationPanel } from "@/pages/patients/patient-hospitalization-panel";
import { PatientTimeline } from "@/pages/patients/patient-timeline";
import { PatientVitalsPanel } from "@/pages/patients/patient-vitals-panel";
import { INVOICE_STATUS_BADGE, INVOICE_STATUS_LABEL } from "@/pages/facturation/facturation-status";
import { SPECIALTY_UI_REGISTRY } from "@/lib/specialty-registry";
import type { Consultation, Paginated, Patient, QueueEntry, TimelineEvent } from "@/types/api";
import { formatMontant } from "@/lib/format";

type Tab = "synthese" | "clinique" | "facturation" | "infos";

const TABS: { id: Tab; label: string; shortLabel?: string; Icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "synthese", label: "Synthèse", Icon: Activity },
  { id: "clinique", label: "Clinique", Icon: Stethoscope },
  { id: "facturation", label: "Facturation", Icon: Receipt },
  { id: "infos", label: "Infos patient", shortLabel: "Infos", Icon: User },
];

export function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const patientId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasRole, hasPermission, hasModule } = useAuth();
  const queryClient = useQueryClient();
  const [starting, setStarting] = useState(false);
  const [labDialogOpen, setLabDialogOpen] = useState(false);
  const [imagingDialogOpen, setImagingDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("synthese");

  const queueEntry = (location.state as { queueEntry?: QueueEntry } | null)?.queueEntry ?? null;

  const patientQuery = useQuery({
    queryKey: ["patients", patientId],
    queryFn: async () => {
      const { data } = await api.get<{ data: Patient }>(`/patients/${patientId}`);
      return data.data;
    },
    enabled: Number.isFinite(patientId),
  });

  const timelineQuery = useQuery({
    queryKey: ["patients", patientId, "timeline"],
    queryFn: async () => {
      const { data } = await api.get<{ data: TimelineEvent[] }>(`/patients/${patientId}/timeline`);
      return data.data;
    },
    enabled: Number.isFinite(patientId),
  });

  const openConsultationQuery = useQuery({
    queryKey: ["consultations", "open", patientId, user?.id],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Consultation>>("/consultations", {
        params: { patient_id: patientId, practitioner_id: user!.id, status: "en_cours" },
      });
      return data.data[0] ?? null;
    },
    enabled: Boolean(user) && hasRole("medecin") && Number.isFinite(patientId),
  });

  const canViewInvoices = hasPermission("facturation.view");
  const invoicesQuery = useInvoices({ patient_id: patientId }, canViewInvoices);

  const sendActivation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ message: string }>(`/patients/${patientId}/portal/send-activation`);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["patients", patientId] }),
  });

  if (!Number.isFinite(patientId)) {
    return <ErrorState message="Identifiant patient invalide." />;
  }

  const visibleSpecialties = Object.values(SPECIALTY_UI_REGISTRY).filter(
    (meta) => hasModule(meta.type) && hasPermission(meta.viewPermission),
  );

  const patient = patientQuery.data;

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text"
      >
        <ArrowLeft size={14} />
        Retour
      </button>

      {/* ── Bandeau patient ── */}
      {patientQuery.isLoading && (
        <Card className="p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="mt-3 h-4 w-64" />
        </Card>
      )}

      {patientQuery.isError && (
        <ErrorState message={apiErrorMessage(patientQuery.error)} onRetry={() => patientQuery.refetch()} />
      )}

      {patient && (
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            {/* Identité */}
            <div className="min-w-0">
              <h1 className="font-heading text-xl font-semibold text-text">
                {patient.first_name} {patient.last_name}
              </h1>
              <p className="mt-0.5 font-tabular text-xs text-text-subtle">
                {patient.patient_number} · {patient.sex === "M" ? "Homme" : "Femme"} · {age(patient.birth_date)} ans
              </p>
              {patient.phone && (
                <p className="mt-1 flex items-center gap-1 text-xs text-text-muted">
                  <Phone size={11} />
                  {patient.phone}
                </p>
              )}
            </div>
            {/* Badges + actions */}
            <div className="flex flex-wrap items-center gap-2">
              {isMinor(patient.birth_date) && (
                <Badge status="warning" dot={false}>
                  <Shield size={11} />
                  Mineur
                </Badge>
              )}
              {patient.medical_info?.blood_group && (
                <Badge status="accent" dot={false}>
                  <Droplet size={11} />
                  {patient.medical_info.blood_group}
                </Badge>
              )}
              {(patient.allergies ?? []).map((allergy) => (
                <Badge key={allergy.id} status="danger">
                  <AlertTriangle size={11} />
                  {allergy.allergen}
                </Badge>
              ))}
              <Badge status={patient.portal_activated_at ? "success" : "neutral"} dot={false}>
                Portail {patient.portal_activated_at ? "actif" : "inactif"}
              </Badge>
              {hasPermission("patients.update") && (
                <Button size="sm" variant="secondary" onClick={() => setEditDialogOpen(true)}>
                  <Pencil size={14} />
                  Modifier
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {patient && (
        <PatientEditDialog open={editDialogOpen} onOpenChange={setEditDialogOpen} patient={patient} />
      )}

      {/* ── Navigation par onglets ── */}
      {patient && (
        // Sur téléphone, quatre parts égales avec l'icône au-dessus du nom :
        // tous les onglets restent visibles sans élargir la page.
        <div className="grid grid-cols-4 border-b border-border sm:flex sm:gap-1">
          {TABS.map(({ id: tabId, label, shortLabel, Icon }) => (
            <button
              key={tabId}
              type="button"
              aria-pressed={activeTab === tabId}
              onClick={() => setActiveTab(tabId)}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 border-b-2 px-0.5 py-2.5 text-xs font-medium transition-colors sm:flex-row sm:gap-1.5 sm:px-4 sm:text-sm",
                activeTab === tabId
                  ? "border-accent text-accent"
                  : "border-transparent text-text-muted hover:text-text",
              )}
            >
              <Icon size={14} />
              {shortLabel ? (
                <>
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{label}</span>
                </>
              ) : (
                label
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── Onglet : Synthèse ── */}
      {patient && activeTab === "synthese" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Chronologie médicale</CardTitle>
              </CardHeader>
              <CardContent>
                {timelineQuery.isLoading && (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                )}
                {timelineQuery.isError && (
                  <ErrorState
                    message={apiErrorMessage(timelineQuery.error)}
                    onRetry={() => timelineQuery.refetch()}
                  />
                )}
                {timelineQuery.data && <PatientTimeline events={timelineQuery.data} />}
              </CardContent>
            </Card>

            {timelineQuery.data && <PatientVitalsPanel events={timelineQuery.data} />}
          </div>

          {hasModule("hospitalisation") && <PatientHospitalizationPanel patientId={patientId} />}
        </div>
      )}

      {/* ── Onglet : Clinique ── */}
      {patient && activeTab === "clinique" && (
        <div className="space-y-4">
          {visibleSpecialties.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {visibleSpecialties.map((meta) => {
                const Icon = meta.icon;
                return (
                  <Button
                    key={meta.type}
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(meta.route(patientId))}
                  >
                    <Icon size={14} />
                    {meta.label}
                  </Button>
                );
              })}
            </div>
          )}

          {hasRole("medecin") && (
            <>
              {(hasModule("laboratoire") || hasModule("imagerie")) && (
                <div className="flex flex-wrap justify-end gap-2">
                  {hasModule("laboratoire") && (
                    <Button variant="secondary" size="sm" onClick={() => setLabDialogOpen(true)}>
                      <FlaskConical size={14} />
                      Prescrire une analyse
                    </Button>
                  )}
                  {hasModule("imagerie") && (
                    <Button variant="secondary" size="sm" onClick={() => setImagingDialogOpen(true)}>
                      <Scan size={14} />
                      Prescrire un examen d'imagerie
                    </Button>
                  )}
                </div>
              )}

              {openConsultationQuery.data ? (
                <ConsultationForm
                  patientId={patientId}
                  practitionerId={user!.id}
                  siteId={openConsultationQuery.data.site_id}
                  queueEntryId={queueEntry?.status === "en_consultation" ? null : (queueEntry?.id ?? null)}
                  existingConsultation={openConsultationQuery.data}
                />
              ) : starting ? (
                <ConsultationForm
                  patientId={patientId}
                  practitionerId={user!.id}
                  siteId={queueEntry?.site_id ?? null}
                  queueEntryId={queueEntry?.id ?? null}
                />
              ) : (
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-text">Nouvelle consultation</p>
                      <p className="text-xs text-text-muted">Démarrer une consultation pour ce patient.</p>
                    </div>
                    <Button onClick={() => setStarting(true)}>
                      <Stethoscope size={15} />
                      Démarrer la consultation
                    </Button>
                  </div>
                </Card>
              )}

              <PrescribeLabOrderDialog
                open={labDialogOpen}
                onOpenChange={setLabDialogOpen}
                patientId={patientId}
                fixedSiteId={openConsultationQuery.data?.site_id ?? queueEntry?.site_id ?? undefined}
                practitionerId={user!.id}
                consultationId={null}
                onCreated={() => queryClient.invalidateQueries({ queryKey: ["patients", patientId, "timeline"] })}
              />
              <PrescribeImagingOrderDialog
                open={imagingDialogOpen}
                onOpenChange={setImagingDialogOpen}
                patientId={patientId}
                fixedSiteId={openConsultationQuery.data?.site_id ?? queueEntry?.site_id ?? undefined}
                practitionerId={user!.id}
                consultationId={null}
                onCreated={() => queryClient.invalidateQueries({ queryKey: ["patients", patientId, "timeline"] })}
              />
            </>
          )}

          {!hasRole("medecin") && visibleSpecialties.length === 0 && (
            <Card className="p-8 text-center">
              <p className="text-sm text-text-muted">Aucune action clinique disponible pour votre rôle.</p>
            </Card>
          )}
        </div>
      )}

      {/* ── Onglet : Facturation ── */}
      {patient && activeTab === "facturation" && (
        <div className="space-y-3">
          <PerformedActsCard patientId={patientId} />
          {canViewInvoices && invoicesQuery.isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}
          {canViewInvoices && invoicesQuery.isError && (
            <ErrorState
              message={apiErrorMessage(invoicesQuery.error)}
              onRetry={() => invoicesQuery.refetch()}
            />
          )}
          {invoicesQuery.data && invoicesQuery.data.data.length === 0 && (
            <Card className="p-8 text-center">
              <Receipt size={32} className="mx-auto mb-3 text-text-subtle" />
              <p className="text-sm text-text-muted">Aucune facture pour ce patient.</p>
            </Card>
          )}
          {invoicesQuery.data && invoicesQuery.data.data.length > 0 && (
            <Card>
              <div className="divide-y divide-border">
                {invoicesQuery.data.data.map((invoice) => (
                  <div
                    key={invoice.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-tabular text-sm font-medium text-text">{invoice.numero}</p>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {formatDate(invoice.date_emission)}
                        {invoice.site && <> · {invoice.site.name}</>}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-tabular text-sm font-medium text-text">
                        {formatMontant(invoice.montant_total)}
                      </span>
                      <Badge status={INVOICE_STATUS_BADGE[invoice.statut]} dot={false}>
                        {INVOICE_STATUS_LABEL[invoice.statut]}
                      </Badge>
                      <InvoicePrintButton invoice={invoice} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── Onglet : Infos patient ── */}
      {patient && activeTab === "infos" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Contact */}
          <Card>
            <CardHeader>
              <CardTitle>Coordonnées</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <InfoRow label="Date de naissance" value={formatDate(patient.birth_date)} />
              <InfoRow label="Téléphone" value={patient.phone} />
              <InfoRow label="Email" value={patient.email} />
              <InfoRow label="Adresse" value={patient.address} />
              <InfoRow label="Profession" value={patient.profession} />
              <InfoRow label="Nationalité" value={patient.nationality} />
            </CardContent>
          </Card>

          {/* Contact d'urgence */}
          <Card>
            <CardHeader>
              <CardTitle>Contact d'urgence</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <InfoRow label="Nom" value={patient.emergency_contact_name} />
              <InfoRow label="Téléphone" value={patient.emergency_contact_phone} />
              <InfoRow label="Lien" value={patient.emergency_contact_relationship} />
            </CardContent>
          </Card>

          {/* Tuteur légal (mineur) */}
          {(isMinor(patient.birth_date) || patient.legal_guardian_name) && (
            <Card className="border-warning/30 bg-warning/5 md:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield size={15} className="text-warning" />
                  Tuteur légal
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {patient.legal_guardian_name ? (
                  <>
                    <InfoRow label="Nom" value={patient.legal_guardian_name} />
                    <InfoRow label="Téléphone" value={patient.legal_guardian_phone} />
                    <InfoRow label="Lien" value={patient.legal_guardian_relationship} />
                  </>
                ) : (
                  <p className="text-xs text-warning">
                    Ce patient est mineur. Aucun tuteur légal n'a été renseigné — utilisez « Modifier » pour l'ajouter.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Portail patient */}
          {hasPermission("patients.update") && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Portail patient</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Badge status={patient.portal_activated_at ? "success" : "neutral"} dot={false}>
                      {patient.portal_activated_at ? "Activé" : "Non activé"}
                    </Badge>
                    {patient.portal_activated_at && (
                      <span className="text-xs text-text-muted">
                        depuis le {formatDate(patient.portal_activated_at)}
                      </span>
                    )}
                  </div>
                  {!patient.portal_activated_at && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => sendActivation.mutate()}
                      disabled={sendActivation.isPending}
                    >
                      {sendActivation.isPending ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Send size={14} />
                      )}
                      {sendActivation.isSuccess ? "Lien envoyé" : "Envoyer le lien d'activation"}
                    </Button>
                  )}
                </div>
                {sendActivation.isError && (
                  <p className="mt-2 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    {apiErrorMessage(sendActivation.error)}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <span className="w-28 shrink-0 text-text-muted sm:w-36">{label}</span>
      <span className="min-w-0 break-words text-text">{value}</span>
    </div>
  );
}
