import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AppNotification } from '../model/credit.model';
import { CreditService, errorMessage } from '../services/credit.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [DatePipe],
  template: `
    <section class="wrap">
      <h2>Mes notifications</h2>
      <button (click)="load()" [disabled]="loading()">Actualiser</button>

      @if (error()) { <p class="err">{{ error() }}</p> }
      @if (!loading() && !error() && items().length === 0) { <p>Aucune notification.</p> }

      <ul>
        @for (n of items(); track n.id) {
          <li>
            <div>{{ n.message }}</div>
            <small>{{ n.reference }} · {{ n.createdAt | date:'dd/MM/yyyy HH:mm' }}</small>
          </li>
        }
      </ul>
    </section>`,
  styles: [`
    .wrap { max-width: 640px; margin: 24px auto; }
    ul { list-style: none; padding: 0; }
    li { border: 1px solid #ddd; border-radius: 8px; padding: 12px; margin-bottom: 8px; }
    small { color: #666; }
    .err { color: #b00020; }
  `]
})
export class NotificationsComponent implements OnInit {
  private svc = inject(CreditService);
  items = signal<AppNotification[]>([]);
  loading = signal(false);
  error = signal('');

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.svc.notifications().subscribe({
      next: r => { this.items.set(r); this.loading.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); }
    });
  }
}
