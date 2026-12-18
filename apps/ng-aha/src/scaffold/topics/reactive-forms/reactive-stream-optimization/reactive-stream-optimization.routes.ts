import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Reactive Stream Optimization';
const fileBaseAddress = 'content/reactive-stream-optimization';

const concepts = [
  { slug: 'event-storm-mitigation', title: 'Event Storm Mitigation' },
  {
    slug: 'onpush-strategy-compatibility',
    title: 'OnPush Strategy Compatibility',
  },
  { slug: 'update-trigger-tuning', title: 'Update Trigger Tuning' },
];

export const reactiveStreamOptimizationRoutes: Route[] = [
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
