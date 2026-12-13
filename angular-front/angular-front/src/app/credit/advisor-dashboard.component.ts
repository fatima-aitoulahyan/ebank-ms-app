import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CreditDashboard, CreditRequest } from '../model/credit.model';
import { CreditService, errorMessage } from '../services/credit.service';
import { StatusBadgeComponent } from './shared/status-badge.component';

@Component({
  selector: 'app-advisor-dashboard',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, StatusBadgeComponent],
  template: `
    <section class="wrap">
      <h2>Espace conseiller : demandes de crédit</h2>

      <div class="filter">
        <label>Du <input type="date" [(ngModel)]="from"></label>
        <label>Au <input type="date" [(ngModel)]="to"></label>
        <button (click)="loadStats()">Appliquer</button>
        <button class="secondary" (click)="clearFilter()">Réinitialiser</button>
      </div>

      @if (stats(); as s) {
        <div class="cards">
          <div class="kpi pending"><span>{{ s.pending }}</span>En attente</div>
          <div class="kpi accepted"><span>{{ s.accepted }}</span>Acceptées</div>
          <div class="kpi refused"><span>{{ s.refused }}</span>Refusées</div>
          <div class="kpi"><span>{{ s.avgDecisionHours | number:'1.0-1' }} h</span>Délai moyen de décision</div>
        </div>
      }

      @if (error()) { <p class="err">{{ error() }}</p> }
      @if (message()) { <p class="ok">{{ message() }}</p> }

      <table>
        <thead>
          <tr><th>Référence</th><th>Client</th><th>Montant</th><th>Durée</th><th>Canal</th>
              <th>Déposée le</th><th>Statut</th><th>Décision</th></tr>
        </thead>
        <tbody>
          @for (c of credits(); track c.id) {
            <tr>
              <td class="ref">{{ c.reference }}</td>
              <td>{{ c.customer?.name ?? '—' }}</td>
              <td>{{ c.amount | number:'1.0-2' }} MAD</td>
              <td>{{ c.durationMonths }} mois</td>
              <td>{{ c.source === 'TELEGRAM' ? 'Telegram' : 'Web' }}</td>
              <td>{{ c.submittedAt | date:'dd/MM/yyyy HH:mm' }}</td>
              <td><app-status-badge [status]="c.status" /></td>
              <td>
                @if (c.status === 'PENDING') {
                  <input placeholder="Motif (obligatoire)" [(ngModel)]="reasons[c.reference]">
                  <button (click)="decide(c, 'ACCEPTED')" [disabled]="busy()">Accepter</button>
                  <button class="danger" (click)="decide(c, 'REFUSED')" [disabled]="busy()">Refuser</button>
                } @else {
                  {{ c.decisionReason }}
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="8">Aucune demande.</td></tr>
          }
        </tbody>
      </table>
    </section>`,
  styles: [`
    .wrap { max-width: 1100px; margin: 24px auto; }
    .filter { display: flex; gap: 12px; align-items: end; flex-wrap: wrap; }
    .cards { display: flex; gap: 16px; margin: 16px 0; flex-wrap: wrap; }
    .kpi { flex: 1; min-width: 150px; border: 1px solid #ddd; border-radius: 8px; padding: 12px; }
    .kpi span { display: block; font-size: 28px; font-weight: 700; }
    .pending span { color: #856404; } .accepted span { color: #155724; } .refused span { color: #721c24; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left; vertical-align: middle; }
    .ref { font-family: monospace; }
    input[placeholder^="Motif"] { width: 150px; margin-right: 6px; }
    .danger { background: #f8d7da; }
    .secondary { background: #eee; }
    .err { color: #b00020; } .ok { color: #155724; }
  `]
})
export class AdvisorDashboardComponent implements OnInit {
  private svc = inject(CreditService);

  credits = signal<CreditRequest[]>([]);
  stats = signal<CreditDashboard | null>(null);
  error = signal('');
  message = signal('');
  busy = signal(false);

  from = '';
  to = '';
  reasons: Record<string, string> = {};

  ngOnInit() { this.loadAll(); }

  loadAll() { this.loadStats(); this.loadCredits(); }

  loadStats() {
    this.svc.dashboard(this.from, this.to).subscribe({
      next: s => this.stats.set(s),
      error: e => this.error.set(errorMessage(e))
    });
  }

  loadCredits() {
    this.svc.all().subscribe({
      next: c => this.credits.set(c),
      error: e => this.error.set(errorMessage(e))
    });
  }

  clearFilter() { this.from = ''; this.to = ''; this.loadStats(); }

  decide(c: CreditRequest, status: 'ACCEPTED' | 'REFUSED') {
    const reason = (this.reasons[c.reference] ?? '').trim();
    this.error.set('');
    this.message.set('');
    if (!reason) { this.error.set('Le motif de la décision est obligatoire.'); return; }

    this.busy.set(true);
    this.svc.decide(c.reference, status, reason).subscribe({
      next: () => {
        this.message.set(`Demande ${c.reference} ${status === 'ACCEPTED' ? 'acceptée' : 'refusée'}.`);
        delete this.reasons[c.reference];
        this.busy.set(false);
        this.loadAll();
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); this.loadAll(); }
    });
  }
}
