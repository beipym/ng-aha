import { TopicRoute } from '../../../scaffold.routes';
import { CacheStorageComponent } from './cache-storage/cache-storage.component';
import { ClientSideDbsComponent } from './client-side-dbs/client-side-dbs.component';
import { CookiesComponent } from './cookies/cookies.component';
import { IndexedDBComponent } from './indexed-db/indexed-db.component';
import { LocalStorageComponent } from './local-storage/local-storage.component';
import { OpfsComponent } from './opfs/opfs.component';
import { QoutaComponent } from './qouta/qouta.component';
import { SessionStorageComponent } from './session-storage/session-storage.component';
import { StoragePrimitivesComponent } from './storage-primitives.component';

export const storagePrimitivesRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: StoragePrimitivesComponent },
  { path: 'local-storage', component: LocalStorageComponent },
  { path: 'session-storage', component: SessionStorageComponent },
  { path: 'cookies', component: CookiesComponent },
  { path: 'indexed-db', component: IndexedDBComponent },
  { path: 'cache-storage', component: CacheStorageComponent },
  { path: 'opfs', component: OpfsComponent },
  { path: 'client-side-dbs', component: ClientSideDbsComponent },
  { path: 'qouta', component: QoutaComponent },
];
