import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <h2>Accès refusé</h2>
    <p>Vous n'avez pas les droits nécessaires pour consulter cette page.</p>
    <a routerLink="/">Retour à l'accueil</a>`
})
export class ForbiddenComponent {}
