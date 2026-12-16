import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-opfs',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './incognito.component.html',
})
export class IncognitoComponent { }
