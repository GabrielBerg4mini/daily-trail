<?php

use App\Enums\ErrorCode;
use Symfony\Component\Yaml\Yaml;

// Convention C-14: api/openapi.yaml is the source of truth. The PHP enum must not diverge from it.

it('keeps the ErrorCode enum identical to the OpenAPI contract', function () {
    // In the repository, the contract lives in ../api relative to backend/.
    $contract = Yaml::parseFile(base_path('../api/openapi.yaml'));

    $contractCodes = $contract['components']['schemas']['ErrorCode']['enum'];
    $codeCodes = array_map(fn (ErrorCode $code) => $code->value, ErrorCode::cases());

    expect($codeCodes)->toEqualCanonicalizing($contractCodes);
});
