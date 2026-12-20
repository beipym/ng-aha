import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Content Security Policy (CSP) & Defense-in-Depth';
const fileBaseAddress = 'content/web-frontend-security/xss/';
const concepts = [
  { slug: 'hsts-transport-security', title: 'HSTS & Transport Security' },
  { slug: 'mime-sniffing-nosniff', title: 'MIME Sniffing & nosniff' },
  { slug: 'permissions-policy', title: 'Permissions Policy' },
  { slug: 'referrer-policy', title: 'Referrer Policy' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const modernSecurityHeadersRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      role: 'subject' satisfies ContentPageRole,
      subjects: concepts.map((concept) => ({
        ...concept,
        docAddress: `${fileBaseAddress}/${concept.slug}-overview.md`,
      })),
    },
  },
  ...concepts.map((concept) => ({
    path: concept.slug,
    component: SharedContentPageComponent,
    data: {
      role: 'concept' satisfies ContentPageRole,
      concept: {
        ...concept,
        docAddress: `${fileBaseAddress}/${concept.slug}.md`,
      },
    },
  })),
];
