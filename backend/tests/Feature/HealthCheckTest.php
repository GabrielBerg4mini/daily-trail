<?php

use Illuminate\Support\Facades\DB;

it('responds on the API health route', function () {
    $this->get('/api/up')->assertOk();
});

it('runs the tests on the test database, not the development one', function () {
    expect(DB::connection()->getDatabaseName())->toBe('trilha_test');
});
