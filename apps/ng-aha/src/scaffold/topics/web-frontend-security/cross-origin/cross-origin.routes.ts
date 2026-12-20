import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import { ContentPageRole } from '../../../shared-pages/content-list-model';

const routeTopic = 'Content Security Policy (CSP) & Defense-in-Depth';
const fileBaseAddress = 'content/web-frontend-security/csp/';

const concepts = [
  { slug: 'same-origin-policy', title: 'Same-Origin Policy' },
  { slug: 'cors', title: 'Cross-Origin Resource Sharing (CORS)' },
  { slug: 'cors-credentials', title: 'CORS & Credentials' },
  { slug: 'cross-origin-isolation', title: 'Cross-Origin Isolation' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const crossOriginRoutes: Route[] = [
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
