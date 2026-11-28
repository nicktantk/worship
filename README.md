# Worship Songs

A simple song-sheet web app for the cell group worship team.

- **Everyone** sees clean lyrics by default.
- **Musicians** flip the **Chords** switch to see chords above the lyrics, and can transpose to **C, D, E or G**.
- It's all static files, with no server or database, so it's free to host on GitHub Pages.

## Put it on GitHub Pages

1. Create a new repository on GitHub (e.g. `worship-songs`). It can be public or private, but Pages on private repos needs a paid plan.
2. Upload these files to the root of the repo: `index.html`, `style.css`, `app.js`, `songs.js`, `README.md`.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/worship-songs/`.
5. On a phone, open the link and use **Add to Home Screen** so it opens like an app.

To try it on your computer first, just double-click `index.html`.

## Adding or editing songs

All songs live in `songs.js`. A song without a chart is one line:

```js
{ title: "Way Maker", artist: "Leeland" },
```

To add its chart, add a `key` and a `chart`, typing the chart the normal way, with chords on the line above the words:

```js
{ title: "Song Name", artist: "Artist", key: "G", chart: `
[Verse 1]
G              C
First line of words here
Em             D
Second line of words here

[Chorus]
C         G
Chorus words here
` },
```

- Line each chord up above the syllable it lands on. Use spaces, not tabs.
- Section names like `[Verse 1]`, `[Chorus]`, `Bridge:` become labels.
- `key` is the key the chords are typed in. The app transposes from it to C, D, E or G.
- Don't use the backtick character (`` ` ``) inside a chart.
- Inline chords (`[G]First line of [C]words`) also work if you prefer that style.

On GitHub, open `songs.js`, click the pencil icon to edit, make your changes, then **Commit changes**. The site updates within a minute or two.

## Song licensing

Most contemporary worship songs are copyrighted. Only add charts your church is licensed to use (e.g. under its CCLI licence; SongSelect can export ChordPro), and keep the link within the church.
