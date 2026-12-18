import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import { ContentPageRole } from '../../../shared-pages/content-list-model';

const routeTopic = 'Authentication, Token Handling & Session State Security';
const fileBaseAddress = 'content/web-frontend-security/auth/';

const concepts = [
  { slug: 'client-token-storage', title: 'Client Token Storage' },
  { slug: 'refresh-token-rotation', title: 'Refresh Token Rotation' },
  { slug: 'session-invalidation-sync', title: 'Session Invalidation & Sync' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const authRoutes: Route[] = [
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
