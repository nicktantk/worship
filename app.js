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
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } })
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

  var searchQuery = "";

  var app = document.getElementById("app");
  var titleEl = document.getElementById("page-title");
  var backEl = document.getElementById("back");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderList() {
    titleEl.textContent = "Worship Songs";
    backEl.hidden = true;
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

  function renderSong(song) {
    titleEl.textContent = song.title;
    backEl.hidden = false;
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
      app.appendChild(el("p", "empty",
        "The chart for this song hasn't been added yet. Paste it into this song's file " +
        "in the songs folder on GitHub (from your church's licensed copy, e.g. CCLI SongSelect)."));
      window.scrollTo(0, 0);
      return;
    }

    // Toolbar: chords toggle + key picker
    var toolbar = el("div", "toolbar");

    var toggle = el("label", "toggle");
    var checkbox = el("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.showChords;
    checkbox.addEventListener("change", function () {
      state.showChords = checkbox.checked;
      savePref("showChords", state.showChords);
      renderSong(song);
    });
    toggle.appendChild(checkbox);
    toggle.appendChild(el("span", "switch"));
    toggle.appendChild(el("span", "", "Chords"));
    toolbar.appendChild(toggle);

    if (state.showChords && NOTE_VALUE[originalKey] !== undefined) {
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
        btn.addEventListener("click", function () {
          state.keyBySong[song.id] = k;
          renderSong(song);
        });
        keys.appendChild(btn);
      });
      toolbar.appendChild(keys);
    }
    app.appendChild(toolbar);

    // Song body
    song.sections.forEach(function (section) {
      var sec = el("div", "section " + section.type);
      if (section.label) sec.appendChild(el("h2", "section-label", section.label));

      section.lines.forEach(function (line) {
        if (line.kind === "note") {
          sec.appendChild(el("p", "note", line.text));
          return;
        }

        var hasChords = line.segments.some(function (s) { return s.chord; });

        if (state.showChords && hasChords) {
          var row = el("div", "line chorded");
          line.segments.forEach(function (seg) {
            var s = el("span", "seg");
            s.appendChild(el("span", "chord",
              seg.chord ? transposeChord(seg.chord, originalKey, targetKey) : " "));
            s.appendChild(el("span", "lyric", seg.text || " "));
            row.appendChild(s);
          });
          sec.appendChild(row);
        } else {
          var text = line.segments.map(function (s) { return s.text; }).join("")
            .replace(/\s{2,}/g, " ").trim();
          if (text) sec.appendChild(el("div", "line", text)); // skip chord-only lines
        }
      });

      app.appendChild(sec);
    });

    window.scrollTo(0, 0);
  }

  var currentSongId = null;
  var refreshList = null; // set while the list page is showing

  function route() {
    var match = location.hash.match(/^#\/song\/(.+)$/);
    refreshList = null;
    currentSongId = null;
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
