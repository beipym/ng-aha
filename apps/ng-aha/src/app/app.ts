import { Component } from '@angular/core';
import { Scaffold } from '../scaffold/scaffold';

@Component({
  imports: [Scaffold],
  selector: 'app-root',
  template: `<app-scaffold></app-scaffold>`,
})
export class App {
  protected title = 'ng-aha';
}
