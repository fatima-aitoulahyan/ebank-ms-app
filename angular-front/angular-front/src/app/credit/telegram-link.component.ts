import { Component, inject, signal } from '@angular/core';
import { TELEGRAM_BOT_USERNAME } from '../services/api.config';
import { CreditService, errorMessage } from '../services/credit.service';

@Component({
  selector: 'app-telegram-link',
  standalone: true,
  template: `
    <section class="wrap">
      <h2>Associer mon compte Telegram</h2>
      <p>Générez un code, puis envoyez-le au bot pour relier votre compte Telegram à votre identité E-Bank.</p>

      <button (click)="generate()" [disabled]="loading()">Générer un code</button>

      @if (error()) { <p class="err">{{ error() }}</p> }

      @if (code()) {
        <div class="card">
          <p>1. Ouvrez <b>&#64;{{ bot }}</b> sur Telegram.</p>
          <p>2. Envoyez ce message :</p>
          <p class="code">/link {{ code() }}</p>
          <small>Le code est valable 10 minutes et ne s'utilise qu'une fois.</small>
        </div>
      }
    </section>`,
  styles: [`
    .wrap { max-width: 520px; margin: 24px auto; }
    .card { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-top: 16px; }
    .code { font-family: monospace; font-size: 1.4em; background: #f4f4f4; padding: 8px; border-radius: 4px; }
    .err { color: #b00020; }
  `]
})
export class TelegramLinkComponent {
  private svc = inject(CreditService);
  bot = TELEGRAM_BOT_USERNAME;
  code = signal('');
  loading = signal(false);
  error = signal('');

  generate() {
    this.loading.set(true);
    this.error.set('');
    this.svc.linkCode().subscribe({
      next: r => { this.code.set(r.code); this.loading.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); }
    });
  }
}
