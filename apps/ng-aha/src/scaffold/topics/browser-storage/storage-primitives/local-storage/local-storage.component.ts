import { Component } from '@angular/core';
import { ArticleComponent } from '../../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-primitives-local-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './local-storage.component.html',
})
export class LocalStorageComponent { }
