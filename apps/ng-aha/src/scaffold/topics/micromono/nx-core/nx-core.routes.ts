import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Nx Core';
const fileBaseAddress = 'content/nx-core';

const concepts = [
  {
    slug: 'computation-caching-cloud-acceleration',
    title: 'Computation Caching & Cloud Acceleration',
  },
  {
    slug: 'project-graph-dependency-resolution',
    title: 'Project Graph & Dependency Resolution',
  },
  {
    slug: 'task-pipeline-execution-graph',
    title: 'Task Pipeline & Execution Graph',
  },
];

export const nxCoreRoutes: Route[] = [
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
