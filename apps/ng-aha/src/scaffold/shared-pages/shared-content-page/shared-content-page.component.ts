import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { GenericArticleComponent } from '../generic-article.component';
import { TableOfContentsComponent } from '../table-of-contents/table-of-contents.component';
import { JsonPipe } from '@angular/common';
import { Content, ContentPageRole } from '../content-list-model';

@Component({
  selector: 'app-shared-topic-page',
  imports: [
    GenericArticleComponent,
    TableOfContentsComponent,
    RouterModule,
    JsonPipe,
  ],
  templateUrl: './shared-content-page.component.html',
})
export class SharedContentPageComponent {
  readonly subjects = input<readonly Content[]>();
  readonly concept = input<Content>();
  // readonly pageStuff = input<PageStuff>();
  readonly role = input.required<ContentPageRole>();
}
