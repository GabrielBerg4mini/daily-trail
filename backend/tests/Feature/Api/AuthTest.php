<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

// Contract: POST /auth/register, POST /auth/login, POST /auth/logout, GET /auth/me (api/openapi.yaml).
// Convention C-04: login 5/min per email + IP, register 5/min per IP. C-03: token with 7-day expiry.

/** @param array<string, mixed> $overrides */
function registerPayload(array $overrides = []): array
{
    return array_merge([
        'name' => 'Ana Souza',
        'email' => 'ana@example.com',
        'password' => 'correct-horse',
        'password_confirmation' => 'correct-horse',
        'timezone' => 'America/Sao_Paulo',
    ], $overrides);
}

function fromIp(string $ip): array
{
    return ['REMOTE_ADDR' => $ip];
}

describe('users table', function () {
    it('has a timezone column that defaults to America/Sao_Paulo', function () {
        expect(Schema::hasColumn('users', 'timezone'))->toBeTrue();

        $user = User::factory()->create();

        expect($user->fresh()->timezone)->toBe('America/Sao_Paulo');
    });
});

describe('POST /auth/register', function () {
    it('creates the user and returns 201 with the token and the user', function () {
        $response = $this->postJson('/api/auth/register', registerPayload())
            ->assertCreated()
            ->assertJsonStructure(['token', 'data' => ['id', 'name', 'email', 'timezone']])
            ->assertJsonPath('data.name', 'Ana Souza')
            ->assertJsonPath('data.email', 'ana@example.com')
            ->assertJsonPath('data.timezone', 'America/Sao_Paulo');

        expect($response->json('token'))->toBeString()->not->toBeEmpty();
        $this->assertDatabaseHas('users', ['email' => 'ana@example.com']);
    });

    it('never returns or stores the password in plain text', function () {
        $response = $this->postJson('/api/auth/register', registerPayload())->assertCreated();

        expect($response->getContent())->not->toContain('correct-horse')->not->toContain('password');
        $stored = User::where('email', 'ana@example.com')->firstOrFail()->password;
        expect($stored)->not->toBe('correct-horse')->and(Hash::check('correct-horse', $stored))->toBeTrue();
    });

    it('gives a token that already works on /auth/me', function () {
        $token = $this->postJson('/api/auth/register', registerPayload())->json('token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'ana@example.com');
    });

    it('stores the e-mail in lower case so the same address cannot be registered twice', function () {
        $this->postJson('/api/auth/register', registerPayload(['email' => 'Ana@Example.COM']))->assertCreated();

        expect(User::first()->email)->toBe('ana@example.com');
        $this->postJson('/api/auth/register', registerPayload(['email' => 'ANA@example.com']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    });

    it('rejects a taken e-mail with 422 and a field error', function () {
        User::factory()->create(['email' => 'ana@example.com']);

        $this->postJson('/api/auth/register', registerPayload())
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR')
            ->assertJsonPath('errors.email.0', 'This email is already in use.');
    });

    it('validates every field', function (array $override, string $field) {
        $this->postJson('/api/auth/register', registerPayload($override))
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR')
            ->assertJsonValidationErrors($field);
    })->with([
        'missing name' => [['name' => ''], 'name'],
        'one-letter name' => [['name' => 'A'], 'name'],
        'name over 100' => [['name' => str_repeat('a', 101)], 'name'],
        'missing email' => [['email' => ''], 'email'],
        'malformed email' => [['email' => 'not-an-email'], 'email'],
        'short password' => [['password' => 'short', 'password_confirmation' => 'short'], 'password'],
        'password over 72 bytes' => [['password' => str_repeat('a', 73), 'password_confirmation' => str_repeat('a', 73)], 'password'],
        // 37 x "é" is 37 characters but 74 bytes: bcrypt would silently drop the end, so it counts bytes.
        'password over 72 bytes with multibyte characters' => [['password' => str_repeat('é', 37), 'password_confirmation' => str_repeat('é', 37)], 'password'],
        'confirmation mismatch' => [['password_confirmation' => 'different-pass'], 'password'],
        'missing confirmation' => [['password_confirmation' => ''], 'password'],
        'missing timezone' => [['timezone' => ''], 'timezone'],
        'unknown timezone' => [['timezone' => 'Mars/Olympus'], 'timezone'],
    ]);

    it('accepts a password of exactly 72 bytes', function () {
        $password = str_repeat('a', 72);

        $this->postJson('/api/auth/register', registerPayload(['password' => $password, 'password_confirmation' => $password]))
            ->assertCreated();
    });

    it('accepts 36 multibyte characters (72 bytes)', function () {
        $password = str_repeat('é', 36);

        $this->postJson('/api/auth/register', registerPayload(['password' => $password, 'password_confirmation' => $password]))
            ->assertCreated();
    });

    it('does not accept an array where a string is expected', function () {
        $this->postJson('/api/auth/register', registerPayload(['email' => ['a@b.com']]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    });

    it('limits sign-ups to 5 per minute per IP', function () {
        foreach (range(1, 5) as $i) {
            $this->withServerVariables(fromIp('10.0.0.1'))
                ->postJson('/api/auth/register', registerPayload(['email' => "user{$i}@example.com"]))
                ->assertCreated();
        }

        $this->withServerVariables(fromIp('10.0.0.1'))
            ->postJson('/api/auth/register', registerPayload(['email' => 'user6@example.com']))
            ->assertStatus(429)
            ->assertJsonPath('code', 'TOO_MANY_REQUESTS')
            ->assertHeader('Retry-After');
        $this->assertDatabaseMissing('users', ['email' => 'user6@example.com']);
    });

    it('counts the sign-up limit per IP: another IP is not affected', function () {
        foreach (range(1, 6) as $i) {
            $this->withServerVariables(fromIp('10.0.0.1'))
                ->postJson('/api/auth/register', registerPayload(['email' => "user{$i}@example.com"]));
        }

        $this->withServerVariables(fromIp('10.0.0.2'))
            ->postJson('/api/auth/register', registerPayload(['email' => 'other@example.com']))
            ->assertCreated();
    });
});

describe('POST /auth/login', function () {
    beforeEach(function () {
        User::factory()->create(['email' => 'ana@example.com', 'password' => 'correct-horse']);
    });

    it('returns 200 with a token and the user for valid credentials', function () {
        $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'correct-horse'])
            ->assertOk()
            ->assertJsonStructure(['token', 'data' => ['id', 'name', 'email', 'timezone']])
            ->assertJsonPath('data.email', 'ana@example.com');
    });

    it('accepts the e-mail in any case', function () {
        $this->postJson('/api/auth/login', ['email' => 'ANA@Example.com', 'password' => 'correct-horse'])
            ->assertOk();
    });

    it('answers a wrong password with 422 INVALID_CREDENTIALS, never 401', function () {
        $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'wrong-password'])
            ->assertStatus(422)
            ->assertExactJson(['message' => 'Invalid credentials.', 'code' => 'INVALID_CREDENTIALS']);
    });

    it('answers an unknown e-mail exactly like a wrong password (does not reveal which field)', function () {
        $wrongPassword = $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'nope-nope'])
            ->assertStatus(422)->getContent();
        $unknownEmail = $this->postJson('/api/auth/login', ['email' => 'ghost@example.com', 'password' => 'nope-nope'])
            ->assertStatus(422)->getContent();

        expect($unknownEmail)->toBe($wrongPassword);
    });

    it('spends the same hashing work for an unknown e-mail (no timing leak)', function () {
        Hash::spy();

        $this->postJson('/api/auth/login', ['email' => 'ghost@example.com', 'password' => 'nope-nope'])
            ->assertStatus(422);

        Hash::shouldHaveReceived('check')->once();
    });

    it('rejects a password over 72 bytes with VALIDATION_ERROR before any hashing', function () {
        $this->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => str_repeat('a', 73)])
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR')
            ->assertJsonValidationErrors('password');
    });

    it('validates missing fields with VALIDATION_ERROR', function () {
        $this->postJson('/api/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR')
            ->assertJsonValidationErrors(['email', 'password']);
    });

    it('blocks the 6th attempt for the same e-mail and IP with 429 and Retry-After', function () {
        foreach (range(1, 5) as $i) {
            $this->withServerVariables(fromIp('10.0.0.1'))
                ->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'wrong-password'])
                ->assertStatus(422);
        }

        $this->withServerVariables(fromIp('10.0.0.1'))
            ->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'correct-horse'])
            ->assertStatus(429)
            ->assertJsonPath('code', 'TOO_MANY_REQUESTS')
            ->assertHeader('Retry-After');
    });

    it('counts the e-mail case-insensitively, so changing the case does not reset the limit', function () {
        foreach (['ana@example.com', 'ANA@example.com', 'Ana@Example.com', 'aNa@example.com', 'ANA@EXAMPLE.COM'] as $email) {
            $this->withServerVariables(fromIp('10.0.0.1'))
                ->postJson('/api/auth/login', ['email' => $email, 'password' => 'wrong-password']);
        }

        $this->withServerVariables(fromIp('10.0.0.1'))
            ->postJson('/api/auth/login', ['email' => 'ana@EXAMPLE.com', 'password' => 'wrong-password'])
            ->assertStatus(429);
    });

    it('keeps the limit per e-mail + IP: another e-mail or another IP is not blocked', function () {
        foreach (range(1, 6) as $i) {
            $this->withServerVariables(fromIp('10.0.0.1'))
                ->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'wrong-password']);
        }

        $this->withServerVariables(fromIp('10.0.0.1'))
            ->postJson('/api/auth/login', ['email' => 'bia@example.com', 'password' => 'wrong-password'])
            ->assertStatus(422);
        $this->withServerVariables(fromIp('10.0.0.2'))
            ->postJson('/api/auth/login', ['email' => 'ana@example.com', 'password' => 'correct-horse'])
            ->assertOk();
    });

    it('does not crash when the e-mail is not a string', function () {
        $this->postJson('/api/auth/login', ['email' => ['x'], 'password' => 'correct-horse'])
            ->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_ERROR');
    });
});

describe('POST /auth/logout', function () {
    it('returns 204 and revokes the current token', function () {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/auth/logout')->assertNoContent();

        expect($user->tokens()->count())->toBe(0);
        // The guard keeps the resolved user between requests of the same test; start clean.
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    });

    it('revokes only the token used, not the other sessions of the user', function () {
        $user = User::factory()->create();
        $phone = $user->createToken('phone')->plainTextToken;
        $user->createToken('laptop');

        $this->withToken($phone)->postJson('/api/auth/logout')->assertNoContent();

        expect($user->tokens()->pluck('name')->all())->toBe(['laptop']);
    });

    it('answers 401 UNAUTHENTICATED without a token', function () {
        $this->postJson('/api/auth/logout')
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED');
    });
});

describe('GET /auth/me', function () {
    it('returns the authenticated user and nothing else of the account', function () {
        $user = User::factory()->create(['timezone' => 'Europe/Lisbon']);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertExactJson(['data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'timezone' => 'Europe/Lisbon',
            ]]);
    });

    it('answers 401 UNAUTHENTICATED without a token or with a wrong one', function () {
        $this->getJson('/api/auth/me')->assertUnauthorized()->assertJsonPath('code', 'UNAUTHENTICATED');
        $this->withToken('999|not-a-real-token')->getJson('/api/auth/me')->assertUnauthorized();
    });

    it('expires the token after 7 days', function () {
        $token = User::factory()->create()->createToken('test')->plainTextToken;

        // 7 days = 10080 minutes: one minute before it still works, one minute after it does not.
        $this->travel(10079)->minutes();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertOk();

        $this->travel(2)->minutes();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    });
});
