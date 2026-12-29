<?php

namespace Database\Factories;

use App\Enums\HabitColor;
use App\Enums\HabitIcon;
use App\Models\Habit;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Habit>
 */
class HabitFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->words(2, true),
            'color' => fake()->randomElement(HabitColor::cases()),
            'icon' => fake()->randomElement(HabitIcon::cases()),
            'weekdays' => [1, 2, 3, 4, 5, 6, 7],
        ];
    }

    public function archived(): static
    {
        return $this->state(fn () => ['archived_at' => now()]);
    }
}
