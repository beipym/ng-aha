import { Route } from '@angular/router';
import { IndexComponent } from './index/index.component';

interface TopicsRouteData {
  title: string;
  summary: string;
}

export type TopicRoute = Route & {
  path: string;
  data?: TopicsRouteData;
};
//TODO: no need for custom data type
//TODO: no need for index page i guess
export const scaffoldRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: IndexComponent },
  {
    path: 'browser-storage',
    data: { title: ' Browser Storage ', summary: '' },
    loadChildren: () =>
      import('./topics/browser-storage/browser-storage.routes').then(
        (m) => m.browserStorageRoutes,
      ),
  },
  // {
  //   path: 'web-frontend-security',
  //   data: { title: ' Web & Frontend Security ', summary: '' },
  //   loadChildren: () =>
  //     import('./topics/web-frontend-security/web-frontend-security.routes').then(
  //       (m) => m.webFrontendSecurityRoutes,
  //     ),
  // },
  {
    path: 'software-principles',
    data: {
      title: 'Software Principles',
      summary: '',
    },
    loadChildren: () =>
      import('./topics/software-principles/software-principles.routes').then(
        (m) => m.softwarePrinciplesRoutes,
      ),
  },
];
