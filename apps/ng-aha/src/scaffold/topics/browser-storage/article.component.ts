import { Component, input } from '@angular/core';
import { MarkdownComponent } from 'ngx-markdown';

@Component({
  selector: 'article-component',
  imports: [MarkdownComponent],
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
        class="prose mt-6 border-t border-line pt-6 prose-code:before:content-none prose-code:after:content-none"
      >
        <markdown [src]="src()"></markdown>
      </div>
    </article>
  `,
})
export class ArticleComponent {
  readonly src = input.required<string>();
  readonly title = input.required<string>();
}
