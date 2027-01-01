<?php

namespace Tests\Feature;

use App\Domain\Structure\Models\Structure;
use App\Domain\User\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StructureLogoTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_uploaded_logo_is_exposed_to_the_accounts_of_that_structure_only(): void
    {
        Storage::fake('public');
        $this->seed(RolePermissionSeeder::class);
        $structure = Structure::factory()->create();
        $admin = User::factory()->for($structure)->create();
        $admin->assignRole('administrateur');
        $cashier = User::factory()->for($structure)->create();
        $cashier->assignRole('caissier');
        $outsider = User::factory()->for(Structure::factory()->create())->create();
        $outsider->assignRole('administrateur');

        $this->actingAs($admin)->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.structure_logo_path', null);

        $file = UploadedFile::fake()->createWithContent('logo.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        ));
        $path = $this->post("/api/structures/{$structure->id}/logo", ['logo' => $file], ['Accept' => 'application/json'])
            ->assertOk()->json('data.logo_path');
        Storage::disk('public')->assertExists($path);

        // Le caissier n'a pas structures.view : le menu doit quand même avoir le logo.
        $this->actingAs($cashier->fresh())->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.structure_logo_path', $path);
        $this->get('/api/my-structure/logo')->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->actingAs($outsider->fresh())->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.structure_logo_path', null);
        $this->getJson('/api/my-structure/logo')->assertNotFound();
    }

    public function test_only_uploaded_logos_are_served(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('autre/secret.txt', 'x');
        $this->seed(RolePermissionSeeder::class);

        $this->getJson('/api/my-structure/logo')->assertUnauthorized();

        foreach (['autre/secret.txt', 'logos/../autre/secret.txt', 'logos/absent.png'] as $path) {
            $user = User::factory()->for(Structure::factory()->create(['logo_path' => $path]))->create();
            $user->assignRole('administrateur');
            $this->actingAs($user)->getJson('/api/my-structure/logo')->assertNotFound();
        }
    }
}
