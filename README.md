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

All songs live in `songs.js`. Songs without a chart yet are one-liners:

```js
{ title: "Way Maker", artist: "Leeland" },
```

They show in the list as "No chart yet". To fill one in, replace that line with a full entry like this:

```js
{
  // id is optional; it is made from the title automatically
  chordpro: `
{title: My New Song}
{artist: Songwriter Name}
{key: G}

{start_of_verse: Verse 1}
[G]First line of the [C]verse
[Em]Second line [D]here
{end_of_verse}

{start_of_chorus}
[C]Chorus line [G]goes here
{end_of_chorus}
`
},
```

Rules:

- Put each chord in `[square brackets]` immediately **before** the syllable it lands on.
- `{key: ...}` must be the key the chords are written in. Transposition is calculated from it.
- Sections: `{start_of_verse: Label}` / `{end_of_verse}`, `{start_of_chorus}` / `{end_of_chorus}`, `{start_of_bridge}` / `{end_of_bridge}`.
- `{comment: ...}` shows a small italic note.
- Slash chords (`D/F#`) and extensions (`Asus4`, `Em7`, `Cadd9`) transpose correctly.

After editing `songs.js` on GitHub, commit the change and the site updates within a minute or two.

## Song licensing

Most contemporary worship songs are copyrighted. Only add charts your church is licensed to use (e.g. under its CCLI licence; SongSelect can export ChordPro), and keep the link within the church.
