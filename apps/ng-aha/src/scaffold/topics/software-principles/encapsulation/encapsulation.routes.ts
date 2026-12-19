import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Encapsulation';
const fileBaseAddress = 'content/software-principles/encapsulation';

const concepts = [
  {
    slug: 'encapsulation-information-hiding',
    title: 'Encapsulation & Information Hiding',
  },
  { slug: 'law-of-demeter', title: 'Law of Demeter' },
  {
    slug: 'low-coupling-high-cohesion',
    title: 'Low Coupling & High Cohesion',
  },
];

export const encapsulationRoutes: Route[] = [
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
        title: 'Encapsulation Rules',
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
