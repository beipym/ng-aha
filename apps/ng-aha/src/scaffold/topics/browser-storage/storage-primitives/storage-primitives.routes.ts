import { TopicRoute } from '../../../scaffold.routes';
import { CookiesComponent } from './cookies/cookies.component';
import { IndexedDBComponent } from './indexed-db/indexed-db.component';
import { LocalStorageComponent } from './local-storage/local-storage.component';
import { OpfsComponent } from './opfs/opfs.component';
import { SessionStorageComponent } from './session-storage/session-storage.component';
import { StoragePrimitivesComponent } from './storage-primitives.component';

export const storagePrimitivesRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: StoragePrimitivesComponent },
  { path: 'local-storage', component: LocalStorageComponent },
  { path: 'session-storage', component: SessionStorageComponent },
  { path: 'cookies', component: CookiesComponent },
  { path: 'indexed-db', component: IndexedDBComponent },
  { path: 'opfs', component: OpfsComponent },
];
