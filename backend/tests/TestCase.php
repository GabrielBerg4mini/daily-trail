<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Trava de segurança: o RefreshDatabase apaga todas as tabelas do banco configurado.
     * Se por engano os testes apontarem para o banco de desenvolvimento, aborta antes.
     *
     * Fica em setUpTraits() (e não em beforeRefreshingDatabase()) porque o trait
     * RefreshDatabase define o segundo e sobrescreveria este método herdado.
     */
    protected function setUpTraits()
    {
        $connection = config('database.default');
        $database = (string) config("database.connections.{$connection}.database");

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException(
                "Os testes só podem rodar em um banco terminado em '_test' (atual: '{$database}')."
            );
        }

        return parent::setUpTraits();
    }
}
