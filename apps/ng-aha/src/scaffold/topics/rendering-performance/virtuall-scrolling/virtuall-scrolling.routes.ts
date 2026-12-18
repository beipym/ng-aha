import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Virtual Scrolling';
const fileBaseAddress = 'content/virtuall-scrolling';

const concepts = [
  {
    slug: 'cdk-virtual-scroll-architecture',
    title: 'CDK Virtual Scroll Architecture',
  },
  {
    slug: 'dom-recycling-scroll-jitter',
    title: 'DOM Recycling & Scroll Jitter',
  },
  {
    slug: 'infinite-scrolling-data-slicing',
    title: 'Infinite Scrolling & Data Slicing',
  },
  {
    slug: 'viewport-metrics-buffering',
    title: 'Viewport Metrics & Buffering',
  },
];

export const virtualScrollingRoutes: Route[] = [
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
