# Worship Songs

A song-sheet web app for the cell group worship team, hosted free on GitHub Pages at https://nicktantk.github.io/worship/.

- **Everyone** sees clean lyrics by default.
- **Musicians** flip the **Chords** switch to see chords above the lyrics, and can change key to **C, D, E or G**.
- **Anyone** can add or edit songs in the app. No accounts or tokens needed.

## Files

| File | What it is |
|---|---|
| `index.html`, `style.css`, `app.js` | The app |
| `songs/` | One text file per song |
| `token.enc.json` | The GitHub token the app saves with, encrypted (see below) |

## Songs

Each song is a file in `songs/` named `Title_Artist_Key.txt`, e.g. `Way Maker_Leeland_E.txt`.

- **Key** is the key the chords are written in. Leave it off (`Title_Artist.txt`) while the song has no chart; an empty file shows as "No chart yet".
- Don't use `_ / \ : * ? " < > |` in titles or artists.
- The app sorts songs alphabetically itself.

The file holds just the chart, with chords on the line above the words:

```
[Verse 1]
G              C
First line of words here
Em             D
Second line of words here

[Chorus]
C         G
Chorus words here
```

- Line each chord up above its syllable, using spaces (not tabs).
- `[Verse 1]`, `[Chorus]`, `Bridge:` etc. become section labels. `[Interlude] C G D` shows the label with chords under it.
- Chords can also go inline: `[G]First line of [C]words`.

**Focus (worship plan):** tap **Add focus**, name it, tap songs to add them, reorder with the arrows, then **Create link** and share it. People who open the link see those songs in order, with Previous / Next on each song. Nothing is saved to the repo: the plan lives in the link.

**Adding songs:** tap **+** in the app (or **Add chart** / **Edit this song** on a song), fill in the form, check the **Preview** tab, then **Save**. You can also add or edit files directly on GitHub.

## The save token (one-off, owner only)

Saving uses a fine-grained GitHub token (Only select repositories → `worship`, Contents: Read and write), stored in the repo **encrypted** as `token.enc.json`. A plain token can't be committed: GitHub blocks it and revokes it.

The encryption only hides the token from GitHub's scanner: the phrase that unlocks it is in `app.js`, so a determined person could recover it. Every change is in the GitHub history and can be undone.

**To replace the token** (expired, or to cut off access): delete the old token on GitHub, create a new one, then on a computer:

1. Open https://nicktantk.github.io/worship/ in Chrome, press F12 and open the **Console** tab.
2. Paste this, press Enter and paste the new token when asked:

   ```js
   (async () => {
     const t = prompt("New GitHub token"), enc = new TextEncoder();
     const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
     const base = await crypto.subtle.importKey("raw", enc.encode("worship-songs-app"), "PBKDF2", false, ["deriveKey"]);
     const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
       base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
     const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(t)));
     const b64 = a => btoa(String.fromCharCode(...a));
     console.log(JSON.stringify({ v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) }));
   })();
   ```

3. Copy the line it prints, open `token.enc.json` on GitHub, click the pencil, replace everything with it and **Commit changes**.

## Song licensing

Most contemporary worship songs are copyrighted. Only add charts your church is licensed to use (e.g. under its CCLI licence), and keep the link within the church.
