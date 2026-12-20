import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Composition over Inheritance';
const fileBaseAddress =
  'content/software-principles/composition-over-inheritance';

const concepts = [
  { slug: 'composition-mechanics', title: 'Composition Mechanics' },
  { slug: 'inheritance-pitfalls', title: 'Inheritance Pitfalls' },
];

export const compositionOverInheritanceRoutes: Route[] = [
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
        title: 'Solid Principles',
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
