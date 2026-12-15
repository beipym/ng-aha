import { Component } from '@angular/core';

@Component({
  selector: 'app-topic-preview',
  template: `<article
    class="min-w-0 rounded-[20px] border border-line bg-card p-[clamp(16px,4vw,32px)] shadow-[0_8px_25px_#17232108]"
    id="interpolation"
  >
    <p
      class="font-mono text-xs/normal font-bold tracking-[.12em] uppercase text-leaf"
    ></p>
    <h2
      class="mt-[.15em] mb-[.3em] text-[clamp(1.6rem,4vw,2.5rem)] leading-[1.15] font-bold tracking-[-.04em]"
    >
      Browser Storage
    </h2>
    <p class="text-muted">
      Basic Overview of everything you need to know about browser storage
    </p>
    <p class="rounded-[10px] bg-[#edf5db] p-3">
      <strong>Aha!</strong> I Have to Choose an item from the topics sidebar for
      this to work !
    </p>
  </article>`,
})
export class TopicPreviewComponent { }
