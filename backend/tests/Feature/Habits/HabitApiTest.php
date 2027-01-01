<?php

use App\Models\Habit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;

// Contract: /habits (api/openapi.yaml). RN-06: a user only sees and changes their own habits, and an
// improper access answers 404 (never 403), so the existence of someone else's habit is not revealed.

/** @param array<string, mixed> $overrides */
function habitPayload(array $overrides = []): array
{
    return array_merge([
        'name' => 'Drink water',
        'color' => 'teal',
        'icon' => 'water',
        'weekdays' => [1, 2, 3, 4, 5, 6, 7],
    ], $overrides);
}

function signIn(?User $user = null): User
{
    $user ??= User::factory()->create();
    Sanctum::actingAs($user);

    return $user;
}

describe('authentication', function () {
    it('answers 401 UNAUTHENTICATED on every habit route without a token', function (string $method, string $uri) {
        $this->json($method, $uri, habitPayload())
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED');
    })->with([
        ['GET', '/api/habits'],
        ['POST', '/api/habits'],
        ['PUT', '/api/habits/1'],
        ['DELETE', '/api/habits/1'],
        ['PATCH', '/api/habits/1/archive'],
        ['PATCH', '/api/habits/1/unarchive'],
    ]);
});

describe('GET /habits', function () {
    it('lists only the active habits of the user, oldest first', function () {
        $user = signIn();
        $first = Habit::factory()->for($user)->create(['name' => 'First']);
        $second = Habit::factory()->for($user)->create(['name' => 'Second']);
        Habit::factory()->for($user)->archived()->create(['name' => 'Archived']);
        Habit::factory()->create(['name' => 'Someone else']);

        $this->getJson('/api/habits')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $first->id)
            ->assertJsonPath('data.1.id', $second->id);
    });

    it('lists only the archived ones with ?archived=true', function () {
        $user = signIn();
        Habit::factory()->for($user)->create();
        $archived = Habit::factory()->for($user)->archived()->create();
        Habit::factory()->archived()->create();

        $this->getJson('/api/habits?archived=true')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $archived->id);
    });

    it('returns an empty list, not an error, when there are no habits', function () {
        signIn();

        $this->getJson('/api/habits')->assertOk()->assertExactJson(['data' => []]);
    });

    it('serializes exactly the fields of the contract', function () {
        $user = signIn();
        Habit::factory()->for($user)->create(['weekdays' => [1, 3, 5]]);

        $habit = $this->getJson('/api/habits')->json('data.0');

        expect(array_keys($habit))->toEqualCanonicalizing(
            ['id', 'name', 'color', 'icon', 'weekdays', 'archived_at', 'created_at'],
        );
        expect($habit['weekdays'])->toBe([1, 3, 5])->and($habit['archived_at'])->toBeNull();
    });
});

describe('POST /habits', function () {
    it('creates a habit for the signed-in user and answers 201', function () {
        $user = signIn();

        $this->postJson('/api/habits', habitPayload())
            ->assertCreated()
            ->assertJsonPath('data.name', 'Drink water')
            ->assertJsonPath('data.color', 'teal')
            ->assertJsonPath('data.icon', 'water')
            ->assertJsonPath('data.archived_at', null);

        $this->assertDatabaseHas('habits', ['user_id' => $user->id, 'name' => 'Drink water']);
    });

    it('ignores an owner, an id or an archive date sent in the body (mass assignment)', function () {
        $user = signIn();
        $other = User::factory()->create();

        $this->postJson('/api/habits', habitPayload([
            'user_id' => $other->id,
            'id' => 999,
            'archived_at' => now()->toIso8601String(),
        ]))->assertCreated()->assertJsonPath('data.archived_at', null);

        $habit = Habit::query()->sole();
        expect($habit->user_id)->toBe($user->id)->and($habit->id)->not->toBe(999);
    });

    it('trims the name and stores the weekdays sorted', function () {
        signIn();

        $this->postJson('/api/habits', habitPayload(['name' => '  Read a book  ', 'weekdays' => [5, 1, 3]]))
            ->assertCreated()
            ->assertJsonPath('data.name', 'Read a book')
            ->assertJsonPath('data.weekdays', [1, 3, 5]);
    });

    it('accepts names of exactly 2 and 60 characters', function (string $name) {
        signIn();

        $this->postJson('/api/habits', habitPayload(['name' => $name]))->assertCreated();
    })->with([[str_repeat('a', 2)], [str_repeat('a', 60)]]);

    it('rejects an invalid habit with 422 VALIDATION_ERROR and the offending field', function (array $override, string $field) {
        signIn();

        $this->postJson('/api/habits', habitPayload($override))
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR')
            ->assertJsonValidationErrorFor($field, 'errors');

        expect(Habit::query()->count())->toBe(0);
    })->with([
        'name too short' => [['name' => 'a'], 'name'],
        'name blank after trim' => [['name' => '   '], 'name'],
        'name too long' => [['name' => str_repeat('a', 61)], 'name'],
        'name missing' => [['name' => null], 'name'],
        'name not a string' => [['name' => ['x']], 'name'],
        'unknown color' => [['color' => 'pink'], 'color'],
        'unknown icon' => [['icon' => 'rocket'], 'icon'],
        'no weekdays' => [['weekdays' => []], 'weekdays'],
        'weekdays not a list' => [['weekdays' => 'all'], 'weekdays'],
        'repeated weekday' => [['weekdays' => [1, 1]], 'weekdays.0'],
        'weekday 0' => [['weekdays' => [0, 1]], 'weekdays.0'],
        'weekday 8' => [['weekdays' => [1, 8]], 'weekdays.1'],
        'weekday as text' => [['weekdays' => ['1', 2]], 'weekdays.0'],
        'eight weekdays' => [['weekdays' => [1, 2, 3, 4, 5, 6, 7, 1]], 'weekdays'],
    ]);
});

describe('PUT /habits/{habit}', function () {
    it('updates the four editable fields', function () {
        $user = signIn();
        $habit = Habit::factory()->for($user)->create();

        $this->putJson("/api/habits/{$habit->id}", habitPayload([
            'name' => 'Run', 'color' => 'blue', 'icon' => 'running', 'weekdays' => [2, 4],
        ]))->assertOk()
            ->assertJsonPath('data.id', $habit->id)
            ->assertJsonPath('data.name', 'Run')
            ->assertJsonPath('data.weekdays', [2, 4]);

        expect($habit->fresh()->name)->toBe('Run');
    });

    it('cannot move a habit to another owner or change its archive state', function () {
        $user = signIn();
        $other = User::factory()->create();
        $habit = Habit::factory()->for($user)->create();

        $this->putJson("/api/habits/{$habit->id}", habitPayload(['user_id' => $other->id, 'archived_at' => now()->toIso8601String()]))
            ->assertOk();

        expect($habit->fresh()->user_id)->toBe($user->id)->and($habit->fresh()->archived_at)->toBeNull();
    });

    it('validates like the creation', function () {
        $user = signIn();
        $habit = Habit::factory()->for($user)->create(['name' => 'Keep']);

        $this->putJson("/api/habits/{$habit->id}", habitPayload(['name' => 'a']))
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR');

        expect($habit->fresh()->name)->toBe('Keep');
    });
});

describe('archive, unarchive and delete', function () {
    it('archives a habit and is idempotent (the first date is kept)', function () {
        $user = signIn();
        $habit = Habit::factory()->for($user)->create();

        $this->patchJson("/api/habits/{$habit->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.id', $habit->id);
        $firstDate = $habit->fresh()->archived_at;
        expect($firstDate)->not->toBeNull();

        $this->travel(5)->minutes();
        $this->patchJson("/api/habits/{$habit->id}/archive")->assertOk();

        expect($habit->fresh()->archived_at->equalTo($firstDate))->toBeTrue();
    });

    it('unarchives a habit and is idempotent', function () {
        $user = signIn();
        $habit = Habit::factory()->for($user)->archived()->create();

        $this->patchJson("/api/habits/{$habit->id}/unarchive")
            ->assertOk()
            ->assertJsonPath('data.archived_at', null);
        $this->patchJson("/api/habits/{$habit->id}/unarchive")->assertOk();

        expect($habit->fresh()->archived_at)->toBeNull();
    });

    it('deletes a habit with 204', function () {
        $user = signIn();
        $habit = Habit::factory()->for($user)->create();

        $this->deleteJson("/api/habits/{$habit->id}")->assertNoContent();

        $this->assertDatabaseMissing('habits', ['id' => $habit->id]);
    });
});

describe('RN-06: someone else\'s habit is a 404, never a 403', function () {
    it('answers 404 NOT_FOUND and changes nothing', function (string $method, string $suffix) {
        signIn();
        $victim = Habit::factory()->create(['name' => 'Private', 'weekdays' => [1]]);

        $this->json($method, "/api/habits/{$victim->id}{$suffix}", habitPayload(['name' => 'Hacked']))
            ->assertNotFound()
            ->assertJsonPath('code', 'NOT_FOUND');

        $fresh = $victim->fresh();
        expect($fresh)->not->toBeNull()
            ->and($fresh->name)->toBe('Private')
            ->and($fresh->archived_at)->toBeNull();
    })->with([
        'update' => ['PUT', ''],
        'delete' => ['DELETE', ''],
        'archive' => ['PATCH', '/archive'],
        'unarchive' => ['PATCH', '/unarchive'],
    ]);

    it('gives the same answer (status, body and headers) for a habit of someone else and for one that does not exist', function (string $method, string $suffix) {
        signIn();
        $victim = Habit::factory()->create();

        $foreign = $this->json($method, "/api/habits/{$victim->id}{$suffix}", habitPayload());
        $missing = $this->json($method, "/api/habits/999999{$suffix}", habitPayload());

        // The rate-limit counter and the date legitimately differ between two calls.
        $comparable = fn ($response) => collect($response->headers->all())
            ->except(['date', 'x-ratelimit-remaining'])->all();

        expect($foreign->status())->toBe($missing->status())->toBe(404);
        expect($foreign->json())->toBe($missing->json());
        expect($comparable($foreign))->toBe($comparable($missing));
    })->with([
        'update' => ['PUT', ''],
        'delete' => ['DELETE', ''],
        'archive' => ['PATCH', '/archive'],
        'unarchive' => ['PATCH', '/unarchive'],
    ]);

    it('denies without loading the owner, so an existing id costs no extra query', function () {
        signIn();
        $victim = Habit::factory()->create();

        DB::enableQueryLog();
        $this->putJson("/api/habits/{$victim->id}", habitPayload())->assertNotFound();
        $tables = collect(DB::getQueryLog())->pluck('query')->filter(fn ($q) => str_contains($q, 'from `users`'));

        expect($tables)->toBeEmpty();
    });

    it('does not even validate the body before checking the owner', function () {
        signIn();
        $victim = Habit::factory()->create();

        // A 422 here would confirm that the id exists.
        $this->putJson("/api/habits/{$victim->id}", habitPayload(['name' => 'a']))->assertNotFound();
    });

    it('does not list habits of other users even with ?archived=true', function () {
        signIn();
        Habit::factory()->archived()->create();

        $this->getJson('/api/habits?archived=true')->assertOk()->assertJsonCount(0, 'data');
    });

    it('answers 404 for an id that is not a number', function () {
        signIn();

        $this->putJson('/api/habits/abc', habitPayload())->assertNotFound()->assertJsonPath('code', 'NOT_FOUND');
    });
});
