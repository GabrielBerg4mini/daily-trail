<?php

use App\Enums\ErrorCode;
use Symfony\Component\Yaml\Yaml;

// Convenção C-14: api/openapi.yaml é a fonte da verdade. O enum do PHP não pode divergir dele.

it('mantém o enum ErrorCode igual ao do contrato OpenAPI', function () {
    // No repositório, o contrato fica em ../api em relação ao backend/.
    $contrato = Yaml::parseFile(base_path('../api/openapi.yaml'));

    $codigosDoContrato = $contrato['components']['schemas']['ErrorCode']['enum'];
    $codigosDoCodigo = array_map(fn (ErrorCode $code) => $code->value, ErrorCode::cases());

    expect($codigosDoCodigo)->toEqualCanonicalizing($codigosDoContrato);
});
