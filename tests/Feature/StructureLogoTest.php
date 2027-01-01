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
        $this->actingAs($outsider->fresh())->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.structure_logo_path', null);
    }
}
