<?php

namespace App\Enums;

/** Habit colors. Mirrors the `Color` schema in api/openapi.yaml (convention C-14). */
enum HabitColor: string
{
    case Coral = 'coral';
    case Mustard = 'mustard';
    case Olive = 'olive';
    case Teal = 'teal';
    case Blue = 'blue';
    case Lilac = 'lilac';
}
