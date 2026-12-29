<?php

use App\Enums\HabitColor;
use App\Enums\HabitIcon;
use App\Models\Habit;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\Yaml\Yaml;

/** @return array<string, mixed> */
function openApiSchemas(): array
{
    return Yaml::parseFile(base_path('../api/openapi.yaml'))['components']['schemas'];
}

it('keeps the color and icon enums identical to the OpenAPI contract (C-14)', function () {
    $schemas = openApiSchemas();

    expect(array_map(fn (HabitColor $c) => $c->value, HabitColor::cases()))->toBe($schemas['Color']['enum']);
    expect(array_map(fn (HabitIcon $i) => $i->value, HabitIcon::cases()))->toBe($schemas['Icon']['enum']);
});

it('creates the habits table with the documented columns and the (user_id, archived_at) index', function () {
    expect(Schema::hasColumns('habits', [
        'id', 'user_id', 'name', 'color', 'icon', 'weekdays', 'archived_at', 'created_at', 'updated_at',
    ]))->toBeTrue();

    $indexes = collect(Schema::getIndexes('habits'))->pluck('columns');
    expect($indexes->contains(['user_id', 'archived_at']))->toBeTrue();
});

it('has a factory that produces a valid active habit owned by a user', function () {
    $habit = Habit::factory()->create();

    expect($habit->user)->toBeInstanceOf(User::class)
        ->and($habit->color)->toBeInstanceOf(HabitColor::class)
        ->and($habit->icon)->toBeInstanceOf(HabitIcon::class)
        ->and($habit->archived_at)->toBeNull()
        ->and($habit->weekdays)->toBeArray()->not->toBeEmpty();
});

it('stores weekdays as a list of ISO integers and reads them back as integers', function () {
    $habit = Habit::factory()->create(['weekdays' => [1, 3, 5]]);

    expect($habit->fresh()->weekdays)->toBe([1, 3, 5]);
});

it('casts archived_at to a date and reports whether the habit is archived', function () {
    $habit = Habit::factory()->archived()->create();

    expect($habit->fresh()->archived_at)->toBeInstanceOf(CarbonInterface::class)
        ->and($habit->isArchived())->toBeTrue()
        ->and(Habit::factory()->create()->isArchived())->toBeFalse();
});

it('is reachable from the user through habits()', function () {
    $user = User::factory()->create();
    Habit::factory()->count(2)->for($user)->create();
    Habit::factory()->create(); // someone else's

    expect($user->habits)->toHaveCount(2);
});

it('is deleted with its owner (ON DELETE CASCADE)', function () {
    $habit = Habit::factory()->create();

    $habit->user->delete();

    expect(Habit::query()->whereKey($habit->id)->exists())->toBeFalse();
});

it('refuses a color that is not in the enum at the database level', function () {
    $habit = Habit::factory()->make();

    DB::table('habits')->insert([
        'user_id' => User::factory()->create()->id,
        'name' => $habit->name,
        'color' => 'pink',
        'icon' => 'water',
        'weekdays' => '[1]',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
})->throws(QueryException::class);

it('does not allow mass-assigning the owner or the archive date', function () {
    $other = User::factory()->create();
    $habit = new Habit;
    $habit->fill(['user_id' => $other->id, 'archived_at' => now(), 'name' => 'Read']);

    expect($habit->user_id)->toBeNull()->and($habit->archived_at)->toBeNull()->and($habit->name)->toBe('Read');
});
