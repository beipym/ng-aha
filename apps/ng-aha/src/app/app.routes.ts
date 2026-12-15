import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    loadChildren: () =>
      import('../scaffold/scaffold.routes').then((m) => m.scaffoldRoutes),
  },
];
