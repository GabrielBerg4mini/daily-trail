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
    case MethodNotAllowed = 'METHOD_NOT_ALLOWED';
    // Any other 4xx raised by the framework or by `abort()`: the original text is never exposed.
    case RequestRejected = 'REQUEST_REJECTED';
    case InternalError = 'INTERNAL_ERROR';
}
