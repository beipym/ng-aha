import { Component } from '@angular/core';
import { ArticleComponent } from '../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scope-performance-cross-tab',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './performance-cross-tab.component.html',
})
export class PerformanceCrossTabComponent { }
