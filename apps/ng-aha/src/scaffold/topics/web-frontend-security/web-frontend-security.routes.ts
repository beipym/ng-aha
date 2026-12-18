import { Route } from '@angular/router';
import { Content } from '../../shared-pages/content-list-model';
import { SharedContentPageComponent } from '../../shared-pages/shared-content-page/shared-content-page.component';

export const webFrontendSecurityRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: [
        {
          docAddress: 'content/web-frontend-security/xss-overview.md',
          slug: 'xss',
          title: 'XSS & Execution Sinks',
          topic: 'Web & Frontend Security',
        },
      ] satisfies Content[],
    },
  },
  {
    path: 'xss',
    loadChildren: () => import('./xss/xss.routes').then((m) => m.xssRoutes),
  },
];
