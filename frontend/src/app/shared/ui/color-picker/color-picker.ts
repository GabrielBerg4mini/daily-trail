import { ChangeDetectionStrategy, Component, forwardRef, ViewEncapsulation } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

import type { Color } from '../../models/api.types';
import { RadioGroupBase } from '../keyboard/radio-group-base';

const COLORS: readonly Color[] = ['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'];

/** Picks one of the 6 habit colors. Works with Reactive Forms as a ControlValueAccessor. */
@Component({
  selector: 'app-color-picker',
  templateUrl: './color-picker.html',
  styleUrl: './color-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ColorPicker), multi: true },
  ],
})
export class ColorPicker extends RadioGroupBase<Color> {
  protected readonly options = COLORS;
}
