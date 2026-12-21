<?php

namespace App\Enums;

/**
 * API error codes. Mirrors the `ErrorCode` enum in api/openapi.yaml (convention C-14):
 * the front end decides behavior by this code, never by the message text.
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
