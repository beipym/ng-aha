import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Principles';
const fileBaseAddress = 'content/software-principles/principles';

const concepts = [
  {
    slug: 'dry-vs-accidental-duplication',
    title: 'DRY vs. Accidental Duplication',
  },
  { slug: 'kiss', title: 'KISS' },
  { slug: 'yagni', title: 'YAGNI' },
];

export const principlesRoutes: Route[] = [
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
        title: 'Core Pragmatic Engineering Principles',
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
