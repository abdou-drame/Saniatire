<?php

namespace Tests\Feature;

use App\Domain\Patient\Models\Patient;
use App\Domain\Structure\Models\Structure;
use App\Domain\User\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListPaginationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_list_can_be_read_beyond_the_first_fifteen_rows(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $structure = Structure::factory()->create();
        // Même nom de famille : sans tri secondaire, l'ordre entre pages serait instable.
        Patient::factory()->count(18)->for($structure)->create(['last_name' => 'Diallo']);
        Patient::factory()->for(Structure::factory()->create())->create();
        $user = User::factory()->for($structure)->create();
        $user->assignRole('administrateur');

        $this->actingAs($user)->getJson('/api/patients')->assertOk()->assertJsonCount(15, 'data');
        $this->getJson('/api/patients?per_page=500')->assertOk()->assertJsonCount(18, 'data');

        $ids = collect([1, 2])->flatMap(
            fn ($page) => $this->getJson("/api/patients?per_page=10&page={$page}")->assertOk()->json('data.*.id')
        );
        $this->assertCount(18, $ids->unique());
    }

    public function test_every_list_endpoint_accepts_the_page_size(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $user = User::factory()->for(Structure::factory()->create())->create();
        $user->assignRole('administrateur');

        foreach ([
            'invoices', 'quotes', 'payments', 'consultations', 'lab-orders', 'imaging-orders', 'hospitalizations',
            'surgical-procedures', 'product-batches', 'stock-movements', 'stock-thresholds', 'purchase-orders',
            'purchase-requests', 'suppliers', 'employee-profiles', 'complaints', 'insurance-providers',
            'insurance-conventions', 'patient-insurance-coverages', 'biomedical-equipment', 'equipment-maintenances',
            'cash-sessions', 'leave-requests', 'work-schedules', 'wards', 'sites', 'users', 'teleconsultations',
        ] as $list) {
            $this->actingAs($user)->getJson("/api/{$list}?per_page=500")
                ->assertOk()->assertJsonPath('meta.per_page', 500);
        }
    }
}
