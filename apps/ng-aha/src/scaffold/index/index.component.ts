import { Component } from '@angular/core';
import { TopicsBrowserComponent } from './topics-browser/topics-browser.component';
import { TopicPreviewComponent } from './topic-preview/topic-preview.component';

@Component({
  selector: 'app-index',
  imports: [TopicsBrowserComponent, TopicPreviewComponent],
  templateUrl: './index.component.html',
})
export class IndexComponent { }
