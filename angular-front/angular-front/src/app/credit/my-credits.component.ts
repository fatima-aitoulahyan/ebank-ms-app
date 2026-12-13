import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CreditRequest } from '../model/credit.model';
import { CreditService, errorMessage } from '../services/credit.service';
import { StatusBadgeComponent } from './shared/status-badge.component';

@Component({
  selector: 'app-my-credits',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, StatusBadgeComponent],
  template: `
    <section class="wrap">
      <h2>Mes demandes de crédit</h2>
      <button (click)="load()" [disabled]="loading()">Actualiser</button>
      <a routerLink="/credits/new">Nouvelle demande</a>

      @if (error()) { <p class="err">{{ error() }}</p> }
      @if (loading()) { <p>Chargement...</p> }

      @if (!loading() && !error() && credits().length === 0) {
        <p>Vous n'avez pas encore déposé de demande.</p>
      }

      @if (credits().length > 0) {
        <table>
          <thead>
            <tr><th>Référence</th><th>Montant</th><th>Durée</th><th>Canal</th>
                <th>Déposée le</th><th>Statut</th><th>Motif</th></tr>
          </thead>
          <tbody>
            @for (c of credits(); track c.id) {
              <tr>
                <td class="ref">{{ c.reference }}</td>
                <td>{{ c.amount | number:'1.0-2' }} MAD</td>
                <td>{{ c.durationMonths }} mois</td>
                <td>{{ c.source === 'TELEGRAM' ? 'Telegram' : 'Web' }}</td>
                <td>{{ c.submittedAt | date:'dd/MM/yyyy HH:mm' }}</td>
                <td><app-status-badge [status]="c.status" /></td>
                <td>{{ c.decisionReason ?? '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>`,
  styles: [`
    .wrap { max-width: 960px; margin: 24px auto; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left; }
    .ref { font-family: monospace; }
    .err { color: #b00020; }
    button { margin-right: 12px; }
  `]
})
export class MyCreditsComponent implements OnInit {
  private svc = inject(CreditService);
  credits = signal<CreditRequest[]>([]);
  loading = signal(false);
  error = signal('');

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.svc.mine().subscribe({
      next: r => { this.credits.set(r); this.loading.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); }
    });
  }
}
