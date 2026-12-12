<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('patients', function (Blueprint $table) {
            $table->string('legal_guardian_name')->nullable()->after('emergency_contact_relationship');
            $table->string('legal_guardian_phone', 50)->nullable()->after('legal_guardian_name');
            $table->string('legal_guardian_relationship', 100)->nullable()->after('legal_guardian_phone');
        });
    }

    public function down(): void
    {
        Schema::table('patients', function (Blueprint $table) {
            $table->dropColumn(['legal_guardian_name', 'legal_guardian_phone', 'legal_guardian_relationship']);
        });
    }
};
