import { Route } from '@angular/router';
import { QuotasEvictionPartitionReaderComponent } from './quotas-eviction-partition-reader/quotas-eviction-partition-reader.component';
import { QuotasEvictionPartitionComponent } from './quotas-eviction-partition.component';

export const quotasEvictionPartitionRoutes: Route[] = [
  { path: '', pathMatch: 'full', component: QuotasEvictionPartitionComponent },
  {
    path: 'storage-quotas',
    component: QuotasEvictionPartitionReaderComponent,
    data: {
      src: 'content/browser-storage/quotas-eviction-partition/quotas-eviction-partition-reader/storage-quotas.md',
      title: 'Storage Quotas',
    },
  },
  {
    path: 'eviction-policies',
    component: QuotasEvictionPartitionReaderComponent,
    data: {
      src: 'content/browser-storage/quotas-eviction-partition/quotas-eviction-partition-reader/eviction-policies.md',
      title: 'Eviction Policies',
    },
  },
  {
    path: 'storage-partitioning',
    component: QuotasEvictionPartitionReaderComponent,
    data: {
      src: 'content/browser-storage/quotas-eviction-partition/quotas-eviction-partition-reader/storage-partitioning.md',
      title: 'Storage Partitioning',
    },
  },
];
