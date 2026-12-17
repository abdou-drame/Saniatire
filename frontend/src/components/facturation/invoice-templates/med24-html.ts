import { montantEnLettresFCFA } from '@/lib/number-to-words-fr';
import type { InvoicePrintData } from './template-registry';

const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace(/\/api$/, '')
  ?? (import.meta.env.PROD ? 'https://api.salihahealth.com' : 'http://127.0.0.1:8000');

function resolveLogoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${API_BASE}/storage/${path}`;
}

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmt(n: number | string | null | undefined): string {
  return Number(n ?? 0).toLocaleString('fr-FR');
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return 'â€”';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

const MODE_LABELS: Record<string, string> = {
  especes: 'Cash', carte: 'Carte bancaire', virement: 'Virement', mobile_money: 'Mobile Money',
};
const STATUT_LABELS: Record<string, string> = {
  brouillon: 'Brouillon', emise: 'Ã‰mise', payee: 'PayÃ©', partiellement_payee: 'Part. payÃ©e', annulee: 'AnnulÃ©e',
};
const ITEM_STATUT_LABELS: Record<string, string> = {
  brouillon: 'En attente', emise: 'Ã‰mis', payee: 'PayÃ©', partiellement_payee: 'Part. payÃ©', annulee: 'AnnulÃ©',
};
const CATEGORIE_LABELS: Record<string, string> = {
  consultation: 'Consultation', laboratoire: 'Laboratoire', imagerie: 'Imagerie',
  pharmacie: 'Pharmacie', hospitalisation: 'Hospitalisation', acte: 'Actes mÃ©dicaux', soins: 'Soins infirmiers',
};

export function generateMed24Html(data: InvoicePrintData): string {
  const { invoice, structure } = data;

  const name       = structure.trade_name || structure.legal_name;
  const phone      = structure.phone ?? '';
  const phoneFixe  = structure.phone_fixe ?? '';
  const email      = structure.email ?? '';
  const lineaire   = structure.lineaire ?? '';
  const agrement   = structure.registration_number ?? '';
  const taxNum     = structure.tax_number ?? agrement;
  const currency   = structure.currency ?? 'FCFA';
  const logo       = resolveLogoUrl(structure.logo_path);

  const totalPaid    = (invoice.payments ?? []).reduce((s, p) => s + Number(p.montant), 0);
  const resteAPayer  = Math.max(0, Number(invoice.montant_total) - totalPaid);
  const partAss      = Number(invoice.montant_part_assurance ?? 0);
  const partPat      = Number(invoice.montant_part_patient ?? 0);
  const montantTotal = Number(invoice.montant_total ?? 0);

  const statutLabel     = STATUT_LABELS[invoice.statut] ?? invoice.statut;
  const itemStatutLabel = ITEM_STATUT_LABELS[invoice.statut] ?? invoice.statut;
  const modePaiement    = invoice.payments?.[0]?.mode_paiement
    ? (MODE_LABELS[invoice.payments[0].mode_paiement] ?? invoice.payments[0].mode_paiement)
    : 'â€”';

  const categories = [...new Set((invoice.items ?? []).map(i => i.categorie).filter(Boolean))];
  const service = categories.map(c => CATEGORIE_LABELS[c!] ?? c).join(', ') || 'â€”';

  const patientName = invoice.patient
    ? `${invoice.patient.first_name} ${invoice.patient.last_name}`.toUpperCase()
    : 'â€”';

  const itemRows = (invoice.items ?? []).map(item => `
    <tr>
      <td style="padding:5px 8px;border:1px solid #bbb;text-align:center;">${esc(itemStatutLabel)}</td>
      <td style="padding:5px 8px;border:1px solid #bbb;text-align:center;">${esc(item.quantite)}</td>
      <td style="padding:5px 8px;border:1px solid #bbb;">${esc(item.libelle)}</td>
      <td style="padding:5px 8px;border:1px solid #bbb;text-align:right;">${fmt(item.prix_unitaire)}</td>
      <td style="padding:5px 8px;border:1px solid #bbb;text-align:right;">${fmt(item.montant_total)}</td>
    </tr>`).join('');

  const footerParts = [
    email && `Email : ${email}`,
    phone && `Tél mobile : ${phone}`,
    phoneFixe && `Tél fixe : ${phoneFixe}`,
    agrement && `Agrément : ${agrement}`,
  ].filter(Boolean).join(' &nbsp;|&nbsp; ');
  const footer = `<strong>${esc(name)}</strong>${lineaire ? ` &mdash; <em>${esc(lineaire)}</em>` : ''}<br/>${footerParts}`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <title>Facture ${esc(invoice.numero)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; background: #fff; }

    /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
       FILIGRANE â€” couvre tout le corps (core)
    â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
    .wm {
      position: fixed;
      /* CentrÃ© verticalement sur la zone core (~40â€“90% de la page) */
      top: 42%; left: 50%;
      transform: translate(-50%, -50%);
      width: 75%;          /* large */
      opacity: 0.07;
      z-index: 0;
      pointer-events: none;
    }
    .wm img { width: 100%; display: block; }

    /* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
       MISE EN PAGE GÃ‰NÃ‰RALE
    â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
    .page {
      position: relative;
      z-index: 1;
      width: 210mm;
      min-height: 297mm;
      display: flex;
      flex-direction: column;
      padding: 12mm 15mm 24mm;
    }

    /* â”€â”€â”€â”€â”€ HEADER â”€â”€â”€â”€â”€ */
    .header {
      padding-bottom: 12px;
      margin-bottom: 4px;
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }
    .header-logo { width: 84px; min-width: 84px; height: 84px; object-fit: contain; }
    .header-logo-ph { width: 84px; min-width: 84px; }
    .header-info { flex: 1; text-align: center; }
    .header-name { font-size: 22px; font-weight: 900; line-height: 1.1; margin-bottom: 5px; }
    .header-coords { font-size: 10.5px; line-height: 1.9; }
    .header-date { font-size: 10.5px; white-space: nowrap; padding-top: 2px; text-align: right; }

    /* â”€â”€â”€â”€â”€ META â”€â”€â”€â”€â”€ */
    .meta { font-size: 10.5px; margin: 7px 0; }

    /* â”€â”€â”€â”€â”€ NUMÃ‰RO FACTURE â”€â”€â”€â”€â”€ */
    .inv-num {
      text-align: center;
      font-size: 15px;
      font-weight: bold;
      letter-spacing: 0.5px;
      margin: 28mm 0 16px;
    }

    /* â”€â”€â”€â”€â”€ BLOC PATIENT (3 colonnes, sans bordure) â”€â”€â”€â”€â”€ */
    .patient {
      display: flex;
      margin-bottom: 14px;
      font-size: 10.5px;
    }
    .p-col { }
    .p-lbl { font-weight: bold; color: #333; }
    .p-val { font-size: 11.5px; font-weight: bold; margin-bottom: 5px; }

    /* â”€â”€â”€â”€â”€ CORE : espace avant le tableau â”€â”€â”€â”€â”€ */
    .core { flex: 1; }

    /* â”€â”€â”€â”€â”€ TABLEAU â”€â”€â”€â”€â”€ */
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    thead th {
      background: #1a1a1a; color: #fff;
      padding: 6px 7px; border: 1px solid #111;
      text-align: center; font-weight: bold;
    }
    thead th.left { text-align: left; }
    tbody tr:nth-child(even) { background: #f3f3f3; }

    .sum-lbl {
      text-align: right; font-weight: bold;
      padding: 5px 10px 5px 8px;
      border: 1px solid #bbb;
    }
    .sum-val {
      text-align: right; padding: 5px 8px;
      border: 1px solid #bbb;
    }

    /* â”€â”€â”€â”€â”€ MONTANT EN LETTRES â”€â”€â”€â”€â”€ */
    .amount-words { font-size: 10.5px; font-style: italic; margin: 11px 0 22px; }
    .amount-words strong { font-style: normal; }

    /* â”€â”€â”€â”€â”€ SIGNATURES â”€â”€â”€â”€â”€ */
    .sigs { display: flex; justify-content: space-between; margin-top: 8px; }
    .sig { font-size: 10.5px; }
    .sig p { font-weight: bold; margin-bottom: 38px; }
    .sig-line { width: 150px; border-top: 1px solid #333; }

    /* â”€â”€â”€â”€â”€ FOOTER â”€â”€â”€â”€â”€ */
    .footer {
      position: fixed; bottom: 10mm; left: 15mm; right: 15mm;
      text-align: center; font-size: 9.5px; color: #555;
      border-top: 1px solid #ccc; padding-top: 4px;
    }

    @media print {
      .footer { position: fixed; }
      .wm     { position: fixed; }
    }
  </style>
</head>
<body>

  <!-- â•â•â• FILIGRANE â•â•â• -->
  ${logo
    ? `<div class="wm"><img src="${logo}" alt="" onerror="this.parentNode.style.display='none'"/></div>`
    : `<!-- pas de logo -->` }

  <div class="page">

    <!-- â•â•â•â•â•â•â•â•â•â•â•â• HEADER â•â•â•â•â•â•â•â•â•â•â•â• -->
    <div class="header">
      ${logo
        ? `<img class="header-logo" src="${logo}" alt="" onerror="this.style.display='none'"/>`
        : `<div class="header-logo-ph"></div>`}
      <div class="header-info">
        <div class="header-name">${esc(name)}</div>
        <div class="header-coords">
          ${phone ? `TÃ©l : ${esc(phone)}<br/>` : ''}
          ${email ? `EMAIL : ${esc(email)}<br/>` : ''}
          ${taxNum ? `NÂ°contribuable : ${esc(taxNum)}` : ''}
        </div>
      </div>
      <div class="header-date">
        Date : ${fmtDate(invoice.date_emission)}
      </div>
    </div>

    <!-- â•â•â•â•â•â•â•â•â•â•â•â• NUMÃ‰RO FACTURE â•â•â•â•â•â•â•â•â•â•â•â• -->
    <div class="inv-num">FACTURE : ${esc(invoice.numero)}</div>

    <!-- â•â•â•â•â•â•â•â•â•â•â•â• BLOC PATIENT â•â•â•â•â•â•â•â•â•â•â•â• -->
    <div class="patient">
      <!-- Col 1 : Nom + Service -->
      <div class="p-col" style="flex:2.2;">
        <div class="p-lbl">Nom et prÃ©nom :</div>
        <div class="p-val">${esc(patientName)}</div>
        <div class="p-lbl">Service :</div>
        <div>${esc(service)}</div>
      </div>
      <!-- Col 2 : Type -->
      <div class="p-col" style="flex:1.3;">
        <div class="p-lbl">Type de facture :</div>
        <div class="p-val">Soins</div>
      </div>
      <!-- Col 3 : Mode + Statut -->
      <div class="p-col" style="flex:1.5; text-align:right;">
        <div class="p-lbl">Moyen de paiement :</div>
        <div class="p-val">${esc(modePaiement)}</div>
        <div class="p-lbl">Statut facture :</div>
        <div>${esc(statutLabel)}</div>
      </div>
    </div>

    <!-- â•â•â•â•â•â•â•â•â•â•â•â• CORE : TABLEAU â•â•â•â•â•â•â•â•â•â•â•â• -->
    <div class="core">
      <table>
        <thead>
          <tr>
            <th style="width:11%">Statut</th>
            <th style="width:7%">Qte</th>
            <th class="left" style="width:46%">DÃ©signation</th>
            <th style="width:18%">P.U<br/>(${esc(currency)})</th>
            <th style="width:18%">P.TOTAL<br/>(${esc(currency)})</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}

          <tr>
            <td colspan="3" class="sum-lbl">Totaux</td>
            <td class="sum-val">${fmt(partAss)}</td>
            <td class="sum-val">${fmt(resteAPayer)}</td>
          </tr>
          <tr>
            <td colspan="4" class="sum-lbl">Ticket modÃ©rateur</td>
            <td class="sum-val">${partAss > 0 ? fmt(partPat) : ''}</td>
          </tr>
          <tr>
            <td colspan="4" class="sum-lbl">Montant PayÃ©</td>
            <td class="sum-val" style="font-weight:bold;">${fmt(totalPaid > 0 ? totalPaid : montantTotal)}</td>
          </tr>
        </tbody>
      </table>

      <!-- Montant en lettres -->
      <div class="amount-words">
        ArrÃªtÃ©e la prÃ©sente facture Ã  la somme de :
        <strong>${esc(montantEnLettresFCFA(montantTotal))}</strong>
      </div>

      <!-- Signatures -->
      <div class="sigs">
        <div class="sig">
          <p>Signature Caisse</p>
          <div class="sig-line"></div>
        </div>
        <div class="sig" style="text-align:right;">
          <p>Signature patient</p>
          <div class="sig-line" style="margin-left:auto;"></div>
        </div>
      </div>
    </div>

  </div><!-- /page -->

  <!-- â•â•â•â•â•â•â•â•â•â•â•â• FOOTER â•â•â•â•â•â•â•â•â•â•â•â• -->
  <div class="footer">${footer}</div>

</body>
</html>`;
}


