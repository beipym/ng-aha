import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Deeply Nested Forms';
const fileBaseAddress = 'content/deeply-nested-forms';

const concepts = [
  { slug: 'dynamic-record-mutation', title: 'Dynamic Record Mutation' },
  { slug: 'form-decomposition-patterns', title: 'Form Decomposition Patterns' },
  { slug: 'form-structure-typing', title: 'Form Structure Typing' },
  { slug: 'hierarchical-state-trees', title: 'Hierarchical State Trees' },
];

export const deeplyNestedFormsRoutes: Route[] = [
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
