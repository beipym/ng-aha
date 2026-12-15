`XMLHttpRequest` was how JavaScript asked the browser to make an HTTP request **without reloading the page**. Think of it as `fetch()`’s older cousin who calls you five times with status updates before saying, “Yeah, I got it.”

```js
var xhr = new XMLHttpRequest();

xhr.open('GET', '/menu.json', true);

xhr.onreadystatechange = function () {
  if (xhr.readyState !== 4) return; // Not finished yet.

  if (xhr.status === 200) {
    var menu = JSON.parse(xhr.responseText);
    console.log(menu);
  } else {
    console.log("Couldn't load the menu. Status: " + xhr.status);
  }
};

xhr.send(null);
```

**Aha #1: `open()` doesn’t send anything.** It sets up the method and URL. The `true` means asynchronous: the page can keep responding while the request runs. `send()` is what actually starts it.

**Aha #2: `readyState` and `status` answer different questions.** `readyState === 4` means “I’m done.” `status === 200` means “The server said OK.” A `404` is also done. It’s just done _disappointingly_.

**Aha #3: The `XML` in `XMLHttpRequest` is historical baggage.** `responseText` gives you text. Here it’s JSON, so `JSON.parse()` turns it into a JavaScript value. XHR is the delivery driver; it doesn’t unpack your groceries.

XMLHttpRequest (XHR) is still supported in modern browsers and isn’t deprecated. It’s common in older codebases, and some libraries still use it under the hood.

For new browser code, fetch() is usually the simpler choice. One good reason to reach for XHR today is a file upload progress bar: xhr.upload.onprogress tells you how many bytes have been uploaded, and fetch() doesn’t offer an equivalent built-in event.

** Aha #4: Seeing XHR in DevTools doesn’t necessarily mean someone wrote new XMLHttpRequest() in your app. Your library might be making that call for you. The old delivery driver is still on the payroll.
