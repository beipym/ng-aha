import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MarkdownComponent } from 'ngx-markdown';

@Component({
  selector: 'generic-article-component',
  imports: [MarkdownComponent, RouterModule],
  template: `
    <article
      class="min-w-0 rounded-[20px] border border-line bg-card p-[clamp(16px,4vw,32px)] shadow-[0_8px_25px_#17232108]"
    >
      <p
        class="font-mono text-xs/[1.5] font-bold tracking-[.12em] uppercase text-leaf"
      >
        {{ title() }}
      </p>

      <div
        class="prose mt-6 border-t border-line pt-6 pb-6 prose-code:before:content-none prose-code:after:content-none "
      >
        <markdown [src]="src()"></markdown>
      </div>
      @if (exploreLink(); as link) {
        <div class="flex flex-row border-t">
          <a
            [routerLink]="exploreLink()"
            class="group mt-4 inline-flex items-center gap-2 rounded-lg
           bg-amber-100 px-3.5 py-2 text-sm font-semibold text-amber-950
           transition-colors hover:bg-amber-200
           focus-visible:outline-2 focus-visible:outline-offset-2
           focus-visible:outline-amber-700
           cursor-pointer
          "
          >
            Explore {{ exploreLinkTitle() }}
            <svg
              class="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </a>
        </div>
      }
    </article>
  `,
})
export class GenericArticleComponent {
  readonly src = input.required<string>();
  readonly title = input.required<string>();
  readonly exploreLink = input<string>();
  readonly exploreLinkTitle = input<string>();
}
