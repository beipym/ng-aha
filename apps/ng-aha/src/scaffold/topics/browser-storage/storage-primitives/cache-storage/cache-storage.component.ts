import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-cache-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './cache-storage.component.html',
})
export class CacheStorageComponent { }
