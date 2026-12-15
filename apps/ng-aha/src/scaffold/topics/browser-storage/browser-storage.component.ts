import { Component } from '@angular/core';
import { ArticleComponent } from './article.component';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-browser-storage',
  imports: [ArticleComponent, RouterModule],
  templateUrl: './browser-storage.component.html',
})
export class BrowserStorageComponent { }
