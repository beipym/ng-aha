import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-session-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './session-storage.component.html',
})
export class SessionStorageComponent { }
