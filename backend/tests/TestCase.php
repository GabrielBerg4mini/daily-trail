<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Safety lock: RefreshDatabase drops all tables of the configured database.
     * If the tests are mistakenly pointed at the development database, abort first.
     *
     * It lives in setUpTraits() (and not in beforeRefreshingDatabase()) because the
     * RefreshDatabase trait defines the latter and would override this inherited method.
     */
    protected function setUpTraits()
    {
        $connection = config('database.default');
        $database = (string) config("database.connections.{$connection}.database");

        if (! str_ends_with($database, '_test')) {
            throw new RuntimeException(
                "Tests may only run against a database whose name ends in \"_test\" (current: {$database})"
            );
        }

        return parent::setUpTraits();
    }
}
