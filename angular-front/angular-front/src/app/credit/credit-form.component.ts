import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CreditService, errorMessage } from '../services/credit.service';

@Component({
  selector: 'app-credit-form',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe, RouterLink],
  template: `
    <section class="wrap">
      <h2>Demande de crédit</h2>

      @if (step() === 'form') {
        <form [formGroup]="form" (ngSubmit)="review()">
          <label>Montant (MAD)
            <input type="number" formControlName="amount" min="1">
          </label>
          @if (form.controls.amount.touched && form.controls.amount.invalid) {
            <small class="err">Saisissez un montant supérieur à 0.</small>
          }

          <label>Durée (mois)
            <input type="number" formControlName="durationMonths" min="1" max="360">
          </label>
          @if (form.controls.durationMonths.touched && form.controls.durationMonths.invalid) {
            <small class="err">La durée doit être comprise entre 1 et 360 mois.</small>
          }

          <button type="submit">Continuer</button>
        </form>
      }

      @if (step() === 'confirm') {
        <div class="card">
          <p>Vous allez déposer une demande de
            <b>{{ form.value.amount | number:'1.0-2' }} MAD</b>
            sur <b>{{ form.value.durationMonths }} mois</b>.</p>
          @if (error()) { <p class="err">{{ error() }}</p> }
          <button (click)="confirm()" [disabled]="loading()">
            {{ loading() ? 'Envoi...' : 'Confirmer le dépôt' }}
          </button>
          <button class="secondary" (click)="step.set('form')" [disabled]="loading()">Modifier</button>
        </div>
      }

      @if (step() === 'done') {
        <div class="card ok">
          <p>Votre demande a bien été enregistrée.</p>
          <p>Référence : <b class="ref">{{ reference() }}</b></p>
          <p>Statut : en attente de décision du conseiller.</p>
          <a routerLink="/credits/mine">Voir mes demandes</a>
          <button class="secondary" (click)="reset()">Nouvelle demande</button>
        </div>
      }
    </section>`,
  styles: [`
    .wrap { max-width: 480px; margin: 24px auto; }
    label { display: block; margin: 12px 0 4px; }
    input { width: 100%; padding: 8px; box-sizing: border-box; }
    button { margin: 12px 8px 0 0; padding: 8px 16px; cursor: pointer; }
    .secondary { background: #eee; }
    .card { border: 1px solid #ddd; border-radius: 8px; padding: 16px; }
    .ok { border-color: #28a745; }
    .err { color: #b00020; display: block; margin-top: 4px; }
    .ref { font-family: monospace; font-size: 1.1em; }
  `]
})
export class CreditFormComponent {
  private fb = inject(FormBuilder);
  private svc = inject(CreditService);

  form = this.fb.nonNullable.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    durationMonths: [12, [Validators.required, Validators.min(1), Validators.max(360)]]
  });

  step = signal<'form' | 'confirm' | 'done'>('form');
  reference = signal('');
  error = signal('');
  loading = signal(false);

  review() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.error.set('');
    this.step.set('confirm');
  }

  confirm() {
    if (this.loading()) return;                // évite le double envoi
    this.loading.set(true);
    this.error.set('');
    const { amount, durationMonths } = this.form.getRawValue();
    this.svc.create(amount, durationMonths).subscribe({
      next: r => { this.reference.set(r.reference); this.step.set('done'); this.loading.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); }
    });
  }

  reset() {
    this.form.reset({ amount: 0, durationMonths: 12 });
    this.step.set('form');
  }
}
