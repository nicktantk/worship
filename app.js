(function () {
  "use strict";

  // ---------- Music theory ----------

  // Keys the team plays in.
  var KEYS = ["C", "D", "E", "G"];

  var NOTE_VALUE = {
    "C": 0, "B#": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3,
    "E": 4, "Fb": 4, "F": 5, "E#": 5, "F#": 6, "Gb": 6, "G": 7,
    "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11
  };

  // How to spell each of the 12 semitones above the tonic in each key.
  // Spelling by scale degree keeps borrowed chords natural
  // (e.g. the flat-seven chord in C is Bb, not A#).
  var SPELLING = {
    C: ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"],
    D: ["D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B", "C", "C#"],
    E: ["E", "F", "F#", "G", "G#", "A", "A#", "B", "C", "C#", "D", "D#"],
    G: ["G", "Ab", "A", "Bb", "B", "C", "C#", "D", "Eb", "E", "F", "F#"]
  };

  // Transpose one chord symbol, e.g. "F#m7/C#". Root and bass note move;
  // the chord quality (m, 7, sus4, add9 ...) is left untouched.
  function transposeChord(chord, fromKey, toKey) {
    var from = NOTE_VALUE[fromKey];
    if (from === undefined || !SPELLING[toKey] || fromKey === toKey) return chord;
    return chord.replace(/(^|\/)([A-G][#b]?)/g, function (m, prefix, note) {
      var value = NOTE_VALUE[note];
      if (value === undefined) return m;
      var interval = (value - from + 12) % 12;
      return prefix + SPELLING[toKey][interval];
    });
  }

  // ---------- Plain chart -> ChordPro ----------
  //
  // Lets charts be typed the usual way, chords on the line above the lyrics:
  //
  //   [Verse 1]
  //   G          C         D
  //   Words of the song go here
  //
  // Inline [G]bracket chords and {directives} still work as well.

  var CHORD_TOKEN = /^\(?[A-G][#b]?(?:maj|min|m|M|dim|aug|sus|add|°|\+)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:sus)?(?:\/[A-G][#b]?)?\)?$/;
  var FILLER_TOKEN = /^(?:\||\/|-|–|x\d+|\(x\d+\)|\.+|N\.?C\.?)$/i;
  var SECTION_HEADER = /^\s*[\[(]?\s*((?:pre[- ]?)?chorus|verse|bridge|intro|outro|tag|interlude|instrumental|ending|refrain|turnaround|vamp)\b([^\])]*)[\])]?\s*:?\s*$/i;

  function isChordLine(line) {
    var tokens = line.trim().split(/\s+/);
    if (!tokens[0]) return false;
    var chords = 0;
    for (var i = 0; i < tokens.length; i++) {
      if (CHORD_TOKEN.test(tokens[i])) chords++;
      else if (!FILLER_TOKEN.test(tokens[i])) return false;
    }
    return chords > 0;
  }

  function chordPlacements(chordLine) {
    var placements = [];
    var re = /\S+/g, m;
    while ((m = re.exec(chordLine)) !== null) {
      if (CHORD_TOKEN.test(m[0])) {
        placements.push({ col: m.index, chord: m[0].replace(/^\(|\)$/g, "") });
      }
    }
    return placements;
  }

  // Put each chord from the chord line into the lyric line at the same column.
  // When `fit` is true (chart copied from a website whose chord lines are
  // spaced wider than the lyrics), each line's chords are squeezed to fit the
  // lyric and snapped to the start of the nearest word.
  function mergeChordLine(chordLine, lyricLine, fit) {
    var placements = chordPlacements(chordLine);
    if (!placements.length) return lyricLine;
    var text = lyricLine.replace(/\s+$/, "");
    var lastCol = placements[placements.length - 1].col;

    if (fit && text.length > 1 && lastCol > 0) {
      var scale = Math.min(1, (text.length - 1) / lastCol);
      var wordStarts = [];
      var w = /\S+/g, wm;
      while ((wm = w.exec(text)) !== null) wordStarts.push(wm.index);
      if (placements.length <= wordStarts.length) {
        var prev = -1;
        placements.forEach(function (p, idx) {
          var target = Math.round(p.col * scale);
          var remaining = placements.length - idx - 1;
          var best = null;
          wordStarts.forEach(function (ws, wi) {
            if (ws <= prev || wordStarts.length - wi - 1 < remaining) return;
            if (best === null || Math.abs(ws - target) < Math.abs(best - target)) best = ws;
          });
          p.col = best !== null ? best : prev + 1;
          prev = p.col;
        });
      }
    }

    lastCol = placements[placements.length - 1].col;
    while (text.length < lastCol) text += " ";
    for (var i = placements.length - 1; i >= 0; i--) {
      var p = placements[i];
      text = text.slice(0, p.col) + "[" + p.chord + "]" + text.slice(p.col);
    }
    return text;
  }

  // Detect charts whose chord lines are systematically wider than the lyrics
  // (true = fit each line; false = leave chords exactly as typed).
  function needsFitting(lines) {
    var pairs = 0, ratios = [];
    for (var i = 0; i < lines.length - 1; i++) {
      var next = lines[i + 1];
      if (isChordLine(lines[i]) && next.trim() && !isChordLine(next) &&
          !SECTION_HEADER.test(next) && !/^\s*\{/.test(next)) {
        var pl = chordPlacements(lines[i]);
        var len = next.replace(/\s+$/, "").length;
        // Only lines with at most one chord per word say anything about spacing.
        if (pl.length && pl.length <= next.trim().split(/\s+/).length) {
          pairs++;
          var last = pl[pl.length - 1].col;
          if (last > len * 1.1 + 1) ratios.push((len - 1) / last);
        }
      }
    }
    return pairs >= 3 && ratios.length / pairs >= 0.3;
  }

  function chordsOnlyLine(chordLine) {
    return chordLine.trim().split(/\s+/)
      .filter(function (t) { return CHORD_TOKEN.test(t); })
      .map(function (t) { return "[" + t.replace(/^\(|\)$/g, "") + "] "; })
      .join("");
  }

  function normalizeChart(src) {
    var lines = src.replace(/\t/g, "    ").split(/\r?\n/);
    var out = [];
    var open = null; // "verse" | "chorus" | "bridge"
    var fit = needsFitting(lines.map(function (l) { return l.replace(/\s+$/, ""); }));

    function close() {
      if (open) out.push("{end_of_" + open + "}");
      open = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, "");
      var header = line.match(SECTION_HEADER);

      // "[Interlude] C G / / D" or "Instrumental: Em C G D"
      var inline = !header && line.match(/^\s*(?:\[([^\]]+)\]|([A-Za-z][A-Za-z -]*\d*)\s*:)\s*(.+)$/);
      if (inline) {
        var lbl = (inline[1] || inline[2]).trim();
        var rest = inline[3];
        if (SECTION_HEADER.test(lbl) && isChordLine(rest)) {
          lines.splice(i + 1, 0, rest);
          line = lbl;
          header = line.match(SECTION_HEADER);
        }
      }

      if (/^\s*\{/.test(line)) {
        if (/\{\s*(start_of|so[cvb]\b)/i.test(line)) close();
        if (/\{\s*(end_of|eo[cvb]\b)/i.test(line)) { open = null; }
        out.push(line);
      } else if (header) {
        close();
        var word = header[1].toLowerCase();
        var label = (header[1] + header[2]).replace(/:\s*$/, "").trim().replace(/\s+/g, " ");
        label = label.charAt(0).toUpperCase() + label.slice(1);
        open = /^chorus$|^refrain$/.test(word) ? "chorus" : word === "bridge" ? "bridge" : "verse";
        out.push("{start_of_" + open + ": " + label + "}");
      } else if (isChordLine(line)) {
        var next = lines[i + 1] !== undefined ? lines[i + 1].replace(/\s+$/, "") : "";
        var nextIsLyric = next.trim() !== "" && !isChordLine(next) &&
          !SECTION_HEADER.test(next) && !/^\s*\{/.test(next);
        if (nextIsLyric) {
          out.push(mergeChordLine(line, next, fit));
          i++;
        } else {
          out.push(chordsOnlyLine(line));
        }
      } else {
        out.push(line);
      }
    }
    close();
    return out.join("\n");
  }

  // ---------- ChordPro parsing ----------

  // Returns { title, artist, key, sections: [{ type, label, lines }] }
  // where each line is { kind: "lyric", segments: [{chord, text}] }
  // or { kind: "note", text }.
  function parseChordPro(src) {
    var song = { title: "", artist: "", key: "", sections: [] };
    var current = null;

    function openSection(type, label) {
      current = { type: type, label: label || "", lines: [] };
      song.sections.push(current);
    }
    function ensureSection() {
      if (!current) openSection("plain", "");
    }

    src.split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\s+$/, "");
      var directive = line.match(/^\s*\{\s*([^:}]+?)\s*(?::\s*(.*?))?\s*\}\s*$/);

      if (directive) {
        var name = directive[1].toLowerCase();
        var value = directive[2] || "";
        switch (name) {
          case "title": case "t": song.title = value; break;
          case "artist": case "subtitle": case "st": song.artist = value; break;
          case "key": song.key = value; break;
          case "start_of_verse": case "sov": openSection("verse", value || "Verse"); break;
          case "start_of_chorus": case "soc": openSection("chorus", value || "Chorus"); break;
          case "start_of_bridge": case "sob": openSection("bridge", value || "Bridge"); break;
          case "end_of_verse": case "eov":
          case "end_of_chorus": case "eoc":
          case "end_of_bridge": case "eob":
            current = null; break;
          case "comment": case "c":
            ensureSection();
            current.lines.push({ kind: "note", text: value });
            break;
          default: break; // ignore unknown directives
        }
        return;
      }

      if (line.trim() === "") {
        // A blank line outside a section ends the loose block.
        if (current && current.type === "plain") current = null;
        return;
      }

      ensureSection();
      current.lines.push({ kind: "lyric", segments: parseLine(line) });
    });

    song.sections = song.sections.filter(function (s) { return s.lines.length; });
    return song;
  }

  // "[D]Son of [Em]God" -> [{chord:"D",text:"Son of "},{chord:"Em",text:"God"}]
  function parseLine(line) {
    var segments = [];
    var re = /\[([^\]]*)\]/g;
    var last = 0, chord = "", m;
    while ((m = re.exec(line)) !== null) {
      var text = line.slice(last, m.index);
      if (text || chord) segments.push({ chord: chord, text: text });
      chord = m[1].trim();
      last = re.lastIndex;
    }
    segments.push({ chord: chord, text: line.slice(last) });
    return segments;
  }

  // ---------- Preferences ----------

  function loadPref(name, fallback) {
    try {
      var v = localStorage.getItem("worship:" + name);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function savePref(name, value) {
    try { localStorage.setItem("worship:" + name, JSON.stringify(value)); } catch (e) {}
  }

  // ---------- Rendering ----------

  var state = {
    showChords: loadPref("showChords", false),
    keyBySong: {} // chosen key for this visit, per song
  };

  // ---------- Loading songs from the songs/ folder ----------
  //
  // Each song is one text file in songs/, named  Title_Artist_Key.txt
  // (or Title_Artist.txt before a chart is added). The file holds the chart.
  // GitHub Pages can't list a folder, so the file list comes from the
  // GitHub API; the charts themselves are loaded from this site.

  var REPO = "nicktantk/worship";
  var BRANCH = "main";
  var FOLDER = "songs";
  var LIST_CACHE_SECONDS = 60;

  function slugify(text) {
    return text.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function songFromFile(file) {
    var base = file.name.replace(/\.txt$/i, "");
    var parts = base.split("_").map(function (p) { return p.trim(); });
    var key = parts[2] || "";
    if (!/^[A-G][#b]?m?$/.test(key)) key = "";
    return {
      file: file.name,
      sha: file.sha,
      title: parts[0] || "Untitled",
      artist: parts[1] || "",
      key: key,
      hasChart: file.size > 0,
      loaded: false,
      sections: [],
      searchText: (parts[0] + " " + (parts[1] || "")).toLowerCase()
    };
  }

  function fetchFileList() {
    var cached = loadPref("fileList", null);
    var fresh = cached && (Date.now() - cached.time) / 1000 < LIST_CACHE_SECONDS;
    if (fresh) return Promise.resolve(cached.files);

    var url = "https://api.github.com/repos/" + REPO + "/contents/" + FOLDER +
      "?ref=" + BRANCH + "&t=" + Date.now();
    var headers = { Accept: "application/vnd.github+json" };
    if (getToken()) headers.Authorization = "Bearer " + getToken();
    return fetch(url, { headers: headers })
      .then(function (res) {
        if (!res.ok) throw new Error("GitHub said " + res.status);
        return res.json();
      })
      .then(function (items) {
        var files = items
          .filter(function (f) { return f.type === "file" && /\.txt$/i.test(f.name); })
          .map(function (f) { return { name: f.name, sha: f.sha, size: f.size }; });
        savePref("fileList", { time: Date.now(), files: files });
        return files;
      })
      .catch(function (err) {
        // Offline or GitHub's hourly limit reached: use the last list we saw.
        if (cached) return cached.files;
        throw err;
      });
  }

  function loadChart(song) {
    if (song.loaded || !song.hasChart) return Promise.resolve(song);
    if (song.loading) return song.loading;
    var path = FOLDER + "/" + encodeURIComponent(song.file);
    song.loading = fetch(path + "?v=" + song.sha)
      .then(function (res) {
        if (res.ok) return res.text();
        // Just added and the site hasn't updated yet: read it from GitHub directly.
        return fetch("https://raw.githubusercontent.com/" + REPO + "/" + BRANCH + "/" + path)
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
      })
      .then(function (text) {
        song.raw = text;
        var parsed = parseChordPro(normalizeChart(text));
        song.sections = parsed.sections;
        if (!song.key && NOTE_VALUE[parsed.key] !== undefined) song.key = parsed.key;
        song.hasChart = song.sections.length > 0;
        song.searchText += " " + song.sections.map(function (sec) {
          return sec.lines.map(function (l) {
            return l.segments ? l.segments.map(function (g) { return g.text; }).join("") : "";
          }).join(" ");
        }).join(" ").toLowerCase();
        song.loaded = true;
        return song;
      })
      .catch(function () {
        song.loading = null;
        song.failed = true;
        return song;
      });
    return song.loading;
  }

  // Load every chart in the background so lyrics search works.
  function loadAllCharts(onProgress) {
    var queue = songs.filter(function (s) { return s.hasChart && !s.loaded; });
    var running = 0;
    function next() {
      while (running < 6 && queue.length) {
        running++;
        loadChart(queue.shift()).then(function () {
          running--;
          onProgress();
          next();
        });
      }
    }
    next();
  }

  var songs = [];

  // ---------- Saving songs to GitHub ----------

  function getToken() { return loadPref("token", ""); }
  function setToken(t) { savePref("token", t); }

  function utf8ToBase64(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function githubWrite(method, fileName, body) {
    var url = "https://api.github.com/repos/" + REPO + "/contents/" + FOLDER + "/" +
      encodeURIComponent(fileName);
    return fetch(url, {
      method: method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + (getToken() || sharedToken),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error(data.message || ("GitHub said " + res.status));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function explainError(err) {
    if (err.notSetUp) return "Saving isn't set up yet. The site owner needs to open the setup page once.";
    if (err.status === 401) return "The app's GitHub token has expired or been removed. The site owner needs to run setup again.";
    if (err.status === 403 || err.status === 404) return "This token isn't allowed to save to " + REPO + ". It needs Contents: Read and write access to this repo.";
    if (err.status === 409 || err.status === 422) return "Someone changed this song at the same time. Reload the page and try again.";
    return "Couldn't save: " + err.message + ". Check your connection and try again.";
  }

  var FILE_NAME_BAD = /[_\/\\:*?"<>|]/;
  var KEY_OPTIONS = ["", "C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

  function makeFileName(title, artist, key) {
    return [title, artist].concat(key ? [key] : []).join("_") + ".txt";
  }

  function sameSong(a, title, artist) {
    return a.title.toLowerCase() === title.toLowerCase() &&
      a.artist.toLowerCase() === artist.toLowerCase();
  }

  function fileListFromSongs() {
    return songs.map(function (s) {
      return { name: s.file, sha: s.sha, size: s.hasChart ? 1 : 0 };
    });
  }


  var searchQuery = "";

  var app = document.getElementById("app");
  var titleEl = document.getElementById("page-title");
  var backEl = document.getElementById("back");
  var addEl = document.getElementById("add");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderList() {
    titleEl.textContent = "Worship Songs";
    backEl.hidden = true;
    addEl.hidden = false;
    document.title = "Worship Songs";
    app.innerHTML = "";

    if (!songs.length) {
      app.appendChild(el("p", "empty", "No songs yet."));
      return;
    }

    var search = el("input", "search");
    search.type = "search";
    search.placeholder = "Search " + songs.length + " songs by title, artist or lyrics";
    search.value = searchQuery;
    app.appendChild(search);

    var list = el("ul", "song-list");
    app.appendChild(list);
    var none = el("p", "empty", "No songs match.");
    app.appendChild(none);

    var sorted = songs.slice().sort(function (a, b) {
      return a.title.localeCompare(b.title);
    });

    function fill() {
      var q = searchQuery.trim().toLowerCase();
      list.innerHTML = "";
      var shown = 0;
      sorted.forEach(function (song) {
        if (q && song.searchText.indexOf(q) === -1) return;
        shown++;
        var li = el("li");
        var a = el("a", song.hasChart ? "" : "no-chart");
        a.href = "#/song/" + encodeURIComponent(song.id);
        var info = el("div");
        info.appendChild(el("div", "song-title", song.title));
        if (song.artist) info.appendChild(el("div", "song-artist", song.artist));
        a.appendChild(info);
        if (!song.hasChart) a.appendChild(el("span", "pending-badge", "No chart yet"));
        else if (song.key) a.appendChild(el("span", "key-badge", song.key));
        li.appendChild(a);
        list.appendChild(li);
      });
      none.hidden = shown > 0;
    }

    search.addEventListener("input", function () {
      searchQuery = search.value;
      fill();
    });
    fill();
    // Charts load in the background; update badges and lyrics search as they arrive.
    refreshList = fill;
  }

  function renderChart(container, sections, originalKey, targetKey, showChords) {
    sections.forEach(function (section) {
      var sec = el("div", "section " + section.type);
      if (section.label) sec.appendChild(el("h2", "section-label", section.label));

      section.lines.forEach(function (line) {
        if (line.kind === "note") {
          sec.appendChild(el("p", "note", line.text));
          return;
        }

        var hasChords = line.segments.some(function (s) { return s.chord; });

        if (showChords && hasChords) {
          var row = el("div", "line chorded");
          line.segments.forEach(function (seg) {
            var s = el("span", "seg");
            s.appendChild(el("span", "chord",
              seg.chord ? transposeChord(seg.chord, originalKey, targetKey) : "\u00a0"));
            s.appendChild(el("span", "lyric", seg.text || "\u00a0"));
            row.appendChild(s);
          });
          sec.appendChild(row);
        } else {
          var text = line.segments.map(function (s) { return s.text; }).join("")
            .replace(/\s{2,}/g, " ").trim();
          if (text) sec.appendChild(el("div", "line", text)); // skip chord-only lines
        }
      });

      container.appendChild(sec);
    });
  }

  // Chords switch + key buttons, used on song pages and in the editor preview.
  function buildToolbar(originalKey, targetKey, showChords, onToggle, onKey) {
    var toolbar = el("div", "toolbar");

    var toggle = el("label", "toggle");
    var checkbox = el("input");
    checkbox.type = "checkbox";
    checkbox.checked = showChords;
    checkbox.addEventListener("change", function () { onToggle(checkbox.checked); });
    toggle.appendChild(checkbox);
    toggle.appendChild(el("span", "switch"));
    toggle.appendChild(el("span", "", "Chords"));
    toolbar.appendChild(toggle);

    if (showChords && NOTE_VALUE[originalKey] !== undefined) {
      var keys = el("div", "keys");
      keys.appendChild(el("span", "keys-label", "Key"));
      KEYS.forEach(function (k) {
        var btn = el("button", k === targetKey ? "active" : "");
        btn.type = "button";
        btn.textContent = k;
        if (k === originalKey) {
          btn.appendChild(el("span", "orig", " orig"));
          btn.title = "Original key";
        }
        btn.addEventListener("click", function () { onKey(k); });
        keys.appendChild(btn);
      });
      toolbar.appendChild(keys);
    }
    return toolbar;
  }

  function renderSong(song) {
    titleEl.textContent = song.title;
    backEl.hidden = false;
    addEl.hidden = true;
    document.title = song.title + " · Worship Songs";
    app.innerHTML = "";

    if (song.hasChart && !song.loaded) {
      if (song.artist) app.appendChild(el("p", "song-meta", song.artist));
      app.appendChild(el("p", "empty", song.failed
        ? "Couldn't load this chart. Check your connection and try again."
        : "Loading\u2026"));
      if (!song.failed) {
        loadChart(song).then(function () {
          if (currentSongId === song.id) renderSong(song);
        });
      }
      window.scrollTo(0, 0);
      return;
    }

    var originalKey = song.key;
    var targetKey = state.keyBySong[song.id] || originalKey;

    if (song.artist) app.appendChild(el("p", "song-meta", song.artist));

    if (!song.hasChart) {
      var addChart = el("a", "button primary", "Add chart");
      addChart.href = "#/edit/" + encodeURIComponent(song.id);
      app.appendChild(addChart);
      app.appendChild(el("p", "empty",
        "The chart for this song hasn't been added yet. Paste it into this song's file " +
        "in the songs folder on GitHub (from your church's licensed copy, e.g. CCLI SongSelect)."));
      window.scrollTo(0, 0);
      return;
    }

    app.appendChild(buildToolbar(originalKey, targetKey, state.showChords,
      function (on) {
        state.showChords = on;
        savePref("showChords", on);
        renderSong(song);
      },
      function (k) {
        state.keyBySong[song.id] = k;
        renderSong(song);
      }));

    renderChart(app, song.sections, originalKey, targetKey, state.showChords);

    var edit = el("a", "button subtle", "Edit this song");
    edit.href = "#/edit/" + encodeURIComponent(song.id);
    app.appendChild(edit);

    window.scrollTo(0, 0);
  }

  // ---------- Add / edit song ----------

  function field(labelText, input, hint) {
    var wrap = el("label", "field");
    wrap.appendChild(el("span", "field-label", labelText));
    wrap.appendChild(input);
    if (hint) wrap.appendChild(el("span", "field-hint", hint));
    return wrap;
  }

  function renderEditor(song) {
    var editing = !!song;
    titleEl.textContent = editing ? (song.hasChart ? "Edit song" : "Add chart") : "Add song";
    document.title = titleEl.textContent + " · Worship Songs";
    backEl.hidden = false;
    backEl.href = editing ? "#/song/" + encodeURIComponent(song.id) : "#/";
    addEl.hidden = true;
    app.innerHTML = "";

    if (editing && song.hasChart && !song.loaded) {
      app.appendChild(el("p", "empty", "Loading…"));
      loadChart(song).then(function () {
        if (location.hash === "#/edit/" + encodeURIComponent(song.id)) renderEditor(song);
      });
      return;
    }

    var form = el("form", "editor");
    form.noValidate = true;
    var editPanel = el("div", "editor-panel");


    // Load from file
    var fileInput = el("input");
    fileInput.type = "file";
    fileInput.accept = ".txt,text/plain";
    fileInput.className = "file-input";
    editPanel.appendChild(field("Load a song file (optional)", fileInput,
      "A file named Title_Artist_Key.txt fills in everything below."));

    var title = el("input");
    title.value = editing ? song.title : "";
    title.placeholder = "e.g. Way Maker";
    editPanel.appendChild(field("Title", title));

    var artist = el("input");
    artist.value = editing ? song.artist : "";
    artist.placeholder = "e.g. Leeland";
    editPanel.appendChild(field("Artist", artist));

    var key = el("select");
    KEY_OPTIONS.forEach(function (k) {
      var o = el("option", "", k || "— choose —");
      o.value = k;
      key.appendChild(o);
    });
    key.value = editing && KEY_OPTIONS.indexOf(song.key) !== -1 ? song.key : "";
    editPanel.appendChild(field("Key the chords are written in", key));

    var chart = el("textarea", "chart-input");
    chart.rows = 14;
    chart.spellcheck = false;
    chart.wrap = "off";
    chart.placeholder = "[Verse 1]\nG              C\nFirst line of words here\n\n[Chorus]\nC         G\nChorus words here";
    chart.value = editing && song.raw ? song.raw.replace(/\s+$/, "") : "";
    editPanel.appendChild(field("Chart", chart, "Chords on the line above the words. Use spaces to line them up."));

    // Preview tab: the song exactly as it will look in the app, before saving.
    var previewPanel = el("div", "editor-panel");
    previewPanel.hidden = true;
    var pvChords = true;
    var pvKey = "";

    function updatePreview() {
      previewPanel.innerHTML = "";
      var parsed = parseChordPro(normalizeChart(chart.value));
      previewPanel.appendChild(el("h2", "preview-title", title.value.trim() || "Untitled"));
      if (artist.value.trim()) previewPanel.appendChild(el("p", "song-meta", artist.value.trim()));
      if (!parsed.sections.length) {
        previewPanel.appendChild(el("p", "empty", "Nothing to preview yet. Paste a chart on the Edit tab."));
        return;
      }
      if (KEYS.indexOf(pvKey) === -1 && pvKey !== key.value) pvKey = key.value;
      previewPanel.appendChild(buildToolbar(key.value, pvKey || key.value, pvChords,
        function (on) { pvChords = on; updatePreview(); },
        function (k) { pvKey = k; updatePreview(); }));
      renderChart(previewPanel, parsed.sections, key.value, pvKey || key.value, pvChords);
      if (!key.value) {
        previewPanel.appendChild(el("p", "note", "Choose a key on the Edit tab to try other keys."));
      }
    }

    var tabs = el("div", "tabs");
    var editTab = el("button", "tab active", "Edit");
    var previewTab = el("button", "tab", "Preview");
    editTab.type = previewTab.type = "button";
    function showTab(which) {
      var preview = which === "preview";
      if (preview) { pvKey = key.value; updatePreview(); }
      editPanel.hidden = preview;
      previewPanel.hidden = !preview;
      editTab.className = "tab" + (preview ? "" : " active");
      previewTab.className = "tab" + (preview ? " active" : "");
      window.scrollTo(0, 0);
    }
    editTab.addEventListener("click", function () { showTab("edit"); });
    previewTab.addEventListener("click", function () { showTab("preview"); });
    tabs.appendChild(editTab);
    tabs.appendChild(previewTab);

    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      var parts = f.name.replace(/\.txt$/i, "").split("_").map(function (x) { return x.trim(); });
      if (parts[0]) title.value = parts[0];
      if (parts[1]) artist.value = parts[1];
      if (parts[2] && KEY_OPTIONS.indexOf(parts[2]) !== -1) key.value = parts[2];
      f.text().then(function (text) { chart.value = text.replace(/\s+$/, ""); });
    });

    var status = el("p", "status");
    var save = el("button", "button primary", editing ? "Save changes" : "Save song");
    save.type = "submit";
    var confirmReplace = false;

    form.appendChild(tabs);
    form.appendChild(editPanel);
    form.appendChild(previewPanel);
    form.appendChild(status);
    form.appendChild(save);
    app.appendChild(form);

    function showStatus(text, kind) {
      status.textContent = text;
      status.className = "status " + (kind || "");
    }

    [title, artist, key, chart].forEach(function (input) {
      input.addEventListener(input === key ? "change" : "input", function () {
        if (status.className.indexOf("error") !== -1 || confirmReplace) showStatus("");
        confirmReplace = false;
        save.textContent = editing ? "Save changes" : "Save song";
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = title.value.trim().replace(/\s+/g, " ");
      var a = artist.value.trim().replace(/\s+/g, " ");
      var k = key.value;
      var text = chart.value.replace(/\t/g, "    ").replace(/\s+$/, "");
      if (!t) return showStatus("Add a title.", "error");
      if (!a) return showStatus("Add an artist.", "error");
      if (FILE_NAME_BAD.test(t + a)) {
        return showStatus("Titles and artists can't contain _ / \\ : * ? \" < > |", "error");
      }
      if (text && !k) return showStatus("Choose the key the chords are written in.", "error");

      var name = makeFileName(t, a, k);
      var existing = songs.filter(function (x) { return x.file === name; })[0];
      // Other files for the same song (e.g. the placeholder without a key, or the old name when renaming).
      var replaced = songs.filter(function (x) {
        return x.file !== name && (x === song || sameSong(x, t, a));
      });

      if (existing && existing !== song && !confirmReplace) {
        confirmReplace = true;
        save.textContent = "Replace existing song";
        return showStatus("“" + t + "” by " + a + " already has a chart. Press again to replace it.", "warn");
      }

      save.disabled = true;
      showStatus("Saving…");
      var verb = existing || replaced.length ? "Update" : "Add";
      var body = {
        message: verb + " " + t + " (" + a + ")",
        content: utf8ToBase64(text ? text + "\n" : ""),
        branch: BRANCH
      };
      if (existing) body.sha = existing.sha;

      getWriteToken()
        .then(function () { return githubWrite("PUT", name, body); })
        .then(function (res) {
          // Remove the old files for this song one at a time.
          return replaced.reduce(function (chain, old) {
            return chain.then(function () {
              return githubWrite("DELETE", old.file, {
                message: "Remove old file for " + t + " (" + a + ")",
                sha: old.sha,
                branch: BRANCH
              }).catch(function (err) { if (err.status !== 404) throw err; });
            });
          }, Promise.resolve()).then(function () { return res; });
        })
        .then(function (res) {
          songs = songs.filter(function (x) { return x !== existing && replaced.indexOf(x) === -1; });
          var fresh = songFromFile({ name: name, sha: res.content && res.content.sha, size: text.length });
          var parsed = parseChordPro(normalizeChart(text));
          fresh.raw = text;
          fresh.sections = parsed.sections;
          fresh.hasChart = parsed.sections.length > 0;
          fresh.loaded = true;
          fresh.searchText += " " + text.toLowerCase();
          var id = slugify(t) || "song";
          var taken = songs.some(function (x) { return x.id === id; });
          fresh.id = taken ? id + "-" + Date.now() : id;
          songs.push(fresh);
          savePref("fileList", { time: Date.now(), files: fileListFromSongs() });
          location.hash = "#/song/" + encodeURIComponent(fresh.id);
        })
        .catch(function (err) {
          save.disabled = false;
          showStatus(explainError(err), "error");
          if (err.status === 401) { setToken(""); sharedToken = null; }
        });
    });
  }


  // ---------- Shared token (no setup for users) ----------
  //
  // The site owner runs #/setup once. Their browser scrambles the GitHub token
  // and saves the result as token.enc.json in the repo. Everyone's app
  // unscrambles it when saving a song. This keeps the token out of plain sight
  // (GitHub would block and revoke a plain token in a public repo); it is not
  // strong protection: anyone determined can recover it.

  var SCRAMBLE_PHRASE = "worship-songs-app";
  var TOKEN_FILE = "token.enc.json";
  var sharedToken = null;

  function bytesToB64(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64ToBytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function scrambleKey(salt) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(SCRAMBLE_PHRASE), "PBKDF2", false, ["deriveKey"])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      });
  }
  function scrambleToken(token) {
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return scrambleKey(salt).then(function (k) {
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(token));
    }).then(function (data) {
      return { v: 1, salt: bytesToB64(salt), iv: bytesToB64(iv), data: bytesToB64(new Uint8Array(data)) };
    });
  }
  function unscrambleToken(box) {
    return scrambleKey(b64ToBytes(box.salt)).then(function (k) {
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64ToBytes(box.iv) }, k, b64ToBytes(box.data));
    }).then(function (plain) { return new TextDecoder().decode(plain); });
  }

  // Resolves once there is a token to save with.
  function getWriteToken() {
    if (getToken() || sharedToken) return Promise.resolve();
    return fetch(TOKEN_FILE + "?v=" + Date.now())
      .then(function (res) {
        if (res.ok) return res.json();
        // Pages may not have updated yet right after setup: read from GitHub directly.
        return fetch("https://raw.githubusercontent.com/" + REPO + "/" + BRANCH + "/" + TOKEN_FILE + "?v=" + Date.now())
          .then(function (r) { if (!r.ok) throw new Error("missing"); return r.json(); });
      })
      .then(unscrambleToken)
      .then(function (t) { sharedToken = t; })
      .catch(function () {
        var err = new Error("not set up");
        err.notSetUp = true;
        throw err;
      });
  }

  function renderSetup() {
    titleEl.textContent = "Set up saving";
    document.title = "Set up saving · Worship Songs";
    backEl.hidden = false;
    addEl.hidden = true;
    app.innerHTML = "";

    var form = el("form", "editor");
    form.noValidate = true;
    form.appendChild(el("p", "note",
      "Paste the GitHub token for this repo (fine-grained, Contents: Read and write). " +
      "It's scrambled in this browser and saved to the repo, so anyone can add songs without a token."));
    var input = el("input");
    input.type = "password";
    input.autocomplete = "off";
    input.placeholder = "github_pat_...";
    form.appendChild(field("GitHub token", input));
    var status = el("p", "status");
    var btn = el("button", "button primary", "Save");
    btn.type = "submit";
    form.appendChild(status);
    form.appendChild(btn);
    app.appendChild(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var token = input.value.trim();
      if (!token) { status.textContent = "Paste the token first."; status.className = "status error"; return; }
      btn.disabled = true;
      status.textContent = "Saving…"; status.className = "status";
      var url = "https://api.github.com/repos/" + REPO + "/contents/" + TOKEN_FILE;
      var headers = { Accept: "application/vnd.github+json", Authorization: "Bearer " + token };
      // Look up the existing file (if any) so it can be replaced.
      fetch(url + "?ref=" + BRANCH + "&t=" + Date.now(), { headers: headers })
        .then(function (res) {
          if (res.status === 401) { var e1 = new Error("bad"); e1.status = 401; throw e1; }
          return res.ok ? res.json() : null;
        })
        .then(function (existing) {
          return scrambleToken(token).then(function (box) {
            var body = {
              message: "Set up saving from the app",
              content: utf8ToBase64(JSON.stringify(box) + "\n"),
              branch: BRANCH
            };
            if (existing && existing.sha) body.sha = existing.sha;
            return fetch(url, {
              method: "PUT",
              headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "Content-Type": "application/json" },
              body: JSON.stringify(body)
            });
          });
        })
        .then(function (res) {
          if (!res.ok) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              var e2 = new Error("GitHub said " + res.status);
              e2.status = res.status;
              e2.detail = data.message || "";
              throw e2;
            });
          }
          sharedToken = token;
          input.value = "";
          status.textContent = "✓ Done. Anyone can now add songs with the + button. You can close this page.";
          status.className = "status";
        })
        .catch(function (err) {
          btn.disabled = false;
          status.textContent = err.status === 401
            ? "GitHub didn't accept that token. Check it was copied fully."
            : explainError(err) + (err.detail ? " (GitHub: " + err.detail + ")" : "");
          status.className = "status error";
        });
    });
  }

  var currentSongId = null;
  var refreshList = null; // set while the list page is showing

  function route() {
    var match = location.hash.match(/^#\/song\/(.+)$/);
    refreshList = null;
    currentSongId = null;
    backEl.href = "#/";
    if (location.hash === "#/add") return renderEditor(null);
    if (location.hash === "#/setup") return renderSetup();
    var editMatch = location.hash.match(/^#\/edit\/(.+)$/);
    if (editMatch) {
      var editId = decodeURIComponent(editMatch[1]);
      var toEdit = songs.filter(function (s) { return s.id === editId; })[0];
      if (toEdit) return renderEditor(toEdit);
    }
    if (match) {
      var id = decodeURIComponent(match[1]);
      var song = songs.filter(function (s) { return s.id === id; })[0];
      if (song) {
        currentSongId = song.id;
        song.failed = false;
        return renderSong(song);
      }
    }
    renderList();
  }

  window.addEventListener("hashchange", route);

  // One-tap setup link: https://.../worship/#token=XXXX saves the token on
  // this device, then removes it from the address bar and browser history.
  var tokenSetup = location.hash.match(/^#token=([A-Za-z0-9_]+)$/);
  if (tokenSetup) {
    setToken(tokenSetup[1]);
    try { history.replaceState(null, "", location.pathname + location.search + "#/"); }
    catch (e) { location.hash = "#/"; }
    var toast = el("div", "toast", "\u2713 Set up to add songs. Tap + to add one.");
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 4000);
  }

  app.appendChild(el("p", "empty", "Loading songs\u2026"));
  fetchFileList()
    .then(function (files) {
      var seen = {};
      songs = files.map(songFromFile);
      songs.forEach(function (s) {
        var id = slugify(s.title) || "song";
        s.id = seen[id] ? id + "-" + (++seen[id]) : id;
        seen[id] = seen[id] || 1;
      });
      route();
      loadAllCharts(function () { if (refreshList) refreshList(); });
    })
    .catch(function () {
      app.innerHTML = "";
      app.appendChild(el("p", "empty",
        "Couldn't load the song list. Check your internet connection and reload the page."));
    });

  // Exposed for testing in the browser console.
  window.WorshipApp = {
    transposeChord: transposeChord,
    parseChordPro: parseChordPro,
    normalizeChart: normalizeChart
  };
})();
