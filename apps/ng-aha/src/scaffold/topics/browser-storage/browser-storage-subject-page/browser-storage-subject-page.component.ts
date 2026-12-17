import { Component, input } from '@angular/core';
import { ArticleComponent } from '../article.component';
import { RouterModule } from '@angular/router';

export interface TopicSubjects {
  slug: string;
  title: string;
  topic: string;
  docAddress: string;
}

@Component({
  selector: 'app-browser-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './browser-storage-subject-page.component.html',
})
export class BrowserStorageSubjectPageComponent {
  readonly subjects = input.required<readonly TopicSubjects[]>();
  readonly details = input<string>();
}
