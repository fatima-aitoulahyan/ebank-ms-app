
import { Routes } from '@angular/router';

import { Accounts } from './accounts/accounts';
import { BotUi } from './bot-ui/bot-ui';

import { CreditFormComponent } from './credit/credit-form.component';
import { MyCreditsComponent } from './credit/my-credits.component';
import { AdvisorDashboardComponent } from './credit/advisor-dashboard.component';
import { NotificationsComponent } from './credit/notifications.component';
import { TelegramLinkComponent } from './credit/telegram-link.component';
import { ForbiddenComponent } from './credit/shared/forbidden.component';

import { canActivateAuthRole } from './services/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'accounts', pathMatch: 'full' },

  { path: 'accounts', component: Accounts },
  { path: 'bot', component: BotUi },

  // Espace client
  {
    path: 'credits/new',
    component: CreditFormComponent,
    canActivate: [canActivateAuthRole],
    data: { role: 'CLIENT' }
  },
  {
    path: 'credits/mine',
    component: MyCreditsComponent,
    canActivate: [canActivateAuthRole],
    data: { role: 'CLIENT' }
  },
  {
    path: 'credits/notifications',
    component: NotificationsComponent,
    canActivate: [canActivateAuthRole],
    data: { role: 'CLIENT' }
  },
  {
    path: 'credits/telegram',
    component: TelegramLinkComponent,
    canActivate: [canActivateAuthRole],
    data: { role: 'CLIENT' }
  },

  // Espace conseiller
  {
    path: 'advisor/credits',
    component: AdvisorDashboardComponent,
    canActivate: [canActivateAuthRole],
    data: { role: 'ADVISOR' }
  },

  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', redirectTo: 'accounts' }
];
