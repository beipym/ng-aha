import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'ControlValueAccessor (CVA)';
const fileBaseAddress = 'content/cva';

const concepts = [
  {
    slug: 'complex-ui-control-wrapping',
    title: 'Wrapping Complex UI Controls',
  },
  { slug: 'cva-contract-interface', title: 'CVA Contract & Interface' },
  { slug: 'raw-vs-formatted-state', title: 'Raw vs. Formatted State' },
  {
    slug: 'validation-propagation-reentrancy',
    title: 'Validation, Propagation & Reentrancy',
  },
];

export const cvaRoutes: Route[] = [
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
