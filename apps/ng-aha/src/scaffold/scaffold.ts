import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scaffold',
  imports: [RouterModule],
  template: `<router-outlet></router-outlet>`,
})
export class Scaffold { }
