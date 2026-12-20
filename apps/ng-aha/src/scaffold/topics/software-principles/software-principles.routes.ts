import { Route } from '@angular/router';
import {
  Content,
  ContentPageRole,
  ContentMeta,
} from '../../shared-pages/content-list-model';
import { SharedContentPageComponent } from '../../shared-pages/shared-content-page/shared-content-page.component';

const routeTopic = 'Web & Frontend Security';
const fileBaseAddress = 'content/software-principles';

const topics = [
  { slug: 'solid', title: 'Solid Principles' },
  { slug: 'encapsulation', title: 'Coupling, Cohesion & Encapsulation' },
  { slug: 'principles', title: 'Core Pragmatic Engineering Principles' },
  {
    slug: 'composition-over-inheritance',
    title: 'omposition Over Inheritance',
  },
  {
    slug: 'architectural-boundaries',
    title: 'Architectural Boundaries & Domain Isolation',
  },
  { slug: 'dbc', title: 'Design by Contract(DbC) & Defensive Programming' },
  { slug: 'reusability', title: 'Code Reusability vs.Premature Abstraction' },
].map(({ slug, title }) => ({ slug, title, topic: routeTopic }));

export const softwarePrinciplesRoutes: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    component: SharedContentPageComponent,
    data: {
      subjects: topics.map(({ slug, title }) => ({
        slug,
        title,
        topic: routeTopic,
        docAddress: `${fileBaseAddress}/${slug}/${slug}-overview.md`,
      })) satisfies Content[],
      role: 'subject' satisfies ContentPageRole,
      contentMeta: {
        baseUrl: '',
        subTitle: 'back to school',
        title: 'Software Principles',
        description: 'always stay a humble dev',
      } satisfies ContentMeta,
    },
  },
  {
    path: 'solid',
    loadChildren: () =>
      import('./solid/solid.routes').then((m) => m.solidRoutes),
  },
  {
    path: 'encapsulation',
    loadChildren: () =>
      import('./encapsulation/encapsulation.routes').then(
        (m) => m.encapsulationRoutes,
      ),
  },
  {
    path: 'principles',
    loadChildren: () =>
      import('./principles/principles.routes').then((m) => m.principlesRoutes),
  },
  {
    path: 'composition-over-inheritance',
    loadChildren: () =>
      import('./composition-over-inheritance/composition-over-inheritance.routes').then(
        (m) => m.compositionOverInheritanceRoutes,
      ),
  },
  {
    path: 'architectural-boundaries',
    loadChildren: () =>
      import('./architectural-boundaries/architectural-boundaries.routes').then(
        (m) => m.architecturalBoundariesRoutes,
      ),
  },
  {
    path: 'dbc',
    loadChildren: () => import('./dbc/dbc.routes').then((m) => m.dbcRoutes),
  },
  {
    path: 'reusability',
    loadChildren: () =>
      import('./reusability/reusability.routes').then(
        (m) => m.reusabilityRoutes,
      ),
  },
];
