import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AppNotification, CreditDashboard, CreditRequest, CreditStatus } from '../model/credit.model';
import { API_BASE } from './api.config';

@Injectable({ providedIn: 'root' })
export class CreditService {
  private http = inject(HttpClient);
  private credits = `${API_BASE}/api/credits`;

  // ---- Client ----
  create(amount: number, durationMonths: number): Observable<CreditRequest> {
    return this.http.post<CreditRequest>(this.credits, { amount, durationMonths });
  }

  mine(): Observable<CreditRequest[]> {
    return this.http.get<CreditRequest[]>(`${this.credits}/mine`);
  }

  notifications(): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${API_BASE}/api/notifications/mine`);
  }

  linkCode(): Observable<{ code: string }> {
    return this.http.post<{ code: string }>(`${API_BASE}/api/telegram/link-code`, {});
  }

  // ---- Conseiller ----
  all(): Observable<CreditRequest[]> {
    return this.http.get<CreditRequest[]>(this.credits);
  }

  decide(reference: string, status: Exclude<CreditStatus, 'PENDING'>, reason: string): Observable<CreditRequest> {
    return this.http.put<CreditRequest>(`${this.credits}/${reference}/decision`, { status, reason });
  }

  dashboard(from?: string, to?: string): Observable<CreditDashboard> {
    let params = new HttpParams();
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<CreditDashboard>(`${this.credits}/dashboard`, { params });
  }
}

/** Message lisible pour l'utilisateur à partir d'une erreur HTTP. */
export function errorMessage(e: unknown): string {
  const err = e as HttpErrorResponse;
  switch (err?.status) {
    case 0:   return 'Serveur injoignable. Vérifiez votre connexion.';
    case 400: return 'Données invalides. Vérifiez les champs saisis.';
    case 401: return 'Session expirée. Reconnectez-vous.';
    case 403: return "Vous n'avez pas le droit d'effectuer cette action.";
    case 404: return 'Élément introuvable.';
    case 409: return 'Cette demande a déjà été traitée.';
    case 422: return 'Votre profil client est introuvable. Contactez votre agence.';
    case 503: return 'Service momentanément indisponible. Réessayez dans quelques instants.';
    default:  return 'Une erreur est survenue. Réessayez plus tard.';
  }
}
