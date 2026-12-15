import { Route } from '@angular/router';
import { IndexComponent } from './index/index.component';
import { BrowserStorageComponent } from './topics/browser-storage/browser-storage.component';

interface TopicsRouteData {
  title: string;
  summary: string;
}

export type TopicRoute = Route & {
  path: string;
  data?: TopicsRouteData;
};

export const scaffoldRoutes: TopicRoute[] = [
  { path: '', component: IndexComponent },
  {
    path: 'browser-storage',
    data: { title: ' Browser Storage ', summary: '' },
    loadChildren: () =>
      import('./topics/browser-storage/browser-storage.routes').then(
        (m) => m.browserStorageRoutes,
      ),
  },
];
