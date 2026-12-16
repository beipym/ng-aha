import { TopicRoute } from '../../../scaffold.routes';
import { OriginVsSiteScopingComponent } from './origin-vs-site-scoping/origin-vs-site-scoping.component';
import { PersistenceExpirationComponent } from './persistence-expiration/persistence-expiration.component';
import { ScopeLifecycleComponent } from './scope-lifecycle.component';

export const scopeLifecycleRoutes: TopicRoute[] = [
  { path: '', pathMatch: 'full', component: ScopeLifecycleComponent },
  { path: 'origin-vs-site-scoping', component: OriginVsSiteScopingComponent },
  { path: 'persistence-expiration', component: PersistenceExpirationComponent },
];
