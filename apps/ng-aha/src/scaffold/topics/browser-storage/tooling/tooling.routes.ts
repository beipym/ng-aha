import { Route } from '@angular/router';
import {
  BrowserStorageSubjectPageComponent,
  TopicSubjects,
} from '../browser-storage-subject-page/browser-storage-subject-page.component';
import { GenericReaderComponent } from '../browser-storage-reader/generic-reader.component';

export const toolingRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: BrowserStorageSubjectPageComponent,
    data: {
      subjects: [
        {
          docAddress: 'content/browser-storage/tooling/devtools-overview.md',
          slug: 'devtools',
          title: 'Browser DevTools ',
          topic: 'Debugging, Tooling & Telemetry',
        },
        {
          docAddress:
            'content/browser-storage/tooling/storage-error-handling-overview.md',
          slug: 'storage-error-handling',
          title: 'Storage Error Handling',
          topic: 'Debugging, Tooling & Telemetry',
        },
        {
          docAddress:
            'content/browser-storage/tooling/production-telemetry-overview.md',
          slug: 'devtools',
          title: 'Production Telemetry',
          topic: 'Debugging, Tooling & Telemetry',
        },
      ] satisfies TopicSubjects[],
    },
  },
  {
    path: 'devtools',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/tooling/devtools.md',
      title: 'Debugging, Tooling & Telemetry',
    },
  },
  {
    path: 'storage-error-handling',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/tooling/storage-error-handling.md',
      title: 'Debugging, Tooling & Telemetry',
    },
  },
  {
    path: 'production-telemetry',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/tooling/production-telemetry.md',
      title: 'Debugging, Tooling & Telemetry',
    },
  },
];
