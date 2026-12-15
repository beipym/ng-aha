import { Route } from '@angular/router';
import { IndexComponent } from './index/index.component';
import { BrowserStorageComponent } from './topics/browser-storage/browser-storage.component';

interface TopicsRouteData {
  title: string;
  summary: string;
}

type TopicRoute = Route & {
  path: string;
  data?: TopicsRouteData;
};

export const scaffoldRoutes: TopicRoute[] = [
  { path: '', component: IndexComponent },
  {
    path: 'browser-storage',
    data: { title: ' Browser Storage ', summary: '' },
    component: BrowserStorageComponent,
  },
];
