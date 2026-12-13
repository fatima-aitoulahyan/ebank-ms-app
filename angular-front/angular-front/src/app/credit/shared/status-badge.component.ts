import { Component, input } from '@angular/core';
import { CreditStatus } from '../../model/credit.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge" [class]="status().toLowerCase()">{{ label() }}</span>`,
  styles: [`
    .badge { padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .pending  { background: #fff3cd; color: #856404; }
    .accepted { background: #d4edda; color: #155724; }
    .refused  { background: #f8d7da; color: #721c24; }
  `]
})
export class StatusBadgeComponent {
  status = input.required<CreditStatus>();
  label() {
    return { PENDING: 'En attente', ACCEPTED: 'Acceptée', REFUSED: 'Refusée' }[this.status()];
  }
}
