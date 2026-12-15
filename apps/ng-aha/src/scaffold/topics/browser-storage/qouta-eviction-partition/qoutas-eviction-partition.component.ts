import { Component } from '@angular/core';
import { ArticleComponent } from '../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scope-lifecycle',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './qoutas-eviction-partition.component.html',
})
export class QoutasEvictionPartitionComponent { }
