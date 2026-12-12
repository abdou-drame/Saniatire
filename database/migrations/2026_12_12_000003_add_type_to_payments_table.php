<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->enum('type', ['encaissement', 'remboursement'])->default('encaissement')->after('invoice_id');
            $table->unsignedBigInteger('refund_of_payment_id')->nullable()->after('type');
            $table->foreign('refund_of_payment_id')->references('id')->on('payments')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['refund_of_payment_id']);
            $table->dropColumn(['type', 'refund_of_payment_id']);
        });
    }
};
