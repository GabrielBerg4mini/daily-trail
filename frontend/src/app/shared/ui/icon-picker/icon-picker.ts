import { ChangeDetectionStrategy, Component, forwardRef, ViewEncapsulation } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import type { Icon as IconName } from '../../models/api.types';
import { Icon } from '../icon/icon';
import { RadioGroupBase } from '../keyboard/radio-group-base';

const ICONS: readonly IconName[] = [
  'water', 'book', 'running', 'meditation', 'sleep', 'study',
  'code', 'apple', 'music', 'money', 'walking', 'heart',
]; // prettier-ignore

/** Picks one of the 12 habit icons. Works with Reactive Forms as a ControlValueAccessor. */
@Component({
  selector: 'app-icon-picker',
  imports: [Icon],
  templateUrl: './icon-picker.html',
  styleUrl: './icon-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => IconPicker), multi: true },
  ],
})
export class IconPicker extends RadioGroupBase<IconName> {
  protected readonly options = ICONS;
}
