import { Route } from '@angular/router';
import { PerformanceCrossTabComponent } from './performance-cross-tab.component';
import { GenericReaderComponent } from '../browser-storage-reader/generic-reader.component';

export const performanceCrossTabRoutes: Route[] = [
  { path: '', pathMatch: 'full', component: PerformanceCrossTabComponent },
  {
    path: 'serialization-overhead',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/performance-cross-tab/serialization-overhead.md',
      title: 'Synchronous vs Asynchronous I/O & Serialization Overhead ',
    },
  },
  {
    path: 'cross-tab-coms',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/performance-cross-tab/cross-tab-coms.md',
      title: 'Cross-Tab Communication (storage event, BroadcastChannel) ',
    },
  },
  {
    path: 'web-locks-api',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/performance-cross-tab/web-locks-api.md',
      title: 'Web Locks API  ',
    },
  },
];
