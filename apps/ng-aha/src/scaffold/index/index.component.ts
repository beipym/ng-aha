import { Component } from '@angular/core';
import { TopicsBrowserComponent } from './topics-browser/topics-browser.component';

@Component({
  selector: 'app-index',
  imports: [TopicsBrowserComponent],
  templateUrl: './index.component.html',
})
export class IndexComponent { }
