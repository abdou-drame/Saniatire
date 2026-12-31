<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Prix par prestation : une analyse ou une consultation peut désormais
     * pointer vers une ligne précise de la grille tarifaire de sa structure.
     * Colonne vide = comportement historique (tarif unique par type d'acte).
     *
     * lab_order_items.libelle fige le nom de l'analyse au moment de la
     * prescription : renommer un tarif ne doit pas réécrire un résultat.
     */
    public function up(): void
    {
        Schema::table('lab_order_items', function (Blueprint $table) {
            $table->foreignId('service_tariff_id')->nullable()->constrained('service_tariffs')->restrictOnDelete();
            $table->string('libelle')->nullable();
        });

        Schema::table('consultations', function (Blueprint $table) {
            $table->foreignId('service_tariff_id')->nullable()->constrained('service_tariffs')->restrictOnDelete();
        });

        Schema::create('performed_acts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('structure_id')->constrained()->cascadeOnDelete();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_tariff_id')->constrained('service_tariffs')->restrictOnDelete();
            $table->foreignId('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('libelle');
            $table->unsignedInteger('quantite')->default(1);
            $table->text('notes')->nullable();
            $table->timestamp('performed_at');
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['patient_id', 'performed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('performed_acts');

        Schema::table('consultations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('service_tariff_id');
        });

        Schema::table('lab_order_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('service_tariff_id');
            $table->dropColumn('libelle');
        });
    }
};
