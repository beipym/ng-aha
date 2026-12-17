payam, **CSRF** stands for **Cross-Site Request Forgery**. The idea is simple: **another site tricks your browser into making a request to a site where you’re already logged in.**

### The cookie is doing its job. That’s the problem.

Imagine you’re logged in to `pizzaclub.example`. Your browser has a session cookie that says, “Yep, this is payam.”

Then you visit a sketchy site that tricks your browser into sending Pizza Club a request: **“Change my delivery address.”** If your browser’s cookie rules allow it, the browser attaches your Pizza Club cookie. If Pizza Club checks only that cookie, it may accept the change.

Your browser: “I brought ID.”  
Pizza Club: “Excellent. I forgot to ask who ordered this.” 🍕

**Aha #1: The attacker doesn’t need to steal your cookie.** Your browser can send it directly to Pizza Club. The attacker is borrowing your browser’s ability to act, not pocketing your credentials.

**Aha #2: Sending a request and reading the response are different things.** Browser rules can prevent the sketchy site from reading Pizza Club’s reply while still allowing some requests to reach Pizza Club. The attacker doesn’t need to read “Address changed!” if the address already changed.

**Aha #3: Logged in ≠ meant to do it.** A session cookie identifies the session. It doesn’t tell the server whether the request came from Pizza Club’s own page or from somewhere else.

### How you stop it

- **CSRF tokens:** Require an unpredictable token tied to the session on requests that change state. Your own page can submit it; an unrelated site generally can’t read it.
- **`SameSite` cookies:** Tell the browser to withhold the session cookie in many cross-site situations. This is a useful layer, not a reason to skip other checks.
- **Check `Origin` on sensitive requests:** Reject requests from origins you don’t trust. And keep `GET` read-only: a link should show you the pizza, not order it.

And to connect it to your earlier question: **`JSON.stringify()` makes valid JSON; it doesn’t prove who initiated the request.** JSON is the envelope. CSRF protection checks where it came from.
