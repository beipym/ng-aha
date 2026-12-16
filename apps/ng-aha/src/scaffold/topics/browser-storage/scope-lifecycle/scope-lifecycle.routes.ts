import { TopicRoute } from '../../../scaffold.routes';
import { BfcacheComponent } from './bfcache/bfcache.component';
import { ClearSiteDataComponent } from './clear-site-data/clear-site-data.component';
import { IncognitoComponent } from './incognito/incognito.component';
import { OriginVsSiteScopingComponent } from './origin-vs-site-scoping/origin-vs-site-scoping.component';
import { PersistenceExpirationComponent } from './persistence-expiration/persistence-expiration.component';
import { ScopeLifecycleComponent } from './scope-lifecycle.component';

export const scopeLifecycleRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: ScopeLifecycleComponent },
  { path: 'origin-vs-site-scoping', component: OriginVsSiteScopingComponent },
  { path: 'persistence-expiration', component: PersistenceExpirationComponent },
  { path: 'incognito', component: IncognitoComponent },
  { path: 'bfcache', component: BfcacheComponent },
  { path: 'clear-site-data', component: ClearSiteDataComponent },
];
