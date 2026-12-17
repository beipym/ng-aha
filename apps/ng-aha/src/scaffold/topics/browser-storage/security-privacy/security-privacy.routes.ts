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
        {
          docAddress:
            'content/browser-storage/security-privacy/xss-csrf-overview.md',
          slug: 'xss-csrf',
          title: 'XSS & CSRF as They Relate to Storage',
          topic: 'Security & Privacy',
        },
        {
          docAddress:
            'content/browser-storage/security-privacy/bff-overview.md',
          slug: 'bff',
          title: 'Backend-for-Frontend (BFF) Pattern ',
          topic: 'Security & Privacy',
        },
        {
          docAddress:
            'content/browser-storage/security-privacy/cryptokey-overview.md',
          slug: 'cryptokey',
          title: 'CryptoKey in IndexedDB',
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
  {
    path: 'xss-csrf',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/security-privacy/xss-csrf.md',
      topic: 'Security & Privacy',
    },
  },
  {
    path: 'bff',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/security-privacy/bff.md',
      title: 'Security & Privacy',
    },
  },

  {
    path: 'cryptokey',
    component: GenericReaderComponent,
    data: {
      src: 'content/browser-storage/security-privacy/cryptokey.md',
      title: 'Security & Privacy',
    },
  },
];
