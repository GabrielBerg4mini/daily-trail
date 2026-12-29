<?php

namespace App\Models;

use App\Enums\HabitColor;
use App\Enums\HabitIcon;
use Database\Factories\HabitFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// The owner and the archive date are never mass-assigned: they are set from the authenticated user
// and by the archive/unarchive actions.
#[Fillable(['name', 'color', 'icon', 'weekdays'])]
class Habit extends Model
{
    /** @use HasFactory<HabitFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'color' => HabitColor::class,
            'icon' => HabitIcon::class,
            'weekdays' => 'array',
            'archived_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }
}
