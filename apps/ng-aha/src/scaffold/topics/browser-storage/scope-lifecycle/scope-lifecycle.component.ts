import { Component } from '@angular/core';
import { ArticleComponent } from '../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scope-lifecycle',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './scope-lifecycle.component.html',
})
export class ScopeLifecycleComponent { }
