import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { startWith } from 'rxjs';

import type { ApiFailure } from '../../../core/http/api-failure';
import type { Color, Icon } from '../../../shared/models/api.types';
import { Button } from '../../../shared/ui/button/button';
import { ColorPicker } from '../../../shared/ui/color-picker/color-picker';
import { IconPicker } from '../../../shared/ui/icon-picker/icon-picker';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { TextField } from '../../../shared/ui/text-field/text-field';
import { WeekdayPicker } from '../../../shared/ui/weekday-picker/weekday-picker';
import type { Habit, HabitDraft } from '../data-access/habits.models';
import { HabitsActions } from '../store/habits.actions';
import {
  selectHabitById,
  selectHabitsError,
  selectHabitsStatus,
  selectIsHabitsLoading,
} from '../store/habits.selectors';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];
const NAME_MIN = 2;
const NAME_MAX = 60;

type Frequency = 'every' | 'specific';

/** The name is judged without the spaces around it, as the back end does (trim before validating). */
function habitName(control: AbstractControl): ValidationErrors | null {
  const length = typeof control.value === 'string' ? control.value.trim().length : 0;

  if (length === 0) return { required: true };
  if (length < NAME_MIN || length > NAME_MAX) return { nameLength: true };
  return null;
}

/** "Specific days" needs at least one day (RF-06). */
function daysWhenSpecific(group: AbstractControl): ValidationErrors | null {
  const { frequency, weekdays } = (group as HabitForm).getRawValue();

  return frequency === 'specific' && weekdays.length === 0 ? { noDays: true } : null;
}

type HabitForm = FormGroup<{
  name: FormControl<string>;
  color: FormControl<Color>;
  icon: FormControl<Icon>;
  frequency: FormControl<Frequency>;
  weekdays: FormControl<number[]>;
}>;

/** A whole positive integer written with digits only, or `null`: the `:id` comes from the address bar. */
function parseId(raw: string | null): number | null {
  if (raw === null || !/^[1-9]\d{0,14}$/.test(raw)) return null;
  return Number(raw);
}

/** RF-06 and RF-07: one form to create (`/habits/new`) and to edit (`/habits/:id/edit`) a habit. */
@Component({
  selector: 'app-habit-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Button,
    ColorPicker,
    IconPicker,
    Skeleton,
    TextField,
    WeekdayPicker,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './habit-form-page.html',
})
export class HabitFormPage {
  private readonly store = inject(Store);
  private readonly rawId = inject(ActivatedRoute).snapshot.paramMap.get('id');

  /** `null` when creating. */
  private readonly habitId = parseId(this.rawId);
  protected readonly isEdit = this.rawId !== null;

  protected readonly form: HabitForm = new FormGroup(
    {
      name: new FormControl('', { nonNullable: true, validators: [habitName] }),
      color: new FormControl<Color>('coral', { nonNullable: true }),
      icon: new FormControl<Icon>('water', { nonNullable: true }),
      frequency: new FormControl<Frequency>('every', { nonNullable: true }),
      weekdays: new FormControl<number[]>([], { nonNullable: true }),
    },
    { validators: [daysWhenSpecific] },
  );

  protected readonly frequency = toSignal(
    this.form.controls.frequency.valueChanges.pipe(startWith(this.form.controls.frequency.value)),
    { initialValue: this.form.controls.frequency.value },
  );

  protected readonly submitted = signal(false);
  protected readonly loading = this.store.selectSignal(selectIsHabitsLoading);
  private readonly status = this.store.selectSignal(selectHabitsStatus);
  private readonly failure = this.store.selectSignal(selectHabitsError);

  // --- editing: find the habit to edit ----------------------------------------------------------
  private readonly habit = this.store.selectSignal(selectHabitById(this.habitId ?? Number.NaN));
  protected readonly notFound = signal(this.isEdit && this.habitId === null);
  private populated = false;
  private lookedAmongActive = false;
  private lookedAmongArchived = false;

  /** Asking the API for a habit we do not have yet. */
  protected readonly searching = computed(
    () => this.isEdit && this.habit() === null && !this.notFound() && this.status() !== 'error',
  );
  protected readonly lookupFailed = computed(
    () => this.isEdit && this.habit() === null && !this.notFound() && this.status() === 'error',
  );
  protected readonly formVisible = computed(
    () => !this.isEdit || (this.habit() !== null && !this.notFound()),
  );

  // --- what the server said about the fields ----------------------------------------------------
  protected readonly weekdaysServerError = signal<string | null>(null);
  protected readonly formError = signal(false);

  constructor() {
    // A failure left by another page (the list, a previous save) must not show up here.
    this.store.dispatch(HabitsActions.clearError());

    const habit = this.habit();
    if (habit) this.populate(habit);

    effect(() => {
      const current = this.habit();
      const status = this.status();
      untracked(() => this.lookUp(current, status));
    });

    effect(() => {
      const failure = this.failure();
      untracked(() => this.showServerErrors(failure));
    });

    // Anything the person changes after a server complaint makes that complaint stale.
    this.form.controls.weekdays.valueChanges.subscribe(() => this.clearGeneralErrors());
    this.form.controls.frequency.valueChanges.subscribe(() => this.clearGeneralErrors());
  }

  protected nameError(): string | null {
    const control = this.form.controls.name;
    if (!control.invalid || !(control.touched || this.submitted())) return null;

    const server: unknown = control.errors?.['server'];
    if (typeof server === 'string') return server;

    return control.hasError('required') ? 'Enter a name.' : 'Use between 2 and 60 characters.';
  }

  protected canSave(): boolean {
    return this.form.valid && !this.loading();
  }

  protected submit(): void {
    this.submitted.set(true);

    if (!this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }

    const draft = this.toDraft();
    this.store.dispatch(
      this.habitId === null
        ? HabitsActions.create({ draft })
        : HabitsActions.update({ id: this.habitId, draft }),
    );
  }

  protected retryLookup(): void {
    // The active list is asked for again; if the habit is not there the archived one comes next.
    this.lookedAmongActive = true;
    this.lookedAmongArchived = false;
    this.store.dispatch(HabitsActions.load({ archived: false }));
  }

  private toDraft(): HabitDraft {
    const value = this.form.getRawValue();

    return {
      name: value.name.trim(),
      color: value.color,
      icon: value.icon,
      weekdays:
        value.frequency === 'every' ? [...ALL_DAYS] : [...value.weekdays].sort((a, b) => a - b),
    };
  }

  private populate(habit: Habit): void {
    if (this.populated) return;
    this.populated = true;

    this.form.setValue({
      name: habit.name,
      color: habit.color,
      icon: habit.icon,
      frequency: habit.weekdays.length === ALL_DAYS.length ? 'every' : 'specific',
      weekdays: [...habit.weekdays],
    });
  }

  /**
   * Opened by address, the habit may not be in the store. Look among the active habits, then among the
   * archived ones (an archived habit can be edited), and only then call it "not found".
   */
  private lookUp(habit: Habit | null, status: 'idle' | 'loading' | 'error'): void {
    if (!this.isEdit || this.habitId === null) return;

    if (habit) {
      this.populate(habit);
      return;
    }
    if (status !== 'idle') return; // still asking, or failed (the retry button takes over)

    if (!this.lookedAmongActive) {
      this.lookedAmongActive = true;
      this.store.dispatch(HabitsActions.load({ archived: false }));
    } else if (!this.lookedAmongArchived) {
      this.lookedAmongArchived = true;
      this.store.dispatch(HabitsActions.load({ archived: true }));
    } else {
      this.notFound.set(true);
    }
  }

  private showServerErrors(failure: ApiFailure | null): void {
    this.clearGeneralErrors();
    if (failure?.code !== 'VALIDATION_ERROR') return;

    for (const [field, messages] of Object.entries(failure.fieldErrors)) {
      const message = messages[0] ?? 'This value is not valid.';

      if (field === 'name') {
        // Angular drops this error by itself as soon as the person edits the field.
        this.form.controls.name.setErrors({ server: message });
        this.form.controls.name.markAsTouched();
      } else if (field === 'weekdays' || field.startsWith('weekdays.')) {
        this.weekdaysServerError.set(message);
      } else {
        // Color or icon cannot be wrong from this form; if the server says so, something else is off.
        this.formError.set(true);
      }
    }
  }

  private clearGeneralErrors(): void {
    this.weekdaysServerError.set(null);
    this.formError.set(false);
  }
}
