### ⚡ Quick-Look Overview: Core Pragmatic Engineering Principles

**The Mental Model:**
Complexity is the primary enemy of maintainable software. These three principles act as a **guardrail against over-engineering**, helping you write code that is easy to understand today and cheap to change tomorrow.

1. **KISS (Keep It Simple, Stupid):**
   - Favor straightforward, readable solutions over clever abstractions or premature optimization.
   - Simple code has fewer bugs, is faster to onboard onto, and is easier to debug under pressure.

2. **YAGNI (You Aren't Gonna Need It):**
   - Don't build features, extension points, or abstractions for hypothetical future requirements—implement them only when you actually need them.
   - Speculative code adds maintenance cost and cognitive load for zero immediate value, and future requirements rarely match what you guessed.

3. **DRY (Don't Repeat Yourself) vs. Accidental Duplication:**
   - **True DRY:** Every piece of _domain knowledge_ or _business rule_ should have a single, authoritative representation (e.g., one tax-calculation function).
   - **Accidental Duplication:** Two pieces of code that _look_ identical today but represent **different business concepts** that will evolve independently. Merging them prematurely creates tight coupling—prefer a little duplication over the wrong abstraction.
