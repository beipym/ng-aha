File System Access API lets a web app open a local file and save changes back to that same file, with your permission. Think browser-based text editor: Ctrl+S saves notes.txt instead of downloading notes (7).txt.

                                                                    js

// Call this from a button click.
async function openAndSave() {
const [handle] = await window.showOpenFilePicker();

const file = await handle.getFile();
const text = await file.text();

// Demo: append a line and save it back to the original file.
const writable = await handle.createWritable();
await writable.write(text + "\nEdited in the browser.");
await writable.close();
}

Aha #1: A File is a snapshot; a file handle lets you go back. getFile() gives you the file’s contents as they were when you called it. The handle lets you get a fresh snapshot later or request permission to write.

Aha #2: Picking one file doesn’t hand over your hard drive. The app gets access to what you choose, and the browser may ask separately before allowing writes. The picker methods need a secure context and a user action, like a click.

Aha #3: This isn’t XHR or fetch(). The example edits a file locally. Nothing gets uploaded unless you separately send it over the network.

The picker methods aren’t supported in every browser, so feature-detect showOpenFilePicker and fall back to <input type="file"> for opening and a download for saving.
