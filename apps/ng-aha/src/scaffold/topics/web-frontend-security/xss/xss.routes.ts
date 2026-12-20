import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import {
  Content,
  ContentPageRole,
} from '../../../shared-pages/content-list-model';

const routeTopic = 'Web & Frontend Security';
const fileBaseAddress = 'content/web-frontend-security/xss/';

export const xssRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: [
        {
          docAddress: `${fileBaseAddress}/xss-taxonomy-overview.md`,
          slug: 'xss-taxonomy',
          title: 'XSS & Execution Sinks',
          topic: routeTopic,
        },
        {
          docAddress: `${fileBaseAddress}/injection-sinks-and-sources-overview.md`,
          slug: 'injection-sinks-and-sources',
          title: 'Injection Sinks & Sources',
          topic: routeTopic,
        },
        {
          docAddress: `${fileBaseAddress}/framework-protections-and-bypasses-overview.md`,
          slug: 'framework-protections-and-bypasses',
          title: 'Framework Protections & Bypasses',
          topic: routeTopic,
        },
        {
          docAddress: `${fileBaseAddress}/trusted-types-api-and-context-aware-encoding-overview.md`,
          slug: 'trusted-types-api-and-context-aware-encoding',
          title: 'Trusted Types API ',
          topic: routeTopic,
        },
      ] satisfies Content[],
      role: 'subject' satisfies ContentPageRole,
    },
  },
  {
    path: 'xss-taxonomy',
    component: SharedContentPageComponent,
    data: {
      concept: {
        docAddress: `${fileBaseAddress}/xss-taxonomy.md`,
        slug: 'xss-taxonomy',
        title: 'XSS & Execution Sinks',
        topic: routeTopic,
      },
      role: 'concept' satisfies ContentPageRole,
    },
  },
  {
    path: 'injection-sinks-and-sources',
    component: SharedContentPageComponent,
    data: {
      concept: {
        docAddress: `${fileBaseAddress}/injection-sinks-and-sources.md`,
        slug: 'injection-sinks-and-sources',
        title: 'Injection Sinks & Sources',
        topic: routeTopic,
      },
      role: 'concept' satisfies ContentPageRole,
    },
  },
  {
    path: 'framework-protections-and-bypasses',
    component: SharedContentPageComponent,
    data: {
      concept: {
        docAddress: `${fileBaseAddress}/framework-protections-and-bypasses.md`,
        slug: 'framework-protections-and-bypasses',
        title: 'Framework Protections & Bypasses',
        topic: routeTopic,
      },
      role: 'concept' satisfies ContentPageRole,
    },
  },
  {
    path: 'trusted-types-api-and-context-aware-encoding',
    component: SharedContentPageComponent,
    data: {
      concept: {
        docAddress: `${fileBaseAddress}/trusted-types-api-and-context-aware-encoding.md`,
        slug: 'trusted-types-api-and-context-aware-encoding',
        title: 'Trusted Types API ',
        topic: routeTopic,
      },
      role: 'concept' satisfies ContentPageRole,
    },
  },
];
