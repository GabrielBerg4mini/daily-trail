<?php

namespace App\Policies;

use App\Models\Habit;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * RN-06: a user only reaches their own habits. Anyone else's habit is answered as "not found" (404),
 * never "forbidden" (403), so the existence of the id is not revealed.
 */
class HabitPolicy
{
    public function update(User $user, Habit $habit): Response
    {
        return $this->owns($user, $habit);
    }

    public function delete(User $user, Habit $habit): Response
    {
        return $this->owns($user, $habit);
    }

    private function owns(User $user, Habit $habit): Response
    {
        // Compares the foreign key: `$habit->user` would lazy-load the owner (an extra query only when the id exists).
        return $user->id === $habit->user_id ? Response::allow() : Response::denyAsNotFound();
    }
}
