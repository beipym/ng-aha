import { Route } from '@angular/router';
import {
  BrowserStorageSubjectPageComponent,
  TopicSubjects,
} from '../browser-storage-subject-page/browser-storage-subject-page.component';
import { GenericReaderComponent } from '../browser-storage-reader/generic-reader.component';

export const offlinePatternsRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: BrowserStorageSubjectPageComponent,
    data: {
      subjects: [
        {
          docAddress:
            'content/browser-storage/offline-patterns/offline-caching-overview.md',
          slug: 'offline-caching',
          title: 'Offline Caching Strategies',
          topic: 'Offline Patterns & Data Sync',
        },
        {
          docAddress:
            'content/browser-storage/offline-patterns/background-sync-overview.md',
          slug: 'background-sync',
          title: 'Background Sync & Outbox Pattern',
          topic: 'Offline Patterns & Data Sync',
        },
        {
          docAddress:
            'content/browser-storage/offline-patterns/conflict-resolution-overview.md',
          slug: 'conflict-resulation',
          title: 'Conflict Resolution & CRDTs',
          topic: 'Offline Patterns & Data Sync',
        },
      ] satisfies TopicSubjects[],
    },
  },
  {
    path: 'offline-caching',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/offline-patterns/offline-caching.md',
      title: 'Offline Patterns & Data Sync',
    },
  },
  {
    path: 'background-sync',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/offline-patterns/background-sync.md',
      title: 'Offline Patterns & Data Sync',
    },
  },
  {
    path: 'conflict-resulation',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/offline-patterns/conflict-resolution.md',
      title: 'Offline Patterns & Data Sync',
    },
  },
];
