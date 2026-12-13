<?php

namespace Tests\Feature;

use App\Domain\Notification\Models\Notification;
use App\Domain\Structure\Models\Structure;
use App\Domain\User\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationLogTest extends TestCase
{
    use RefreshDatabase;

    private Structure $structureA;

    private Structure $structureB;

    private User $userA;

    private User $userB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->structureA = Structure::factory()->create();
        $this->structureB = Structure::factory()->create();

        $this->userA = User::factory()->for($this->structureA)->create();
        $this->userA->assignRole('secretaire');

        $this->userB = User::factory()->for($this->structureB)->create();
        $this->userB->assignRole('secretaire');
    }

    public function test_user_can_fetch_their_own_notifications(): void
    {
        // Deux logs pour userA
        Notification::factory()->create([
            'structure_id'    => $this->structureA->id,
            'notifiable_type' => $this->userA::class,
            'notifiable_id'   => $this->userA->id,
            'type_evenement'  => 'conge_approuve',
            'canal'           => 'email',
            'statut'          => 'envoyee',
        ]);
        Notification::factory()->create([
            'structure_id'    => $this->structureA->id,
            'notifiable_type' => $this->userA::class,
            'notifiable_id'   => $this->userA->id,
            'type_evenement'  => 'rappel_rdv',
            'canal'           => 'email',
            'statut'          => 'echouee',
        ]);
        // Log pour userB — ne doit pas apparaître pour userA
        $notifB = Notification::factory()->create([
            'structure_id'    => $this->structureB->id,
            'notifiable_type' => $this->userB::class,
            'notifiable_id'   => $this->userB->id,
            'type_evenement'  => 'rappel_rdv',
            'canal'           => 'email',
            'statut'          => 'envoyee',
        ]);

        $response = $this->actingAs($this->userA)
            ->getJson('/api/my-notifications')
            ->assertOk();

        $ids = collect($response->json('data'))->pluck('id');
        $this->assertCount(2, $ids);
        $this->assertFalse($ids->contains($notifB->id));
    }

    public function test_pending_notifications_are_excluded(): void
    {
        // statut en_attente : non retourné
        Notification::factory()->create([
            'structure_id'    => $this->structureA->id,
            'notifiable_type' => $this->userA::class,
            'notifiable_id'   => $this->userA->id,
            'type_evenement'  => 'rappel_rdv',
            'canal'           => 'email',
            'statut'          => 'en_attente',
        ]);
        Notification::factory()->create([
            'structure_id'    => $this->structureA->id,
            'notifiable_type' => $this->userA::class,
            'notifiable_id'   => $this->userA->id,
            'type_evenement'  => 'conge_approuve',
            'canal'           => 'email',
            'statut'          => 'envoyee',
        ]);

        $response = $this->actingAs($this->userA)
            ->getJson('/api/my-notifications')
            ->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('envoyee', $response->json('data.0.statut'));
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $this->getJson('/api/my-notifications')->assertUnauthorized();
    }
}
