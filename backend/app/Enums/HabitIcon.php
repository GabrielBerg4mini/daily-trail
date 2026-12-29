<?php

namespace App\Enums;

/** Habit icon keys. Mirrors the `Icon` schema in api/openapi.yaml (convention C-14). */
enum HabitIcon: string
{
    case Water = 'water';
    case Book = 'book';
    case Running = 'running';
    case Meditation = 'meditation';
    case Sleep = 'sleep';
    case Study = 'study';
    case Code = 'code';
    case Apple = 'apple';
    case Music = 'music';
    case Money = 'money';
    case Walking = 'walking';
    case Heart = 'heart';
}
