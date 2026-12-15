import { TopicRoute } from '../../scaffold.routes';
import { BrowserStorageComponent } from './browser-storage.component';
import { StoragePrimitivesComponent } from './storage-primitives/storage-primitives.component';

export const browserStorageRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: BrowserStorageComponent },
  {
    path: 'storage-primitives',
    component: StoragePrimitivesComponent,
  },
];
