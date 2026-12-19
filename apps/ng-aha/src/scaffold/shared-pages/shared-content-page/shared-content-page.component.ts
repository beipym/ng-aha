import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { GenericArticleComponent } from '../generic-article.component';
import { TableOfContentsComponent } from '../table-of-contents/table-of-contents.component';
import { Content, ContentMeta, ContentPageRole } from '../content-list-model';

@Component({
  selector: 'app-shared-topic-page',
  imports: [GenericArticleComponent, TableOfContentsComponent, RouterModule],
  templateUrl: './shared-content-page.component.html',
})
export class SharedContentPageComponent {
  readonly subjects = input<readonly Content[]>();
  readonly concept = input<Content>();
  // readonly pageStuff = input<PageStuff>();
  readonly role = input.required<ContentPageRole>();
  readonly contentMeta = input<ContentMeta>();
}
