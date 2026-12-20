# MIME Sniffing (`X-Content-Type-Options: nosniff`) — Quick-Look Cheatsheet

**Mental Model:** Slapping the browser's hand away so it reads the `Content-Type` label instead of sniffing the file and guessing *"Ooh, this smells like JavaScript!"*

## The Header
```http
X-Content-Type-Options: nosniff
```
*(There is literally only one valid value: `nosniff`.)*

## 💡 Aha! & ⚠️ Gotchas
- **Stops polyglot XSS:** If someone uploads `avatar.txt` containing JS and you serve it as `text/plain`, `nosniff` ensures `<script src="avatar.txt">` **refuses to execute**.
- **Strict `<script>` & `<link>` checks:** Scripts must be served with a JS MIME type (`application/javascript` / `text/javascript`); stylesheets must be `text/css`.
- **Breaks sloppy servers:** If your CDN/server accidentally serves `.js` as `text/plain`, `nosniff` will block it. Fix your `Content-Type` headers!
- **Zero downside in clean apps:** Turn it on globally (`helmet.noSniff()` or `add_header X-Content-Type-Options "nosniff" always;`).
