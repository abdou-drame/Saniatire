<?php

namespace Tests\Feature;

use App\Domain\Consultation\Models\Consultation;
use App\Domain\Facturation\Models\BillableItem;
use App\Domain\Facturation\Models\PerformedAct;
use App\Domain\Facturation\Models\ServiceTariff;
use App\Domain\Laboratoire\Models\LabOrder;
use App\Domain\Laboratoire\Models\LabOrderItem;
use App\Domain\Laboratoire\Models\LoincCode;
use App\Domain\Patient\Models\Patient;
use App\Domain\Structure\Models\Site;
use App\Domain\Structure\Models\Structure;
use App\Domain\User\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TarifsParPrestationTest extends TestCase
{
    use RefreshDatabase;

    private Structure $structure;

    private Structure $autre;

    private Site $site;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->structure = Structure::factory()->create();
        $this->autre = Structure::factory()->create();
        $this->site = Site::factory()->for($this->structure)->create();
        $this->patient = Patient::factory()->for($this->structure)->create();
    }

    private function user(string $role, ?Structure $structure = null): User
    {
        $user = User::factory()->for($structure ?? $this->structure)->create();
        $user->assignRole($role);

        return $user;
    }

    private function tarif(string $categorie, string $libelle, int $prix, array $extra = [], ?Structure $structure = null): ServiceTariff
    {
        return ServiceTariff::factory()->for($structure ?? $this->structure)->create([
            'categorie' => $categorie, 'libelle' => $libelle, 'prix_unitaire' => $prix, ...$extra,
        ]);
    }

    /** Prescrit, prélève, valide et transmet chaque analyse par l'API. */
    private function transmettre(array $items): LabOrder
    {
        $medecin = $this->user('medecin');
        $technicien = $this->user('technicien_laboratoire');
        $biologiste = $this->user('biologiste');

        $orderId = $this->actingAs($medecin)->postJson('/api/lab-orders', [
            'site_id' => $this->site->id,
            'patient_id' => $this->patient->id,
            'prescriber_id' => $medecin->id,
            'items' => $items,
        ])->assertCreated()->json('data.id');

        $sampleId = $this->actingAs($technicien)->postJson("/api/lab-orders/{$orderId}/samples", [
            'barcode' => 'BC-'.$orderId, 'sample_type' => 'sang',
        ])->assertCreated()->json('data.id');

        foreach (LabOrder::findOrFail($orderId)->items as $item) {
            $resultId = $this->actingAs($technicien)->postJson("/api/lab-samples/{$sampleId}/results", [
                'lab_order_item_id' => $item->id, 'value' => '1',
            ])->assertCreated()->json('data.id');
            $this->actingAs($technicien)->patchJson("/api/lab-results/{$resultId}/validate-technique")->assertOk();
            $this->actingAs($biologiste)->patchJson("/api/lab-results/{$resultId}/validate-biologique")->assertOk();
            $this->actingAs($biologiste)->patchJson("/api/lab-results/{$resultId}/transmit")->assertOk();
        }

        return LabOrder::findOrFail($orderId);
    }

    public function test_each_analysis_is_billed_at_its_own_price(): void
    {
        $nfs = $this->tarif('laboratoire', 'NFS', 600);
        $tsh = $this->tarif('laboratoire', 'TSH', 700);
        $this->tarif('laboratoire', 'Analyse', 800, ['code' => 'LABORATOIRE_ANALYSE']);

        $order = $this->transmettre([['service_tariff_id' => $nfs->id], ['service_tariff_id' => $tsh->id]]);

        $this->assertSame('transmis', $order->status);
        $this->assertSame('done', $order->billing_status);
        $this->assertSame(
            ['NFS' => 600, 'TSH' => 700],
            BillableItem::orderBy('id')->get()->mapWithKeys(fn ($i) => [$i->libelle => (int) $i->montant_total])->all()
        );

        // Le rattrapage ne doit jamais refacturer la demande au tarif générique.
        $this->artisan('billing:backfill-missing')->assertSuccessful();
        $this->assertSame(2, BillableItem::count());
    }

    public function test_loinc_only_order_keeps_the_single_generic_price(): void
    {
        $this->tarif('laboratoire', 'Analyse', 800, ['code' => 'LABORATOIRE_ANALYSE']);
        $a = LoincCode::factory()->create();
        $b = LoincCode::factory()->create();

        $this->transmettre([['loinc_code_id' => $a->id], ['loinc_code_id' => $b->id]]);

        $this->assertSame(1, BillableItem::count());
        $this->assertEquals(800, BillableItem::first()->montant_total);
    }

    public function test_mixed_order_bills_priced_items_plus_one_generic_line(): void
    {
        $nfs = $this->tarif('laboratoire', 'NFS', 600);
        $this->tarif('laboratoire', 'Analyse', 800, ['code' => 'LABORATOIRE_ANALYSE']);

        $this->transmettre([['service_tariff_id' => $nfs->id], ['loinc_code_id' => LoincCode::factory()->create()->id]]);

        $this->assertEqualsCanonicalizing([600, 800], BillableItem::pluck('montant_total')->map(fn ($m) => (int) $m)->all());
    }

    public function test_consultation_uses_chosen_price_then_generic_fallback(): void
    {
        $gyneco = $this->tarif('consultation', 'Gynécologue', 1200);
        $this->tarif('consultation', 'Médecin général', 400, ['code' => 'CONSULTATION_GENERALE']);
        $medecin = $this->user('medecin');

        foreach ([[$gyneco->id, 1200], [null, 400]] as [$tarifId, $prix]) {
            $id = $this->actingAs($medecin)->postJson('/api/consultations', [
                'site_id' => $this->site->id, 'patient_id' => $this->patient->id,
                'practitioner_id' => $medecin->id, 'reason' => 'Contrôle', 'service_tariff_id' => $tarifId,
            ])->assertCreated()->assertJsonPath('data.service_tariff_id', $tarifId)->json('data.id');
            $this->postJson("/api/consultations/{$id}/close")->assertOk();

            $item = BillableItem::where('billable_type', Consultation::class)->where('billable_id', $id)->firstOrFail();
            $this->assertEquals($prix, $item->montant_total);
        }
    }

    public function test_open_consultation_stays_editable_after_its_tariff_is_deactivated(): void
    {
        $gyneco = $this->tarif('consultation', 'Gynécologue', 1200);
        $autre = $this->tarif('consultation', 'ORL', 1200, ['actif' => false]);
        $medecin = $this->user('medecin');
        $id = $this->actingAs($medecin)->postJson('/api/consultations', [
            'site_id' => $this->site->id, 'patient_id' => $this->patient->id,
            'practitioner_id' => $medecin->id, 'reason' => 'Contrôle', 'service_tariff_id' => $gyneco->id,
        ])->assertCreated()->json('data.id');
        $gyneco->update(['actif' => false]);

        $this->patchJson("/api/consultations/{$id}", ['reason' => 'Suivi', 'service_tariff_id' => $gyneco->id])->assertOk();
        $this->patchJson("/api/consultations/{$id}", ['service_tariff_id' => $autre->id])->assertJsonValidationErrorFor('service_tariff_id');
    }

    public function test_performed_act_is_billed_and_can_be_cancelled_until_invoiced(): void
    {
        $suture = $this->tarif('acte', 'Suture', 900);
        $infirmier = $this->user('infirmier');

        $act = $this->actingAs($infirmier)->postJson('/api/performed-acts', [
            'patient_id' => $this->patient->id, 'service_tariff_id' => $suture->id, 'quantite' => 2,
        ])->assertCreated()->json('data.id');
        $item = BillableItem::where('billable_type', PerformedAct::class)->firstOrFail();
        $this->assertEquals(1800, $item->montant_total);

        $invoice = $this->actingAs($this->user('comptable'))->postJson('/api/invoices', [
            'patient_id' => $this->patient->id, 'site_id' => $this->site->id, 'billable_item_ids' => [$item->id],
        ])->assertCreated()->json('data.id');
        $this->actingAs($infirmier)->postJson("/api/performed-acts/{$act}/cancel")->assertStatus(422);

        $this->actingAs($this->user('comptable'))->postJson("/api/invoices/{$invoice}/cancel")->assertOk();
        $this->actingAs($infirmier)->postJson("/api/performed-acts/{$act}/cancel")->assertOk();
        $this->assertSame('annulee', $item->fresh()->statut);
        $this->getJson("/api/performed-acts?patient_id={$this->patient->id}")->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_wrong_category_inactive_or_foreign_tariffs_are_rejected(): void
    {
        $medecin = $this->user('medecin');
        $refuses = [
            $this->tarif('laboratoire', 'NFS', 600),
            $this->tarif('acte', 'Ancien', 600, ['actif' => false]),
            $this->tarif('acte', 'Ailleurs', 600, [], $this->autre),
        ];

        foreach ($refuses as $tarif) {
            $this->actingAs($medecin)->postJson('/api/performed-acts', [
                'patient_id' => $this->patient->id, 'service_tariff_id' => $tarif->id,
            ])->assertJsonValidationErrorFor('service_tariff_id');
        }

        $this->actingAs($this->user('caissier'))->postJson('/api/performed-acts', [])->assertForbidden();
        $this->assertSame(0, BillableItem::count());
    }

    public function test_catalog_is_limited_to_the_structure_and_active_items(): void
    {
        $this->tarif('laboratoire', 'NFS', 600);
        $this->tarif('laboratoire', 'Analyse', 800, ['code' => 'LABORATOIRE_ANALYSE']);
        $this->tarif('laboratoire', 'Inactive', 600, ['actif' => false]);
        $this->tarif('laboratoire', 'Ailleurs', 600, [], $this->autre);

        $this->actingAs($this->user('medecin'))->getJson('/api/service-catalog?categorie=laboratoire')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.libelle', 'NFS');
        $this->getJson('/api/service-tariffs')->assertForbidden();
    }

    public function test_import_is_repeatable_isolated_and_protected(): void
    {
        $this->tarif('laboratoire', 'NFS', 1, [], $this->autre);
        $comptable = $this->user('comptable');
        $lignes = [
            ['categorie' => 'consultation', 'libelle' => 'Médecin général', 'prix_unitaire' => 400, 'code' => 'CONSULTATION_GENERALE'],
            ['categorie' => 'laboratoire', 'libelle' => 'NFS', 'prix_unitaire' => 600],
            ['categorie' => 'laboratoire', 'libelle' => 'N.F.S', 'prix_unitaire' => 750],
        ];

        $this->actingAs($comptable)->postJson('/api/service-tariffs/import', ['lignes' => $lignes])
            ->assertOk()->assertJsonPath('data', ['crees' => 3, 'modifies' => 0, 'inchanges' => 0]);
        $lignes[1]['prix_unitaire'] = 650;
        $this->postJson('/api/service-tariffs/import', ['lignes' => $lignes])
            ->assertOk()->assertJsonPath('data', ['crees' => 0, 'modifies' => 1, 'inchanges' => 2]);

        $this->getJson('/api/service-tariffs?per_page=1000')->assertOk()->assertJsonCount(3, 'data');
        $this->assertEquals(1, ServiceTariff::withoutGlobalScopes()->where('structure_id', $this->autre->id)->value('prix_unitaire'));

        $lignes[] = ['categorie' => 'acte', 'libelle' => 'Sans prix'];
        $this->postJson('/api/service-tariffs/import', ['lignes' => $lignes])->assertStatus(422);
        $this->actingAs($this->user('medecin'))->postJson('/api/service-tariffs/import', ['lignes' => $lignes])->assertForbidden();
    }

    public function test_products_import_updates_existing_products(): void
    {
        $ligne = ['nom_commercial' => 'Produit A', 'dci' => 'Substance', 'forme_galenique' => 'Injectable',
            'categorie' => 'medicament', 'unite_vente' => 'Ampoule', 'prix_vente_unitaire' => 300];
        $this->actingAs($this->user('gestionnaire_stock'));

        $this->postJson('/api/products/import', ['lignes' => [$ligne]])->assertOk()->assertJsonPath('data.crees', 1);
        $this->postJson('/api/products/import', ['lignes' => [[...$ligne, 'prix_vente_unitaire' => 350]]])
            ->assertOk()->assertJsonPath('data', ['crees' => 0, 'modifies' => 1, 'inchanges' => 0]);
        $this->postJson('/api/products/import', ['lignes' => [$ligne, $ligne]])->assertStatus(422);
    }

    public function test_used_tariff_cannot_be_deleted_and_duplicate_code_is_rejected(): void
    {
        $suture = $this->tarif('acte', 'Suture', 900, ['code' => 'ACTE-SUTURE']);
        $admin = $this->user('administrateur');
        $this->actingAs($admin)->postJson('/api/performed-acts', [
            'patient_id' => $this->patient->id, 'service_tariff_id' => $suture->id,
        ])->assertCreated();

        $this->deleteJson("/api/service-tariffs/{$suture->id}")->assertStatus(422);
        $this->postJson('/api/service-tariffs', ['code' => 'ACTE-SUTURE', 'categorie' => 'acte', 'libelle' => 'X', 'prix_unitaire' => 1])
            ->assertJsonValidationErrorFor('code');
        $this->postJson('/api/service-tariffs', ['categorie' => 'acte', 'libelle' => 'Suture', 'prix_unitaire' => 1])
            ->assertCreated()->assertJsonPath('data.code', 'ACTE-SUTURE-2');
    }

    public function test_prescribed_analysis_keeps_its_label_when_the_tariff_is_renamed(): void
    {
        $nfs = $this->tarif('laboratoire', 'NFS', 600);
        $order = $this->transmettre([['service_tariff_id' => $nfs->id]]);
        $nfs->update(['libelle' => 'Autre nom']);

        $this->assertSame('NFS', LabOrderItem::firstOrFail()->displayLabel());
        $this->actingAs($this->user('medecin'))->getJson("/api/lab-orders/{$order->id}")
            ->assertOk()->assertJsonPath('data.items.0.label', 'NFS');
    }
}
