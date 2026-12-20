import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Isolation & Sandboxing';
const fileBaseAddress = 'content/isolation-sandboxing';

const concepts = [
  {
    slug: 'context-leaks',
    title: 'Context Leaks',
  },
  {
    slug: 'css-style-encapsulation',
    title: 'CSS Style Encapsulation',
  },
  {
    slug: 'fault-isolation-error-boundaries',
    title: 'Fault Isolation & Error Boundaries',
  },
];

export const isolationSandboxingRoutes: Route[] = [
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
