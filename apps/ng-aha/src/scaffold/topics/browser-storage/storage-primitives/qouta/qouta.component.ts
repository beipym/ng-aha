import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-qouta',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './qouta.component.html',
})
export class QoutaComponent { }
