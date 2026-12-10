<?php

namespace Database\Seeders;

use App\Domain\Caisse\Models\Payment;
use App\Domain\Facturation\Models\Invoice;
use App\Domain\Patient\Models\Patient;
use App\Domain\Structure\Models\Site;
use App\Domain\Structure\Models\Structure;
use App\Domain\User\Models\User;
use Illuminate\Database\Seeder;

/**
 * Crée la structure MED 24 avec un compte admin + des factures
 * pour tester le template d'impression.
 */
class Med24TestSeeder extends Seeder
{
    public function run(): void
    {
        // ── Structure ────────────────────────────────────────────────────────
        $structure = Structure::query()->firstOrCreate(
            ['code' => 'MED-24'],
            [
                'legal_name'          => 'Cabinet médical MED 24',
                'trade_name'          => 'Cabinet médical MED 24',
                'type'                => 'cabinet',
                'address'             => 'Dakar, Sénégal',
                'city'                => 'Dakar',
                'country'             => 'Sénégal',
                'phone'               => '33 857 26 59 / 78 582 92 29',
                'email'               => 'cabinetmedicalmed24@gmail.com',
                'tax_number'          => '001055 MSAS/DGES/DEPrS/DRC',
                'currency'            => 'XOF',
                'locale'              => 'fr',
                'is_active'           => true,
            ]
        );

        $site = Site::query()->firstOrCreate(
            ['structure_id' => $structure->id, 'name' => 'Siège MED 24'],
            ['address' => 'Dakar', 'city' => 'Dakar', 'is_active' => true]
        );

        // ── Utilisateurs ─────────────────────────────────────────────────────
        $accounts = [
            ['role' => 'administrateur', 'first_name' => 'Fatima',   'last_name' => 'Diallo',   'email' => 'admin@med24.test'],
            ['role' => 'medecin',        'first_name' => 'Moussa',    'last_name' => 'Ndiaye',   'email' => 'medecin@med24.test'],
            ['role' => 'caissier',       'first_name' => 'Aïssatou',  'last_name' => 'Sarr',     'email' => 'caissier@med24.test'],
            ['role' => 'secretaire',     'first_name' => 'Ibrahima',  'last_name' => 'Fall',     'email' => 'secretaire@med24.test'],
        ];

        $caissier = null;
        foreach ($accounts as $data) {
            $user = User::query()->firstOrCreate(
                ['email' => $data['email']],
                [
                    'structure_id' => $structure->id,
                    'first_name'   => $data['first_name'],
                    'last_name'    => $data['last_name'],
                    'phone'        => '+221 77 000 00 00',
                    'password'     => 'password',
                    'is_active'    => true,
                ]
            );
            if (! $user->hasRole($data['role'])) {
                $user->assignRole($data['role']);
            }
            $user->sites()->syncWithoutDetaching([$site->id]);

            if ($data['role'] === 'caissier') {
                $caissier = $user;
            }
        }

        // ── Patients ─────────────────────────────────────────────────────────
        $patientsData = [
            ['first_name' => 'Aminata',   'last_name' => 'Ndiaye',   'sex' => 'F', 'phone' => '77 100 00 01'],
            ['first_name' => 'Cheikh',    'last_name' => 'Diop',     'sex' => 'M', 'phone' => '77 100 00 02'],
            ['first_name' => 'Mariama',   'last_name' => 'Bâ',       'sex' => 'F', 'phone' => '77 100 00 03'],
            ['first_name' => 'Ousmane',   'last_name' => 'Sow',      'sex' => 'M', 'phone' => '77 100 00 04'],
        ];

        $patients = [];
        foreach ($patientsData as $pd) {
            $patients[] = Patient::query()->firstOrCreate(
                ['structure_id' => $structure->id, 'first_name' => $pd['first_name'], 'last_name' => $pd['last_name']],
                [
                    'sex'        => $pd['sex'],
                    'phone'      => $pd['phone'],
                    'birth_date' => '1985-01-01',
                ]
            );
        }

        // ── Factures ─────────────────────────────────────────────────────────
        $this->makeInvoice($structure, $site, $patients[0], $caissier, [
            ['libelle' => 'Consultation générale',    'categorie' => 'consultation', 'prix' => 5000,  'qte' => 1],
            ['libelle' => 'Numération Formule Sanguine', 'categorie' => 'laboratoire',  'prix' => 8000,  'qte' => 1],
            ['libelle' => 'Pansement complexe',       'categorie' => 'soins',        'prix' => 3500,  'qte' => 2],
        ], 'payee', 'especes', now()->subDays(2));

        $this->makeInvoice($structure, $site, $patients[1], $caissier, [
            ['libelle' => 'Consultation spécialisée',  'categorie' => 'consultation', 'prix' => 10000, 'qte' => 1],
            ['libelle' => 'Échographie abdominale',    'categorie' => 'imagerie',     'prix' => 25000, 'qte' => 1],
        ], 'emise', null, now()->subDays(7));

        $this->makeInvoice($structure, $site, $patients[2], null, [
            ['libelle' => 'Consultation générale',    'categorie' => 'consultation', 'prix' => 5000,  'qte' => 1],
            ['libelle' => 'Glycémie à jeun',          'categorie' => 'laboratoire',  'prix' => 2500,  'qte' => 1],
            ['libelle' => 'Créatininémie',            'categorie' => 'laboratoire',  'prix' => 3000,  'qte' => 1],
            ['libelle' => 'Paracétamol 500mg x 10',  'categorie' => 'pharmacie',    'prix' => 1500,  'qte' => 2],
        ], 'brouillon', null, now());

        $this->makeInvoice($structure, $site, $patients[3], $caissier, [
            ['libelle' => 'Consultation d\'urgence',  'categorie' => 'consultation', 'prix' => 8000,  'qte' => 1],
            ['libelle' => 'Suture plaie',             'categorie' => 'acte',         'prix' => 15000, 'qte' => 1],
            ['libelle' => 'Pansement simple',         'categorie' => 'soins',        'prix' => 2000,  'qte' => 3],
        ], 'partiellement_payee', 'mobile_money', now()->subDays(1));

        $this->command->info('✓ MED 24 seedé : ' . count($accounts) . ' comptes, ' . count($patients) . ' patients, 4 factures.');
        $this->command->table(
            ['Rôle', 'Email', 'Mot de passe'],
            collect($accounts)->map(fn ($a) => [$a['role'], $a['email'], 'password'])->toArray()
        );
    }

    private function makeInvoice(
        Structure $structure,
        Site $site,
        Patient $patient,
        ?User $caissier,
        array $lines,
        string $statut,
        ?string $modePaiement,
        \Carbon\Carbon $date,
    ): Invoice {
        $total = collect($lines)->sum(fn ($l) => $l['prix'] * $l['qte']);

        $invoice = Invoice::create([
            'structure_id'          => $structure->id,
            'site_id'               => $site->id,
            'patient_id'            => $patient->id,
            'date_emission'         => $date->toDateString(),
            'montant_total'         => $total,
            'montant_part_patient'  => $total,
            'montant_part_assurance'=> 0,
            'statut'                => $statut,
        ]);

        foreach ($lines as $line) {
            $invoice->items()->create([
                'libelle'                  => $line['libelle'],
                'categorie'               => $line['categorie'],
                'quantite'                => $line['qte'],
                'prix_unitaire'           => $line['prix'],
                'montant_total'           => $line['prix'] * $line['qte'],
                'taux_couverture_applique'=> null,
                'montant_assurance'       => 0,
                'montant_patient'         => $line['prix'] * $line['qte'],
            ]);
        }

        if ($statut === 'payee' && $caissier && $modePaiement) {
            Payment::create([
                'structure_id'   => $structure->id,
                'site_id'        => $site->id,
                'invoice_id'     => $invoice->id,
                'cash_session_id'=> null,
                'caissier_id'    => $caissier->id,
                'mode_paiement'  => $modePaiement,
                'montant'        => $total,
                'paid_at'        => $date,
            ]);
        } elseif ($statut === 'partiellement_payee' && $caissier && $modePaiement) {
            Payment::create([
                'structure_id'   => $structure->id,
                'site_id'        => $site->id,
                'invoice_id'     => $invoice->id,
                'cash_session_id'=> null,
                'caissier_id'    => $caissier->id,
                'mode_paiement'  => $modePaiement,
                'montant'        => intval($total * 0.5),
                'paid_at'        => $date,
            ]);
        }

        return $invoice;
    }
}
