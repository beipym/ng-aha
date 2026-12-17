import { Route } from '@angular/router';
import {
  BrowserStorageSubjectPageComponent,
  TopicSubjects,
} from '../browser-storage-subject-page/browser-storage-subject-page.component';
import { GenericReaderComponent } from '../browser-storage-reader/generic-reader.component';

export const securityPrivacyRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: BrowserStorageSubjectPageComponent,
    data: {
      subjects: [
        {
          docAddress:
            'content/browser-storage/security-privacy/token-storage-tradeoffs-overview.md',
          slug: 'token-storage-tradeoffs',
          title: 'Token Storage Trade-offs',
          topic: 'Security & Privacy',
        },
      ] satisfies TopicSubjects[],
    },
  },
  {
    path: 'token-storage-tradeoffs',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/security-privacy/token-storage-tradeoffs.md',
      title: 'Security & Privacy',
    },
  },
];
