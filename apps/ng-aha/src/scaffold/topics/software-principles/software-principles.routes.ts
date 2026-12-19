import { Route } from '@angular/router';
import {
  Content,
  ContentPageRole,
} from '../../shared-pages/content-list-model';
import { SharedContentPageComponent } from '../../shared-pages/shared-content-page/shared-content-page.component';

const routeTopic = 'Web & Frontend Security';
const fileBaseAddress = 'content/web-frontend-security';

const topics = [
  { slug: 'auth', title: 'Authentication' },
  { slug: 'clickjacking', title: 'Clickjacking' },
  { slug: 'client-side-scripts', title: 'Client-Side Scripts' },
  { slug: 'cross-origin', title: 'Cross-Origin' },
  { slug: 'csp', title: 'Content Security Policy (CSP)' },
  { slug: 'csrf', title: 'Cross-Site Request Forgery (CSRF)' },
  { slug: 'modern-security-headers', title: 'Modern Security Headers' },
  { slug: 'xss', title: 'Cross-Site Scripting (XSS)' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const softwarePrinciplesRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: topics.map(({ slug, title }) => ({
        slug,
        title,
        topic: routeTopic,
        docAddress: `${fileBaseAddress}/${slug}/${slug}-overview.md`,
      })) satisfies Content[],
      role: 'subject' satisfies ContentPageRole,
    },
  },
  // {
  //   path: 'xss',
  //   loadChildren: () => import('./xss/xss.routes').then((m) => m.xssRoutes),
  // },
  // {
  //   path: 'csp',
  //   loadChildren: () => import('./csp/csp.routes').then((m) => m.cspRoutes),
  // },
  // {
  //   path: 'csrf',
  //   loadChildren: () => import('./csrf/csrf.routes').then((m) => m.csrfRoutes),
  // },
  // {
  //   path: 'cross-origin',
  //   loadChildren: () =>
  //     import('./cross-origin/cross-origin.routes').then(
  //       (m) => m.crossOriginRoutes,
  //     ),
  // },
  // {
  //   path: 'auth',
  //   loadChildren: () => import('./auth/auth.routes').then((m) => m.authRoutes),
  // },
  // {
  //   path: 'clickjacking',
  //   loadChildren: () =>
  //     import('./clickjacking/clickjacking.routes').then(
  //       (m) => m.clickjackingRoutes,
  //     ),
  // },
  // {
  //   path: 'client-side-scripts',
  //   loadChildren: () =>
  //     import('./client-side-scripts/client-side-scripts.routes').then(
  //       (m) => m.clientSideScriptsRoutes,
  //     ),
  // },
];
