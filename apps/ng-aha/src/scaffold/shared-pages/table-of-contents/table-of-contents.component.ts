import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';

export interface TopicSubjects {
  slug: string;
  title: string;
  topic: string;
  docAddress: string;
}

@Component({
  selector: 'app-table-of-contents',
  imports: [RouterModule],
  templateUrl: './table-of-contents.component.html',
})
export class TableOfContentsComponent {
  readonly subjects = input.required<readonly TopicSubjects[]>();
}
