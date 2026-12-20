import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import { ContentPageRole } from '../../../shared-pages/content-list-model';

const routeTopic = 'Framing, UI Redress & Clickjacking';
const fileBaseAddress = 'content/web-frontend-security/Clickjacking/';

const concepts = [
  { slug: 'clickjacking-mechanics', title: 'Clickjacking Mechanics' },
  { slug: 'framing-defense-directives', title: 'Framing Defense Directives' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const clickjackingRoutes: Route[] = [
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
