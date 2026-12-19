import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentMeta,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'SOLID';
const fileBaseAddress = 'content/software-principles/solid';
const principles = [
  {
    slug: 'single-responsibility-principle',
    title: 'Single Responsibility Principle',
  },
  { slug: 'open-closed-principle', title: 'Open/Closed Principle' },
  {
    slug: 'liskov-substitution-principle',
    title: 'Liskov Substitution Principle',
  },
  {
    slug: 'interface-segregation-principle',
    title: 'Interface Segregation Principle',
  },
  {
    slug: 'dependency-inversion-ioc-di',
    title: 'Dependency Inversion, IoC & DI',
  },
];

export const solidRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: principles.map(({ slug, title }) => ({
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
  ...principles.map(({ slug, title }): Route => ({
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
