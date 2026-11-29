# Worship Songs

A simple song-sheet web app for the cell group worship team.

- **Everyone** sees clean lyrics by default.
- **Musicians** flip the **Chords** switch to see chords above the lyrics, and can transpose to **C, D, E or G**.
- It's all static files, with no server or database, so it's free to host on GitHub Pages.

## Put it on GitHub Pages

1. Create a new repository on GitHub (e.g. `worship-songs`). It can be public or private, but Pages on private repos needs a paid plan.
2. Upload these files to the root of the repo: `index.html`, `style.css`, `app.js`, `README.md` and the `songs` folder.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/worship-songs/`.
5. On a phone, open the link and use **Add to Home Screen** so it opens like an app.

## Adding or editing songs

Every song is its own text file in the **`songs`** folder, named:

```
Title_Artist_Key.txt
```

For example `Way Maker_Leeland_E.txt`. Use underscores `_` only to separate the three parts.

- **Key** is the key the chords are written in (C, D, E, G, Bb, F#m...). The app changes key from it. Leave it off (`Title_Artist.txt`) until the chart is added.
- **An empty file** shows in the app as "No chart yet".
- **Don't use these in a title:** `_` `/` `\` `:` `*` `?` `"` `<` `>` `|`
- The app sorts songs alphabetically by itself, so file order doesn't matter.

### In the app (easiest)

Tap **+** at the top of the song list to add a song, or open a song and tap **Add chart** / **Edit this song**. Fill in the title, artist and key, paste the chart (or pick a `Title_Artist_Key.txt` file), switch to the **Preview** tab to see exactly how it will look (try the chords switch and other keys), then press **Save**. The app saves it to GitHub for you, replacing the "No chart yet" placeholder if there is one.

Nobody needs a token to save. The site owner sets this up once: open `https://nicktantk.github.io/worship/#/setup`, paste a fine-grained GitHub token (Only select repositories → `worship`, Contents: Read and write) and press **Save**. The browser scrambles the token and saves it to the repo as `token.enc.json`; the app uses it when anyone saves a song. To change or cut off access, delete the token on GitHub (saving stops) and run setup again with a new one.

Note: the scrambling keeps GitHub from blocking the token, but someone determined could still recover it and edit the repo. Every change is in the GitHub history, so anything can be undone. Never commit a plain token: GitHub blocks it and revokes it.

### Typing a chart

The file contains just the chart, with chords on the line above the words:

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

- Line each chord up above the syllable it lands on. Use spaces, not tabs.
- Section names like `[Verse 1]`, `[Chorus]`, `Bridge:` become labels.
- `[Interlude] C G D` shows the label with the chords under it.
- Inline chords (`[G]First line of [C]words`) also work.

### On GitHub

- **Add a song:** open the `songs` folder → **Add file → Create new file** → type the file name and paste the chart → **Commit changes**.
- **Add a chart to an existing song:** open its file → pencil icon → paste the chart. To add the key, rename the file (edit the name box at the top) → **Commit changes**.
- New songs appear in the app right away; a brand-new chart can take a minute to show.

The app gets the list of files from GitHub. GitHub allows about 60 list requests per hour per internet connection, and the app keeps the last list it saw, so normal use stays well under that.

## Song licensing

Most contemporary worship songs are copyrighted. Only add charts your church is licensed to use (e.g. under its CCLI licence; SongSelect can export ChordPro), and keep the link within the church.
