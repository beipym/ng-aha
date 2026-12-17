import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scope-origin-vs-site-scoping',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './origin-vs-site-scoping.component.html',
})
export class OriginVsSiteScopingComponent { }
