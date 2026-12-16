import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-quota',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './quota.component.html',
})
export class QuotaComponent { }
