import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-opfs',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './bfcache.component.html',
})
export class BfcacheComponent { }
