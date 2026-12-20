import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Change Detection Strategy';
const fileBaseAddress = 'content/change-detection-strategy';

const concepts = [
  {
    slug: 'default-vs-onpush',
    title: 'Default vs. OnPush',
  },
  {
    slug: 'detaching-change-detection',
    title: 'Detaching Change Detection',
  },
  {
    slug: 'immutability-patterns',
    title: 'Immutability Patterns',
  },
  {
    slug: 'onpush-triggers',
    title: 'OnPush Triggers',
  },
];

export const changeDetectionStrategyRoutes: Route[] = [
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
