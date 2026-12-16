import { TopicRoute } from '../../scaffold.routes';
import { BrowserStorageComponent } from './browser-storage.component';
import { QoutasEvictionPartitionComponent } from './qouta-eviction-partition/qoutas-eviction-partition.component';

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
    path: 'qoutas-eviction-partition',
    component: QoutasEvictionPartitionComponent,
  },
];
