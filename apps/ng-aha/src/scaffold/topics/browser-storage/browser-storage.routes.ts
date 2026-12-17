import { TopicRoute } from '../../scaffold.routes';
import { BrowserStorageComponent } from './browser-storage.component';

export const browserStorageRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: BrowserStorageComponent },
  {
    path: 'storage-primitives',
    loadChildren: () =>
      import('./storage-primitives/storage-primitives.routes').then(
        (m) => m.storagePrimitivesRoutes,
      ),
  },
  {
    path: 'scope-lifecycle',
    loadChildren: () =>
      import('./scope-lifecycle/scope-lifecycle.routes').then(
        (m) => m.scopeLifecycleRoutes,
      ),
  },
  {
    path: 'quotas-eviction-partition',
    loadChildren: () =>
      import('./quotas-eviction-partition/quotas-eviction-partition.routes').then(
        (m) => m.quotasEvictionPartitionRoutes,
      ),
  },
  {
    path: 'performance-cross-tab',
    loadChildren: () =>
      import('./performance-cross-tab/performance-cross-tab.routes').then(
        (m) => m.performanceCrossTabRoutes,
      ),
  },
  {
    path: 'security-privacy',
    loadChildren: () =>
      import('./security-privacy/security-privacy.routes').then(
        (m) => m.securityPrivacyRoutes,
      ),
  },
  {
    path: 'offline-patterns',
    loadChildren: () =>
      import('./offline-patterns/offline-patterns.routes').then(
        (m) => m.offlinePatternsRoutes,
      ),
  },
  {
    path: 'tooling',
    loadChildren: () =>
      import('./tooling/tooling.routes').then((m) => m.toolingRoutes),
  },
];
