import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ArticleComponent } from '../article.component';

@Component({
  selector: 'app-scope-lifecycle',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './generic-reader.component.html',
})
export class GenericReaderComponent {
  readonly src = input.required<string>();
  readonly title = input.required<string>();
}
