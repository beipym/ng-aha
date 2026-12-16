import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scope-lifecycle-clear-site-header',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './clear-site-data.component.html',
})
export class ClearSiteDataComponent { }
