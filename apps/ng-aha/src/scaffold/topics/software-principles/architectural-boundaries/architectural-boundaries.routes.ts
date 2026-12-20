import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Architectural Boundaries';
const fileBaseAddress = 'content/software-principles/architectural-boundaries';

const concepts = [
  {
    slug: 'clean-hexagonal-onion-architecture',
    title: 'Clean, Hexagonal & Onion Architecture',
  },
  { slug: 'cqs-cqrs', title: 'CQS & CQRS' },
  { slug: 'separation-of-concerns', title: 'Separation of Concerns' },
];

export const architecturalBoundariesRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: concepts.map(({ slug, title }) => ({
        docAddress: `${fileBaseAddress}/${slug}-overview.md`,
        slug,
        title,
        topic: routeTopic,
      })) satisfies Content[],
      role: 'subject' satisfies ContentPageRole,
      contentMeta: {
        baseUrl: '',
        subTitle: 'back to school',
        title: 'Architectural Boundaries & Domain Isolation',
        description: '',
      } satisfies ContentMeta,
    },
  },
  ...concepts.map(({ slug, title }): Route => ({
    path: slug,
    component: SharedContentPageComponent,
    data: {
      concept: {
        docAddress: `${fileBaseAddress}/${slug}.md`,
        slug,
        title,
        topic: routeTopic,
      } satisfies Content,
      role: 'concept' satisfies ContentPageRole,
    },
  })),
];
