<?php

use Illuminate\Support\Facades\DB;

it('responde na rota de saúde da API', function () {
    $this->get('/api/up')->assertOk();
});

it('roda os testes no banco de testes, e não no de desenvolvimento', function () {
    expect(DB::connection()->getDatabaseName())->toBe('trilha_test');
});
