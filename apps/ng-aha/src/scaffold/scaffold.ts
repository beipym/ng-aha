import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-scaffold',
  imports: [RouterModule],
  template: ` <div>
    <header class="border-b border-line">
      <div
        class="mx-auto max-w-[1080px] px-[clamp(16px,4vw,40px)] flex flex-wrap items-center justify-between gap-3 py-[18px]"
      >
        <a
          class="flex items-center gap-2.5 text-[1.2rem] font-extrabold"
          href="#top"
          ><span
            class="rounded-[10px] bg-ink px-[9px] py-0.5 text-lime-accent"
            aria-hidden="true"
            >!</span
          >ng aha!</a
        >
        <nav
          class="flex gap-4 text-[.9rem] text-leaf underline"
          aria-label="Main"
        >
          <a href="#topics">Browse topics</a><a href="#demo">Try a demo</a>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-[1080px] px-[clamp(16px,4vw,40px)]">
      <router-outlet></router-outlet>
    </main>
  </div>`,
})
export class Scaffold { }
