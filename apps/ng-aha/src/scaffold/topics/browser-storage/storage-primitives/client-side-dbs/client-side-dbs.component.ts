import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-client-side-dbs',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './client-side-dbs.component.html',
})
export class ClientSideDbsComponent { }
