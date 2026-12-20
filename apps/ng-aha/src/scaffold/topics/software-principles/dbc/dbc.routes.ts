import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Design by Contract';
const fileBaseAddress = 'content/software-principles/dbc';

const concepts = [
  { slug: 'contract-enforcement', title: 'Contract Enforcement' },
  {
    slug: 'fail-fast-vs-fault-tolerant',
    title: 'Fail Fast vs. Fault Tolerance',
  },
  {
    slug: 'robustness-principle-postels-law',
    title: "Robustness Principle (Postel's Law)",
  },
];

export const dbcRoutes: Route[] = [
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
      contentMeta: {
        baseUrl: '',
        subTitle: 'back to school',
        title: 'Design By Contract',
        description: '',
      } satisfies ContentMeta,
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
