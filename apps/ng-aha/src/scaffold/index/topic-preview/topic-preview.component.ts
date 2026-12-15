import { Component } from '@angular/core';

@Component({
  selector: 'app-topic-preview',
  template: `<article
    class="min-w-0 rounded-[20px] border border-line bg-card p-[clamp(16px,4vw,32px)] shadow-[0_8px_25px_#17232108]"
    id="interpolation"
  >
    <p
      class="font-mono text-xs/normal font-bold tracking-[.12em] uppercase text-leaf"
    >
      Templates / Interpolation
    </p>
    <h2
      class="mt-[.15em] mb-[.3em] text-[clamp(1.6rem,4vw,2.5rem)] leading-[1.15] font-bold tracking-[-.04em]"
    >
      When HTML stays text
    </h2>
    <p class="text-muted">
      What happens when the value you pass to Angular interpolation looks like
      HTML? Try it before you read the answer.
    </p>
    <section
      class="my-5 rounded-[14px] bg-stage bg-[radial-gradient(#38534c_1px,transparent_1px)] bg-size-[13px_13px] p-[18px] text-stage-text"
      id="demo"
      aria-labelledby="demo-title"
    >
      <h3
        class="font-mono text-xs/normal font-bold tracking-[.12em] uppercase text-lime-accent"
        id="demo-title"
      >
        Live demo
      </h3>
      <div class="mt-3 grid grid-cols-1 gap-3 min-[431px]:grid-cols-2">
        <div>
          <label class="mb-[5px] block text-[.85rem]" for="message"
            >You type</label
          ><input
            class="block w-full min-h-11 rounded-lg border border-[#678177] bg-[#1f332d] p-[9px] text-stage-text"
            id="message"
            value="&lt;strong&gt;hello&lt;/strong&gt;"
            spellcheck="false"
            autocomplete="off"
          />
        </div>
        <div>
          <span class="mb-[5px] block text-[.85rem]" id="result-title"
            >The page shows</span
          ><output
            class="block w-full min-h-11 rounded-lg border border-[#678177] bg-[#1f332d] p-[9px] text-stage-text whitespace-pre-wrap wrap-anywhere"
            id="result"
            for="message"
            aria-labelledby="result-title"
            >&lt;strong&gt;hello&lt;/strong&gt;</output
          >
        </div>
      </div>
    </section>
    <p class="rounded-[10px] bg-[#edf5db] p-3">
      <strong>Aha!</strong> In a text position, Angular interpolation displays
      the value as text. It doesn’t turn the value into HTML elements.
    </p>
    <details class="mt-[18px] border-t border-line pt-4">
      <summary class="cursor-pointer font-bold text-leaf">
        Peek at the Angular template
      </summary>
      <pre
        class="my-4 overflow-auto rounded-[10px] bg-stage p-3.5 text-stage-text"
      ></pre>
      <p class="text-muted">
        Initialize <code>text</code> on the component. This standalone preview
        uses plain JavaScript to demonstrate the same text-rendering behavior.
      </p>
    </details>
  </article>`,
})
export class TopicPreviewComponent { }
