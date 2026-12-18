import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import { ContentPageRole } from '../../../shared-pages/content-list-model';

const routeTopic = 'Content Security Policy (CSP) & Defense-in-Depth';
const fileBaseAddress = 'content/web-frontend-security/csp/';

const concepts = [
  { slug: 'supply-chain-vectors', title: 'Supply Chain Vectors' },
  { slug: 'subresource-integrity', title: 'Subresource Integrity' },
  {
    slug: 'browser-extension-threat-model',
    title: 'Browser Extension Threat Model',
  },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const clientSideScriptsRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      role: 'subject' satisfies ContentPageRole,
      subjects: concepts.map((concept) => ({
        ...concept,
        docAddress: `${fileBaseAddress}/${concept.slug}-overview.md`,
      })),
    },
  },
  ...concepts.map((concept) => ({
    path: concept.slug,
    component: SharedContentPageComponent,
    data: {
      role: 'concept' satisfies ContentPageRole,
      concept: {
        ...concept,
        docAddress: `${fileBaseAddress}/${concept.slug}.md`,
      },
    },
  })),
];
