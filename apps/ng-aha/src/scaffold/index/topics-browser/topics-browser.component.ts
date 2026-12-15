import { Component } from '@angular/core';
import { scaffoldRoutes } from '../../scaffold.routes';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-topics-browser',
  imports: [RouterModule],
  templateUrl: './topics-browser.component.html',
})
export class TopicsBrowserComponent {
  readonly topics = scaffoldRoutes.flatMap(({ path, data }) => {
    if (!data || !path) return [];
    return { path, ...data };
  });
}
