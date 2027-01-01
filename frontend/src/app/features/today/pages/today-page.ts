import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';

import { Button } from '../../../shared/ui/button/button';
import { AuthActions } from '../../auth/store/auth.actions';
import { selectUser } from '../../auth/store/auth.selectors';

/** Placeholder so the sign-in flow has somewhere to land. T-045 replaces it with the real "Today" page. */
@Component({
  selector: 'app-today-page',
  imports: [Button, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today-page.html',
})
export class TodayPage {
  private readonly store = inject(Store);
  protected readonly user = this.store.selectSignal(selectUser);

  protected signOut(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
