import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Toast } from '../../shared/ui/toast/toast';
import { NotificationService } from '../notifications/notification.service';

/** Shows the messages queued in `NotificationService` (interceptors and screens) as toasts. */
@Component({
  selector: 'app-notification-host',
  imports: [Toast],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-host.html',
})
export class NotificationHost {
  protected readonly notifications = inject(NotificationService);
}
