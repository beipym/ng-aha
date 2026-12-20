# MIME Sniffing (`X-Content-Type-Options: nosniff`): Don't Let the Browser Play Detective

## 1. Mental Model: The Overly Helpful Waiter

Imagine you order a **bottle of water** (`Content-Type: text/plain`). The server hands it to the waiter (the browser), and on the label it clearly says *"Water."*

Instead of just pouring it, the waiter squints at the bottle, pops the cap, takes a sniff, and says:
> *"Hmm, smells like a spicy margarita to me! I'm gonna light it on fire and serve it as a flaming cocktail!"*

That's **MIME sniffing**. Historically, browsers tried to be "helpful" when servers sent sloppy or missing `Content-Type` headers—they'd inspect the first few bytes of a file and *guess* what it really was.

`X-Content-Type-Options: nosniff` is you slapping the waiter's hand away and saying:
> *"Read the label. If it says `text/plain`, treat it as `text/plain`. Do NOT sniff it."*

---

## 2. How It Actually Works Under the Hood

When a browser receives a response, it looks at the `Content-Type` header (e.g., `text/plain`, `image/png`, `application/javascript`).

Without `nosniff`, if a user uploads a file called `avatar.txt` (or `avatar.png`) that actually contains `<script>alert('XSS')</script>` or JavaScript code, and your server serves it with `Content-Type: text/plain` or `application/octet-stream`:
1. The browser peeks at the **magic bytes / content** of the file.
2. It thinks: *"Hey, this looks like HTML/JS!"*
3. If that file is loaded in a `<script>` tag, `<style>` tag, or navigated to directly, the browser may **execute it** as JavaScript or CSS.

With `X-Content-Type-Options: nosniff`:
- **For `<script>` tags:** The browser **refuses to execute** the response unless the `Content-Type` is a valid JavaScript MIME type (like `application/javascript` or `text/javascript`).
- **For `<link rel="stylesheet">`:** The browser **refuses to apply** the stylesheet unless the `Content-Type` is `text/css`.
- **For other fetches:** Prevents the browser from upgrading `text/plain` into `text/html` or executable content.

```http
# Server response
HTTP/1.1 200 OK
Content-Type: text/plain; charset=utf-8
X-Content-Type-Options: nosniff

<script>alert('pwned')</script>
```
With `nosniff`, the browser renders the literal text `<script>alert('pwned')</script>` instead of executing it.

> **💡 Aha! #1: It's Not Just About User Uploads**
> Even if you don't allow file uploads, `nosniff` protects your API endpoints! Suppose `/api/user?name=<script>...` returns `Content-Type: application/json` (or `text/plain`). Without `nosniff`, older/quirky browser contexts could sniff that JSON/text as HTML. With `nosniff`, the browser strictly respects `application/json`.

> **⚠️ Gotcha: `nosniff` Will Break Sloppy Dev Setups**
> If your backend or CDN accidentally serves `.js` files with `Content-Type: text/plain` or `.css` files with `Content-Type: application/octet-stream`, turning on `nosniff` will **immediately break your app**—the browser will block the script/stylesheet with a console error like:
> `Refused to execute script from '...' because its MIME type ('text/plain') is not executable, and strict MIME type checking is enabled.`

---

## 3. Practical Implementation (Show, Don't Just Tell)

### Nginx
```nginx
# Add globally in http {} or server {} block
add_header X-Content-Type-Options "nosniff" always;
```

### Node.js / Express (with `helmet`)
```js
import helmet from 'helmet';

// Enabled by default in helmet(), or explicitly:
app.use(helmet.noSniff());
```

### Raw Express Middleware
```js
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
```

> **💡 Aha! #2: There Is Literally Only One Value**
> Don't overthink the syntax. `X-Content-Type-Options` has **only one valid value** in the entire spec: `nosniff`. There is no `sniff`, no `strict`, no `max-age`. Just `nosniff`.

---

## 4. Security & Performance Implications

- **Security:**
  - Blocks **MIME-confusion XSS** attacks (e.g., polyglot files that are valid `.gif` images *and* valid JavaScript).
  - Prevents attackers from tricking `<script src="/user-upload.txt">` into running arbitrary JS.
- **Performance:**
  - Zero overhead. In fact, it saves the browser from doing extra byte-sniffing heuristics.
- **When to Use / Avoid:**
  - **Use it everywhere** in production—on HTML, APIs, static assets, and especially user-generated content (UGC) domains.
  - **Only watch out** if you have legacy servers mislabeling `.js` or `.css` files as `text/plain`. Fix the `Content-Type` first, then enable `nosniff`.

---

## 5. Quick Comparison Table

| Scenario | Without `nosniff` | With `X-Content-Type-Options: nosniff` |
| :--- | :--- | :--- |
| **`<script src="evil.txt">` (`text/plain`)** | Browser may sniff & **execute JS** 😱 | **Blocked** by browser ✅ |
| **`<link href="style.txt">` (`text/plain`)** | Browser may sniff & apply CSS | **Blocked** by browser ✅ |
| **Misconfigured `.js` served as `text/plain`** | Works (by accident) | **Breaks** until you fix `Content-Type` ⚠️ |
| **Valid `.js` served as `application/javascript`** | Works | Works ✅ |
