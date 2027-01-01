import { createActionGroup, emptyProps, props } from '@ngrx/store';

import type { ApiFailure } from '../../../core/http/api-failure';
import type { Habit, HabitDraft } from '../data-access/habits.models';

export const HabitsActions = createActionGroup({
  source: 'Habits',
  events: {
    /** `archived: false` loads the active habits, `true` the archived ones. */
    Load: props<{ archived: boolean }>(),
    'Load Success': props<{ archived: boolean; habits: Habit[] }>(),
    'Load Failure': props<{ failure: ApiFailure }>(),

    Create: props<{ draft: HabitDraft }>(),
    'Create Success': props<{ habit: Habit }>(),
    'Create Failure': props<{ failure: ApiFailure }>(),

    Update: props<{ id: number; draft: HabitDraft }>(),
    'Update Success': props<{ habit: Habit }>(),
    'Update Failure': props<{ failure: ApiFailure }>(),

    Archive: props<{ id: number }>(),
    'Archive Success': props<{ habit: Habit }>(),
    'Archive Failure': props<{ failure: ApiFailure }>(),

    Unarchive: props<{ id: number }>(),
    'Unarchive Success': props<{ habit: Habit }>(),
    'Unarchive Failure': props<{ failure: ApiFailure }>(),

    Delete: props<{ id: number }>(),
    'Delete Success': props<{ id: number }>(),
    'Delete Failure': props<{ failure: ApiFailure }>(),

    'Clear Error': emptyProps(),
  },
});
