import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-opfs',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './opfs.component.html',
})
export class OpfsComponent { }
