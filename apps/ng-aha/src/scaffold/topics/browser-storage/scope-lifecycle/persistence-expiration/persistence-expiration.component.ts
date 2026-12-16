import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-persistence-expiration',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './persistence-expiration.component.html',
})
export class PersistenceExpirationComponent { }
