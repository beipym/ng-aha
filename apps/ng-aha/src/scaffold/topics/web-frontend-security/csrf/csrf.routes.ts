import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Cross-Site Request Forgery (CSRF) & Ambient Authority';
const fileBaseAddress = 'content/web-frontend-security/csrf/';

const concepts = [
  { slug: 'csrf-mechanics', title: 'CSRF Mechanics' },
  { slug: 'csrf-mitigation-strategies', title: 'CSRF Mitigation Strategies' },
  { slug: 'samesite-cookie-defenses', title: 'SameSite Cookie Defenses' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const csrfRoutes: Route[] = [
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
