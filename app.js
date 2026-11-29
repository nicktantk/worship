(function () {
  "use strict";

  // ---------- Settings ----------

  var REPO = "nicktantk/worship";
  var BRANCH = "main";
  var FOLDER = "songs";
  var TOKEN_FILE = "token.enc.json";
  var TOKEN_PHRASE = "worship-songs-app"; // must match the phrase used to make token.enc.json
  var LIST_CACHE_SECONDS = 60;

  var KEYS = ["C", "D", "E", "G"]; // keys offered on the song page
  var KEY_OPTIONS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]; // keys a chart can be written in

  // ---------- Transposing ----------

  var NOTE_VALUE = {
    "C": 0, "B#": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3,
    "E": 4, "Fb": 4, "F": 5, "E#": 5, "F#": 6, "Gb": 6, "G": 7,
    "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11
  };

  // How to spell each semitone above the tonic, so borrowed chords read
  // naturally (the flat-seven chord in C is Bb, not A#).
  var SPELLING = {
    C: ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"],
    D: ["D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B", "C", "C#"],
    E: ["E", "F", "F#", "G", "G#", "A", "A#", "B", "C", "C#", "D", "D#"],
    G: ["G", "Ab", "A", "Bb", "B", "C", "C#", "D", "Eb", "E", "F", "F#"]
  };

  // Moves the root and bass note of a chord like "F#m7/C#"; the rest stays.
  function transposeChord(chord, fromKey, toKey) {
    var from = NOTE_VALUE[fromKey];
    if (from === undefined || !SPELLING[toKey] || fromKey === toKey) return chord;
    return chord.replace(/(^|\/)([A-G][#b]?)/g, function (m, prefix, note) {
      return prefix + SPELLING[toKey][(NOTE_VALUE[note] - from + 12) % 12];
    });
  }

  // ---------- Parsing a chart ----------
  //
  // Charts are plain text with chords on the line above the words:
  //
  //   [Verse 1]
  //   G          C
  //   Words of the song go here
  //
  // Chords can also be written inline: Words [G]of the [C]song.

  var CHORD_TOKEN = /^\(?[A-G][#b]?(?:maj|min|m|M|dim|aug|sus|add|°|\+)?\d*(?:(?:sus|add|maj|b|#)\d+)*(?:sus)?(?:\/[A-G][#b]?)?\)?$/;
  var FILLER_TOKEN = /^(?:\||\/|-|–|x\d+|\(x\d+\)|\.+|N\.?C\.?)$/i;
  var SECTION_HEADER = /^\s*[\[(]?\s*((?:pre[- ]?)?chorus|verse|bridge|intro|outro|tag|interlude|instrumental|ending|refrain|turnaround|vamp)\b([^\])]*)[\])]?\s*:?\s*$/i;
  var HEADER_WITH_CHORDS = /^\s*(?:\[([^\]]+)\]|([A-Za-z][A-Za-z -]*\d*)\s*:)\s*(.+)$/; // "[Interlude] C G D"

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

  function isLyricLine(line) {
    return line !== undefined && line.trim() !== "" && !isChordLine(line) && !SECTION_HEADER.test(line);
  }

  function chordPlacements(chordLine) {
    var out = [], re = /\S+/g, m;
    while ((m = re.exec(chordLine)) !== null) {
      if (CHORD_TOKEN.test(m[0])) out.push({ col: m.index, chord: m[0].replace(/^\(|\)$/g, "") });
    }
    return out;
  }

  // Charts copied from websites often have chord lines spaced wider than the
  // words. If many lines overshoot, each line's chords get fitted to its words.
  function needsFitting(lines) {
    var pairs = 0, overshoot = 0;
    for (var i = 0; i < lines.length - 1; i++) {
      if (!isChordLine(lines[i]) || !isLyricLine(lines[i + 1])) continue;
      var pl = chordPlacements(lines[i]);
      var words = lines[i + 1].trim().split(/\s+/).length;
      if (!pl.length || pl.length > words) continue;
      pairs++;
      if (pl[pl.length - 1].col > lines[i + 1].length * 1.1 + 1) overshoot++;
    }
    return pairs >= 3 && overshoot / pairs >= 0.3;
  }

  // Puts each chord into the lyric at its column: "[G]Words of the [C]song".
  function mergeChordLine(chordLine, lyric, fit) {
    var placements = chordPlacements(chordLine);
    var lastCol = placements[placements.length - 1].col;

    if (fit && lyric.length > 1) {
      var scale = Math.min(1, (lyric.length - 1) / lastCol);
      var starts = [], w = /\S+/g, m;
      while ((m = w.exec(lyric)) !== null) starts.push(m.index);
      if (placements.length <= starts.length) {
        var prev = -1;
        placements.forEach(function (p, idx) {
          var target = Math.round(p.col * scale), best = null;
          var remaining = placements.length - idx - 1;
          starts.forEach(function (s, si) {
            if (s <= prev || starts.length - si - 1 < remaining) return;
            if (best === null || Math.abs(s - target) < Math.abs(best - target)) best = s;
          });
          p.col = best !== null ? best : prev + 1;
          prev = p.col;
        });
      }
    }

    var text = lyric;
    while (text.length < placements[placements.length - 1].col) text += " ";
    for (var i = placements.length - 1; i >= 0; i--) {
      text = text.slice(0, placements[i].col) + "[" + placements[i].chord + "]" + text.slice(placements[i].col);
    }
    return text;
  }

  // "[D]Son of [Em]God" -> [{chord:"D",text:"Son of "},{chord:"Em",text:"God"}]
  function splitLine(line) {
    var segments = [], re = /\[([^\]]*)\]/g, last = 0, chord = "", m;
    while ((m = re.exec(line)) !== null) {
      var text = line.slice(last, m.index);
      if (text || chord) segments.push({ chord: chord, text: text });
      chord = m[1].trim();
      last = re.lastIndex;
    }
    segments.push({ chord: chord, text: line.slice(last) });
    return segments;
  }

  // Chart text -> [{ type, label, lines: [[{chord, text}, ...], ...] }]
  function parseChart(text) {
    var lines = [];
    text.replace(/\t/g, "    ").split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/\s+$/, "");
      var m = !SECTION_HEADER.test(line) && line.match(HEADER_WITH_CHORDS);
      var label = m && (m[1] || m[2]).trim();
      if (m && SECTION_HEADER.test(label) && isChordLine(m[3])) lines.push(label, m[3]);
      else lines.push(line);
    });

    var fit = needsFitting(lines);
    var sections = [], current = null;

    function addLine(lineText) {
      if (!current) sections.push(current = { type: "plain", label: "", lines: [] });
      current.lines.push(splitLine(lineText));
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var header = line.match(SECTION_HEADER);
      if (!line.trim()) {
        if (current && current.type === "plain") current = null;
      } else if (header) {
        var word = header[1].toLowerCase();
        var label = (header[1] + header[2]).replace(/:\s*$/, "").trim().replace(/\s+/g, " ");
        sections.push(current = {
          type: /^(chorus|refrain)$/.test(word) ? "chorus" : word === "bridge" ? "bridge" : "verse",
          label: label.charAt(0).toUpperCase() + label.slice(1),
          lines: []
        });
      } else if (isChordLine(line)) {
        if (isLyricLine(lines[i + 1])) {
          addLine(mergeChordLine(line, lines[i + 1], fit));
          i++;
        } else {
          addLine(chordPlacements(line).map(function (p) { return "[" + p.chord + "]"; }).join(" "));
        }
      } else {
        addLine(line);
      }
    }
    return sections.filter(function (s) { return s.lines.length; });
  }

  // ---------- Saved preferences ----------

  function loadPref(name, fallback) {
    try {
      var v = localStorage.getItem("worship:" + name);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function savePref(name, value) {
    try { localStorage.setItem("worship:" + name, JSON.stringify(value)); } catch (e) {}
  }

  // ---------- Loading songs ----------
  //
  // Each song is a file in songs/ named Title_Artist_Key.txt (Title_Artist.txt
  // while it has no chart). GitHub Pages can't list a folder, so the list
  // comes from the GitHub API; the charts are loaded from this site.

  var songs = [];

  function slugify(text) {
    return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function songFromFile(file) {
    var parts = file.name.replace(/\.txt$/i, "").split("_").map(function (p) { return p.trim(); });
    return {
      file: file.name,
      sha: file.sha,
      title: parts[0] || "Untitled",
      artist: parts[1] || "",
      key: NOTE_VALUE[parts[2]] !== undefined ? parts[2] : "",
      hasChart: file.size > 0,
      loaded: false,
      sections: [],
      searchText: (parts[0] + " " + (parts[1] || "")).toLowerCase()
    };
  }

  function setChart(song, text) {
    song.raw = text;
    song.sections = parseChart(text);
    song.hasChart = song.sections.length > 0;
    song.loaded = true;
    song.searchText = (song.title + " " + song.artist + " " + text.replace(/\[[^\]]*\]/g, "")).toLowerCase();
  }

  function fetchFileList() {
    var cached = loadPref("fileList", null);
    if (cached && (Date.now() - cached.time) / 1000 < LIST_CACHE_SECONDS) return Promise.resolve(cached.files);
    return fetch("https://api.github.com/repos/" + REPO + "/contents/" + FOLDER + "?ref=" + BRANCH + "&t=" + Date.now())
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
        if (cached) return cached.files; // offline or rate-limited: use the last list
        throw err;
      });
  }

  function saveListCache() {
    savePref("fileList", {
      time: Date.now(),
      files: songs.map(function (s) { return { name: s.file, sha: s.sha, size: s.hasChart ? 1 : 0 }; })
    });
  }

  function loadChart(song) {
    if (song.loaded || !song.hasChart) return Promise.resolve(song);
    if (song.loading) return song.loading;
    var path = FOLDER + "/" + encodeURIComponent(song.file);
    song.loading = fetch(path + "?v=" + song.sha)
      .then(function (res) {
        if (res.ok) return res.text();
        // Just added and the site hasn't updated yet: read it from GitHub.
        return fetch("https://raw.githubusercontent.com/" + REPO + "/" + BRANCH + "/" + path)
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
      })
      .then(function (text) { setChart(song, text); return song; })
      .catch(function () { song.loading = null; song.failed = true; return song; });
    return song.loading;
  }

  // Loads every chart in the background so lyrics search works.
  function loadAllCharts(onProgress) {
    var queue = songs.filter(function (s) { return s.hasChart && !s.loaded; });
    var running = 0;
    (function next() {
      while (running < 6 && queue.length) {
        running++;
        loadChart(queue.shift()).then(function () { running--; onProgress(); next(); });
      }
    })();
  }

  // ---------- Saving to GitHub ----------
  //
  // token.enc.json holds the GitHub token encrypted with TOKEN_PHRASE (see
  // README). It is decrypted here when someone saves. This only hides the
  // token from GitHub's scanner; anyone reading this file could recover it.

  var token = null;

  function b64ToBytes(b64) {
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function getToken() {
    if (token) return Promise.resolve(token);
    return fetch(TOKEN_FILE + "?v=" + Date.now())
      .then(function (res) { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(function (box) {
        return crypto.subtle.importKey("raw", new TextEncoder().encode(TOKEN_PHRASE), "PBKDF2", false, ["deriveKey"])
          .then(function (base) {
            return crypto.subtle.deriveKey(
              { name: "PBKDF2", salt: b64ToBytes(box.salt), iterations: 100000, hash: "SHA-256" },
              base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
          })
          .then(function (key) {
            return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64ToBytes(box.iv) }, key, b64ToBytes(box.data));
          });
      })
      .then(function (plain) { return (token = new TextDecoder().decode(plain)); })
      .catch(function () { var e = new Error("no token"); e.noToken = true; throw e; });
  }

  function utf8ToBase64(text) {
    var bytes = new TextEncoder().encode(text), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function githubWrite(method, fileName, body) {
    return getToken().then(function (t) {
      return fetch("https://api.github.com/repos/" + REPO + "/contents/" + FOLDER + "/" + encodeURIComponent(fileName), {
        method: method,
        headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + t, "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ branch: BRANCH }, body))
      });
    }).then(function (res) {
      if (res.ok) return res.json();
      var err = new Error("GitHub said " + res.status);
      err.status = res.status;
      throw err;
    });
  }

  function explainError(err) {
    if (err.noToken || err.status === 401) return "Saving isn't working right now (the GitHub token is missing or expired). Let Nick know.";
    if (err.status === 403 || err.status === 404) return "The GitHub token isn't allowed to save to " + REPO + ". Let Nick know.";
    if (err.status === 409 || err.status === 422) return "Someone changed this song at the same time. Copy your chart, reload the page and try again.";
    return "Couldn't save: " + err.message + ". Check your connection and try again.";
  }

  // ---------- Page building ----------

  var app = document.getElementById("app");
  var titleEl = document.getElementById("page-title");
  var backEl = document.getElementById("back");
  var addEl = document.getElementById("add");
  var focusEl = document.getElementById("focus");

  var showChords = loadPref("showChords", false);
  var keyBySong = {};     // key picked on the song page, for this visit
  var searchQuery = "";
  var currentSongId = null;
  var refreshList = null; // set while the list page is showing

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function field(labelText, input, hint) {
    var wrap = el("label", "field");
    wrap.appendChild(el("span", "field-label", labelText));
    wrap.appendChild(input);
    if (hint) wrap.appendChild(el("span", "field-hint", hint));
    return wrap;
  }

  function setPage(title, back, showAdd) {
    titleEl.textContent = title;
    document.title = title === "Worship Songs" ? title : title + " · Worship Songs";
    backEl.hidden = !back;
    backEl.href = back || "#/";
    addEl.hidden = focusEl.hidden = !showAdd;
    app.className = "";
    app.innerHTML = "";
  }

  // Chords switch + key buttons (song page and editor preview).
  function buildToolbar(originalKey, targetKey, chordsOn, onToggle, onKey) {
    var toolbar = el("div", "toolbar");
    var toggle = el("label", "toggle");
    var checkbox = el("input");
    checkbox.type = "checkbox";
    checkbox.checked = chordsOn;
    checkbox.addEventListener("change", function () { onToggle(checkbox.checked); });
    toggle.appendChild(checkbox);
    toggle.appendChild(el("span", "switch"));
    toggle.appendChild(el("span", "", "Chords"));
    toolbar.appendChild(toggle);

    if (chordsOn && NOTE_VALUE[originalKey] !== undefined) {
      var keys = el("div", "keys");
      keys.appendChild(el("span", "keys-label", "Key"));
      KEYS.forEach(function (k) {
        var btn = el("button", k === targetKey ? "active" : "", k);
        btn.type = "button";
        if (k === originalKey) btn.appendChild(el("span", "orig", " orig"));
        btn.addEventListener("click", function () { onKey(k); });
        keys.appendChild(btn);
      });
      toolbar.appendChild(keys);
    }
    return toolbar;
  }

  function renderChart(container, sections, originalKey, targetKey, chordsOn) {
    sections.forEach(function (section) {
      var sec = el("div", "section " + section.type);
      if (section.label) sec.appendChild(el("h2", "section-label", section.label));
      section.lines.forEach(function (segments) {
        var hasChords = segments.some(function (s) { return s.chord; });
        if (chordsOn && hasChords) {
          var row = el("div", "line chorded");
          segments.forEach(function (seg) {
            var s = el("span", "seg");
            s.appendChild(el("span", "chord", seg.chord ? transposeChord(seg.chord, originalKey, targetKey) : " "));
            s.appendChild(el("span", "lyric", seg.text || " "));
            row.appendChild(s);
          });
          sec.appendChild(row);
        } else {
          var text = segments.map(function (s) { return s.text; }).join("").replace(/\s{2,}/g, " ").trim();
          if (text) sec.appendChild(el("div", "line", text)); // chord-only lines vanish without chords
        }
      });
      container.appendChild(sec);
    });
  }

  // ---------- Song list ----------

  function renderList() {
    activeFocus = null;
    setPage("Worship Songs", null, true);

    var search = el("input", "search");
    search.type = "search";
    search.placeholder = "Search " + songs.length + " songs by title, artist or lyrics";
    search.value = searchQuery;
    app.className = "wide";
    var list = el("ul", "song-list song-grid");
    var none = el("p", "empty", "No songs match.");
    app.appendChild(search);
    app.appendChild(list);
    app.appendChild(none);

    var last = loadPref("lastFocus", null);
    if (last) {
      var banner = el("div", "focus-banner");
      var open = el("a", "", "\u2605 " + last.name);
      open.href = last.hash;
      var close = el("button", "", "\u00d7");
      close.type = "button";
      close.setAttribute("aria-label", "Hide");
      close.addEventListener("click", function () { savePref("lastFocus", null); banner.remove(); });
      banner.appendChild(open);
      banner.appendChild(close);
      app.insertBefore(banner, search);
    }

    var sorted = songs.slice().sort(function (a, b) { return a.title.localeCompare(b.title); });

    function fill() {
      var q = searchQuery.trim().toLowerCase();
      list.innerHTML = "";
      var shown = 0;
      sorted.forEach(function (song) {
        if (q && song.searchText.indexOf(q) === -1) return;
        shown++;
        var a = el("a", song.hasChart ? "" : "no-chart");
        a.href = "#/song/" + encodeURIComponent(song.id);
        var info = el("div");
        info.appendChild(el("div", "song-title", song.title));
        if (song.artist) info.appendChild(el("div", "song-artist", song.artist));
        a.appendChild(info);
        if (!song.hasChart) a.appendChild(el("span", "pending-badge", "No chart yet"));
        else if (song.key) a.appendChild(el("span", "key-badge", song.key));
        var li = el("li");
        li.appendChild(a);
        list.appendChild(li);
      });
      none.hidden = shown > 0;
    }

    search.addEventListener("input", function () { searchQuery = search.value; fill(); });
    fill();
    refreshList = fill; // charts arriving in the background update the list
  }

  // ---------- Song page ----------

  function renderSong(song) {
    var pos = activeFocus ? activeFocus.ids.indexOf(song.id) : -1;
    setPage(song.title, pos !== -1 ? activeFocus.hash : "#/", false);
    if (pos !== -1) app.appendChild(el("p", "focus-pos", activeFocus.name + " \u00b7 " + (pos + 1) + " of " + activeFocus.ids.length));
    if (song.artist) app.appendChild(el("p", "song-meta", song.artist));

    if (song.hasChart && !song.loaded) {
      app.appendChild(el("p", "empty", song.failed
        ? "Couldn't load this chart. Check your connection and try again."
        : "Loading…"));
      if (!song.failed) loadChart(song).then(function () { if (currentSongId === song.id) renderSong(song); });
      return;
    }

    if (!song.hasChart) {
      var addChart = el("a", "button primary", "Add chart");
      addChart.href = "#/edit/" + encodeURIComponent(song.id);
      app.appendChild(addChart);
      app.appendChild(el("p", "empty", "The chart for this song hasn't been added yet."));
      if (pos !== -1) app.appendChild(focusNav(pos));
      return;
    }

    var targetKey = keyBySong[song.id] || song.key;
    app.appendChild(buildToolbar(song.key, targetKey, showChords,
      function (on) { showChords = on; savePref("showChords", on); renderSong(song); },
      function (k) { keyBySong[song.id] = k; renderSong(song); }));
    renderChart(app, song.sections, song.key, targetKey, showChords);

    if (pos !== -1) app.appendChild(focusNav(pos));

    var edit = el("a", "button subtle", "Edit this song");
    edit.href = "#/edit/" + encodeURIComponent(song.id);
    app.appendChild(edit);
  }

  // ---------- Add / edit ----------

  function renderEditor(song) {
    var editing = !!song;
    setPage(editing ? (song.hasChart ? "Edit song" : "Add chart") : "Add song",
      editing ? "#/song/" + encodeURIComponent(song.id) : "#/", false);

    if (editing && song.hasChart && !song.loaded) {
      app.appendChild(el("p", "empty", "Loading…"));
      loadChart(song).then(function () {
        if (location.hash === "#/edit/" + encodeURIComponent(song.id)) renderEditor(song);
      });
      return;
    }

    var form = el("form", "editor");
    form.noValidate = true;

    // Edit tab
    var editPanel = el("div", "editor-panel");
    var title = el("input");
    title.value = editing ? song.title : "";
    title.placeholder = "e.g. Way Maker";
    var artist = el("input");
    artist.value = editing ? song.artist : "";
    artist.placeholder = "e.g. Leeland";
    var key = el("select");
    [""].concat(KEY_OPTIONS).forEach(function (k) {
      var o = el("option", "", k || "— choose —");
      o.value = k;
      key.appendChild(o);
    });
    key.value = editing && KEY_OPTIONS.indexOf(song.key) !== -1 ? song.key : "";
    var chart = el("textarea", "chart-input");
    chart.rows = 14;
    chart.spellcheck = false;
    chart.wrap = "off";
    chart.placeholder = "[Verse 1]\nG              C\nFirst line of words here\n\n[Chorus]\nC         G\nChorus words here";
    chart.value = editing && song.raw ? song.raw.replace(/\s+$/, "") : "";
    editPanel.appendChild(field("Title", title));
    editPanel.appendChild(field("Artist", artist));
    editPanel.appendChild(field("Key the chords are written in", key));
    editPanel.appendChild(field("Chart", chart, "Chords on the line above the words. Use spaces to line them up."));

    // Preview tab: the song exactly as the song page will show it.
    var previewPanel = el("div", "editor-panel");
    previewPanel.hidden = true;
    var previewChords = true, previewKey = "";

    function drawPreview() {
      previewPanel.innerHTML = "";
      previewPanel.appendChild(el("h2", "preview-title", title.value.trim() || "Untitled"));
      if (artist.value.trim()) previewPanel.appendChild(el("p", "song-meta", artist.value.trim()));
      var sections = parseChart(chart.value);
      if (!sections.length) {
        previewPanel.appendChild(el("p", "empty", "Nothing to preview yet. Paste a chart on the Edit tab."));
        return;
      }
      previewPanel.appendChild(buildToolbar(key.value, previewKey, previewChords,
        function (on) { previewChords = on; drawPreview(); },
        function (k) { previewKey = k; drawPreview(); }));
      renderChart(previewPanel, sections, key.value, previewKey, previewChords);
      if (!key.value) previewPanel.appendChild(el("p", "note", "Choose a key on the Edit tab to try other keys."));
    }

    var tabs = el("div", "tabs");
    var editTab = el("button", "tab active", "Edit");
    var previewTab = el("button", "tab", "Preview");
    editTab.type = previewTab.type = "button";
    function showTab(preview) {
      if (preview) { previewKey = key.value; drawPreview(); }
      editPanel.hidden = preview;
      previewPanel.hidden = !preview;
      editTab.className = "tab" + (preview ? "" : " active");
      previewTab.className = "tab" + (preview ? " active" : "");
      window.scrollTo(0, 0);
    }
    editTab.addEventListener("click", function () { showTab(false); });
    previewTab.addEventListener("click", function () { showTab(true); });
    tabs.appendChild(editTab);
    tabs.appendChild(previewTab);

    var status = el("p", "status");
    var saveLabel = editing ? "Save changes" : "Save song";
    var save = el("button", "button primary", saveLabel);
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
        if (/error/.test(status.className) || confirmReplace) showStatus("");
        confirmReplace = false;
        save.textContent = saveLabel;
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
      if (/[_\/\\:*?"<>|]/.test(t + a)) return showStatus("Titles and artists can't contain _ / \\ : * ? \" < > |", "error");
      if (text && !k) return showStatus("Choose the key the chords are written in.", "error");

      var name = [t, a].concat(k ? [k] : []).join("_") + ".txt";
      var existing = songs.filter(function (x) { return x.file === name; })[0];
      // Other files for this song (the placeholder without a key, or the old name).
      var replaced = songs.filter(function (x) {
        return x.file !== name && (x === song ||
          (x.title.toLowerCase() === t.toLowerCase() && x.artist.toLowerCase() === a.toLowerCase()));
      });

      if (existing && existing !== song && !confirmReplace) {
        confirmReplace = true;
        save.textContent = "Replace existing song";
        return showStatus("“" + t + "” by " + a + " already has a chart. Press again to replace it.", "warn");
      }

      save.disabled = true;
      showStatus("Saving…");
      var body = {
        message: (existing || replaced.length ? "Update " : "Add ") + t + " (" + a + ")",
        content: utf8ToBase64(text ? text + "\n" : "")
      };
      if (existing) body.sha = existing.sha;

      githubWrite("PUT", name, body)
        .then(function (res) {
          // Then remove the old files for this song, one at a time.
          return replaced.reduce(function (chain, old) {
            return chain.then(function () {
              return githubWrite("DELETE", old.file, { message: "Remove old file for " + t + " (" + a + ")", sha: old.sha })
                .catch(function (err) { if (err.status !== 404) throw err; });
            });
          }, Promise.resolve()).then(function () { return res; });
        })
        .then(function (res) {
          songs = songs.filter(function (x) { return x !== existing && replaced.indexOf(x) === -1; });
          var fresh = songFromFile({ name: name, sha: res.content && res.content.sha, size: text.length });
          setChart(fresh, text);
          var id = slugify(t) || "song";
          fresh.id = songs.some(function (x) { return x.id === id; }) ? id + "-" + Date.now() : id;
          songs.push(fresh);
          saveListCache();
          location.hash = "#/song/" + encodeURIComponent(fresh.id);
        })
        .catch(function (err) {
          save.disabled = false;
          showStatus(explainError(err), "error");
          if (err.status === 401) token = null;
        });
    });
  }

  // ---------- Focus (a worship plan shared as a link) ----------
  //
  // A focus lives entirely in its link: #/focus?name=Sunday&songs=id1,id2

  var activeFocus = null; // the focus last opened, for previous/next on song pages
  var draft = { name: "", ids: [] };

  function focusHash(name, ids) {
    return "#/focus?name=" + encodeURIComponent(name) + "&songs=" + ids.map(encodeURIComponent).join(",");
  }

  function songItem(song, number) {
    var a = el("a", song.hasChart ? "" : "no-chart");
    a.href = "#/song/" + encodeURIComponent(song.id);
    var info = el("div");
    info.appendChild(el("div", "song-title", (number ? number + ". " : "") + song.title));
    if (song.artist) info.appendChild(el("div", "song-artist", song.artist));
    a.appendChild(info);
    if (!song.hasChart) a.appendChild(el("span", "pending-badge", "No chart yet"));
    else if (song.key) a.appendChild(el("span", "key-badge", song.key));
    var li = el("li");
    li.appendChild(a);
    return li;
  }

  function focusNav(pos) {
    var nav = el("div", "focus-nav");
    [[pos - 1, "← "], [pos + 1, ""]].forEach(function (pair, i) {
      var other = findSong(activeFocus.ids[pair[0]] || "");
      if (!other) { nav.appendChild(el("span")); return; }
      var a = el("a", "button", i ? other.title + " →" : "← " + other.title);
      a.href = "#/song/" + encodeURIComponent(other.id);
      nav.appendChild(a);
    });
    return nav;
  }

  function renderFocus(params) {
    var name = params.get("name") || "Worship focus";
    var ids = (params.get("songs") || "").split(",").filter(Boolean);
    activeFocus = { name: name, ids: ids, hash: location.hash };
    savePref("lastFocus", { name: name, hash: location.hash });
    setPage(name, "#/", false);

    var list = el("ul", "song-list");
    ids.forEach(function (id, i) {
      var song = findSong(id);
      if (song) list.appendChild(songItem(song, i + 1));
      else list.appendChild(el("li", "missing", (i + 1) + ". Song not found (it may have been renamed)"));
    });
    app.appendChild(list);

    var edit = el("button", "button subtle", "Edit this focus");
    edit.type = "button";
    edit.addEventListener("click", function () {
      draft = { name: params.get("name") || "", ids: ids.filter(findSong) };
      location.hash = "#/focus/new";
    });
    app.appendChild(edit);
  }

  function renderFocusBuilder() {
    setPage("Add focus", "#/", false);
    var form = el("div", "editor");

    var name = el("input");
    name.placeholder = "e.g. Sunday 30 Nov";
    name.value = draft.name;
    name.addEventListener("input", function () { draft.name = name.value; });
    form.appendChild(field("Name", name));

    form.appendChild(el("span", "field-label", "Songs in order"));
    var chosen = el("ol", "focus-chosen");
    form.appendChild(chosen);

    var result = el("div", "focus-result");
    var create = el("button", "button primary", "Create link");
    create.type = "button";
    form.appendChild(create);
    form.appendChild(result);

    form.appendChild(el("span", "field-label", "Add songs"));
    var search = el("input", "search");
    search.type = "search";
    search.placeholder = "Search songs";
    form.appendChild(search);
    var pick = el("ul", "song-list pick-list");
    form.appendChild(pick);
    app.appendChild(form);

    var sorted = songs.slice().sort(function (a, b) { return a.title.localeCompare(b.title); });

    function iconButton(label, text, fn) {
      var b = el("button", "icon-button", text);
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.addEventListener("click", fn);
      return b;
    }

    function move(i, by) {
      var j = i + by;
      if (j < 0 || j >= draft.ids.length) return;
      var t = draft.ids[i]; draft.ids[i] = draft.ids[j]; draft.ids[j] = t;
      draw();
    }

    function draw() {
      result.innerHTML = "";
      chosen.innerHTML = "";
      if (!draft.ids.length) chosen.appendChild(el("li", "note", "Tap songs below to add them."));
      draft.ids.forEach(function (id, i) {
        var song = findSong(id);
        var li = el("li");
        li.appendChild(el("span", "chosen-title", song.title + (song.key ? " (" + song.key + ")" : "")));
        li.appendChild(iconButton("Move up", "↑", function () { move(i, -1); }));
        li.appendChild(iconButton("Move down", "↓", function () { move(i, 1); }));
        li.appendChild(iconButton("Remove", "×", function () { draft.ids.splice(i, 1); draw(); }));
        chosen.appendChild(li);
      });

      var q = search.value.trim().toLowerCase();
      pick.innerHTML = "";
      sorted.forEach(function (song) {
        if (q && song.searchText.indexOf(q) === -1) return;
        var added = draft.ids.indexOf(song.id) !== -1;
        var b = el("button", "pick" + (added ? " added" : ""));
        b.type = "button";
        var info = el("div");
        info.appendChild(el("div", "song-title", song.title));
        if (song.artist) info.appendChild(el("div", "song-artist", song.artist));
        b.appendChild(info);
        b.appendChild(el("span", "pick-mark", added ? "✓" : "+"));
        b.addEventListener("click", function () {
          if (added) draft.ids.splice(draft.ids.indexOf(song.id), 1);
          else draft.ids.push(song.id);
          draw();
        });
        var li = el("li");
        li.appendChild(b);
        pick.appendChild(li);
      });
    }

    search.addEventListener("input", draw);

    create.addEventListener("click", function () {
      result.innerHTML = "";
      if (!draft.ids.length) { result.appendChild(el("p", "status error", "Add at least one song.")); return; }
      var hash = focusHash(draft.name.trim() || "Worship focus", draft.ids);
      var url = location.origin + location.pathname + hash;
      var box = el("input", "link-box");
      box.readOnly = true;
      box.value = url;
      box.addEventListener("focus", function () { box.select(); });
      var row = el("div", "link-actions");
      var copy = el("button", "button primary", "Copy link");
      copy.type = "button";
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "Copied ✓"; };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { box.select(); });
        else { box.select(); document.execCommand("copy"); done(); }
      });
      row.appendChild(copy);
      if (navigator.share) {
        var share = el("button", "button", "Share");
        share.type = "button";
        share.addEventListener("click", function () {
          navigator.share({ title: draft.name.trim() || "Worship focus", url: url }).catch(function () {});
        });
        row.appendChild(share);
      }
      var open = el("a", "button", "Open");
      open.href = hash;
      row.appendChild(open);
      result.appendChild(box);
      result.appendChild(row);
    });

    draw();
  }

  // ---------- Routing ----------

  function findSong(id) {
    return songs.filter(function (s) { return s.id === id; })[0];
  }

  function route() {
    refreshList = null;
    currentSongId = null;
    window.scrollTo(0, 0);
    var hash = location.hash;
    if (hash === "#/add") return renderEditor(null);
    if (hash === "#/focus/new") return renderFocusBuilder();
    if (hash.indexOf("#/focus?") === 0) return renderFocus(new URLSearchParams(hash.slice(8)));
    var m = hash.match(/^#\/(song|edit)\/(.+)$/);
    var song = m && findSong(decodeURIComponent(m[2]));
    if (song && m[1] === "edit") return renderEditor(song);
    if (song) {
      currentSongId = song.id;
      song.failed = false;
      return renderSong(song);
    }
    renderList();
  }

  window.addEventListener("hashchange", route);

  app.appendChild(el("p", "empty", "Loading songs…"));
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
      app.appendChild(el("p", "empty", "Couldn't load the song list. Check your internet connection and reload the page."));
    });
})();
