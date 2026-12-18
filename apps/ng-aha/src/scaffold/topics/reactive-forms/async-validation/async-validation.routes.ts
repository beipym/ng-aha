import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Async Validation';
const fileBaseAddress = 'content/async-validation';

const concepts = [
  { slug: 'async-validator-contract', title: 'Async Validator Contract' },
  {
    slug: 'cancellation-debounce-pipelines',
    title: 'Cancellation & Debounce Pipelines',
  },
  {
    slug: 'pending-states-ux-coordination',
    title: 'Pending States & UX Coordination',
  },
  {
    slug: 'server-side-verification-use-cases',
    title: 'Server-Side Verification Use Cases',
  },
];

export const asyncValidationRoutes: Route[] = [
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
