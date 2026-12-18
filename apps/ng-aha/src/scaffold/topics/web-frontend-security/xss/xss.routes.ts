import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

export const xssRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: [
        {
          docAddress:
            'content/web-frontend-security/xss/xss-taxonomy-overview.md',
          slug: 'xss',
          title: 'XSS & Execution Sinks',
          topic: 'Web & Frontend Security',
        },
      ] satisfies Content[],
      role: 'subject' satisfies ContentPageRole,
    },
  },
];
