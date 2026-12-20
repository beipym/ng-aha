### Topic: Optimizing Rendering Performance for Large Datasets in Angular

#### 1. Change Detection Mechanics & `ChangeDetectionStrategy.OnPush`

- Default vs. `OnPush` Mechanics (Tree traversal, subtree skipping, dirty vs. `===` reference checking) `[Core]`
- Triggers for `OnPush` Checks (Input references, DOM events, `markForCheck()`, `detectChanges()`, `async` pipe) `[Core]`
- Immutability Patterns (Shallow reference copies vs. in-place mutations) `[Core]`
- Detaching from Change Detection (`detach()` and `reattach()` for high-throughput batching) `[Next]`

#### 2. Virtual Scrolling & DOM Recycling (`@angular/cdk/scrolling`)

- CDK Virtual Scroll Architecture (`cdk-virtual-scroll-viewport`, `*cdkVirtualFor`, `itemSize` vs. `autosize`) `[Core]`
- Viewport Metrics & Buffering (`minBufferPx` and `maxBufferPx`) `[Next]`
- Infinite Scrolling & Data Slicing (`CollectionViewer`, `DataSource<T>`, cursor-based pagination) `[Core]`
- DOM Node Recycling & Scroll Jitter (Scroll jumps, `scrollToIndex`, preserving focus/component state) `[Advanced]`

#### 3. Fine-Grained Reactivity: Signals & Modern Zoneless Angular

- Signals vs. Zone.js Overhead (`signal()`, `computed()`, `effect()` vs. Zone.js monkey-patching) `[Core]`
- Zoneless Architecture Configuration (`provideExperimentalZonelessChangeDetection()`, removing `zone.js`) `[Next]`
- Signal-Based Data Pipelines (Memoized transformations with `computed()`) `[Core]`
- Hybrid Interoperability (`toSignal()`, `toObservable()`, cancellation & memory safety) `[Next]`

#### 4. Template-Level & Directive Rendering Optimizations

- `@for` Built-in Control Flow & `track` (Unique identity tracking, avoiding DOM recreation) `[Core]`
- Template Expression Cost (Avoiding method calls in loops; pure pipes vs. computed signals) `[Core]`
- Micro-Templates & Structural Deferral (`@defer (on viewport)`, `@defer (on idle)`) `[Next]`

#### 5. Running Code Outside the Angular Zone

- `NgZone.runOutsideAngular()` (Bypassing CD for high-frequency events like scroll, drag, mousemove) `[Core]`
- Re-entering the Zone (`NgZone.run()` for finalized UI updates) `[Next]`

#### 6. Off-Thread Computation & Memory Leak Prevention

- Web Workers for Data Processing (Offloading heavy filtering, sorting, batch validation) `[Advanced]`
- Memory Lifecycle & Stream Teardown (Detached DOM nodes, caches, `takeUntilDestroyed()`, circular references) `[Core]`
