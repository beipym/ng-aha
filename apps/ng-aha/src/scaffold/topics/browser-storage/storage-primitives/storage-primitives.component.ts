import { Component } from '@angular/core';
import { ArticleComponent } from '../article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-browser-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './storage-primitives.component.html',
})
export class StoragePrimitivesComponent { }
