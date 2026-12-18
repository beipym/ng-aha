import { Route } from '@angular/router';
import { SharedContentPageComponent } from '../../../shared-pages/shared-content-page/shared-content-page.component';
import { ContentPageRole } from '../../../shared-pages/content-list-model';

const routeTopic = 'Content Security Policy (CSP) & Defense-in-Depth';
const fileBaseAddress = 'content/web-frontend-security/csp/';

const concepts = [
  { slug: 'core-csp-directives', title: 'Core CSP Directives' },
  { slug: 'csp-execution-hardening', title: 'CSP Execution Hardening' },
  { slug: 'csp-exfiltration-blocking', title: 'CSP Exfiltration Blocking' },
  { slug: 'csp-reporting-rollout', title: 'CSP Reporting & Rollout' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const cspRoutes: Route[] = [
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
