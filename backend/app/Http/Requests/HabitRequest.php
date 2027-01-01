<?php

namespace App\Http\Requests;

use App\Enums\HabitColor;
use App\Enums\HabitIcon;
use App\Models\Habit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/**
 * The contract's `HabitInput`, for both creating and updating a habit.
 *
 * When the request targets an existing habit, the owner is checked in `authorize()`, which runs
 * BEFORE the validation: a 422 for someone else's habit would confirm that the id exists.
 */
class HabitRequest extends FormRequest
{
    public function authorize(): bool
    {
        $habit = $this->route('habit');

        // `authorize()` (not `can()`): it throws with the Policy's status, so the denial stays a 404.
        if ($habit instanceof Habit) {
            Gate::authorize('update', $habit);
        }

        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('name'))) {
            $this->merge(['name' => trim($this->input('name'))]);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:60'],
            'color' => ['required', Rule::enum(HabitColor::class)],
            'icon' => ['required', Rule::enum(HabitIcon::class)],
            'weekdays' => ['required', 'array', 'min:1', 'max:7'],
            'weekdays.*' => ['integer:strict', 'between:1,7', 'distinct'],
        ];
    }

    /**
     * The validated habit fields, with the weekdays in ascending order ([5,1,3] is stored as [1,3,5]).
     *
     * @return array{name: string, color: string, icon: string, weekdays: list<int>}
     */
    public function habitAttributes(): array
    {
        /** @var array{name: string, color: string, icon: string, weekdays: list<int>} $data */
        $data = $this->validated();
        sort($data['weekdays']);
        $data['weekdays'] = array_values($data['weekdays']);

        return $data;
    }
}
