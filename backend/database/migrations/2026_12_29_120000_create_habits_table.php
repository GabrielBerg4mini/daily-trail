<?php

use App\Enums\HabitColor;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            // The enum is enforced by the database too, not only by validation.
            $table->enum('color', array_column(HabitColor::cases(), 'value'));
            $table->string('icon', 30);
            // ISO weekdays, 1 = Monday .. 7 = Sunday (e.g. [1,3,5]).
            $table->json('weekdays');
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();

            // "My active habits" / "my archived habits" are the only list queries.
            $table->index(['user_id', 'archived_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('habits');
    }
};
