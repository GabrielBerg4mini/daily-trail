<?php

namespace App\Enums;

/**
 * Códigos de erro da API. Espelha o enum `ErrorCode` do api/openapi.yaml (convenção C-14):
 * o front decide o comportamento por este código, nunca pelo texto da mensagem.
 */
enum ErrorCode: string
{
    case Unauthenticated = 'UNAUTHENTICATED';
    case NotFound = 'NOT_FOUND';
    case ValidationError = 'VALIDATION_ERROR';
    case InvalidCredentials = 'INVALID_CREDENTIALS';
    case TooManyRequests = 'TOO_MANY_REQUESTS';
    case InvalidDate = 'INVALID_DATE';
    case DateInFuture = 'DATE_IN_FUTURE';
    case DateOutOfRange = 'DATE_OUT_OF_RANGE';
    case HabitArchived = 'HABIT_ARCHIVED';
    case DayNotExpected = 'DAY_NOT_EXPECTED';
}
