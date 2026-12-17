<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('structures', function (Blueprint $table) {
            $table->string('lineaire', 255)->nullable()->after('registration_number');
            $table->string('phone_fixe', 50)->nullable()->after('phone');
        });
    }

    public function down(): void
    {
        Schema::table('structures', function (Blueprint $table) {
            $table->dropColumn(['lineaire', 'phone_fixe']);
        });
    }
};
