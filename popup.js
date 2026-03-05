var extractBtn = document.getElementById('extractBtn');
var stopBtn = document.getElementById('stopBtn');
var logEl = document.getElementById('log');
var progressEl = document.getElementById('progress');
var progressText = document.getElementById('progressText');
var barFill = document.getElementById('barFill');
var clickDelayInput = document.getElementById('clickDelay');
var expandDelayInput = document.getElementById('expandDelay');

function addLog(msg, cls) {
  var line = document.createElement('div');
  line.textContent = msg;
  if (cls) line.className = cls;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

extractBtn.addEventListener('click', function() {
  var clickDelay = parseInt(clickDelayInput.value) || 1200;
  var expandDelay = parseInt(expandDelayInput.value) || 800;

  extractBtn.disabled = true;
  stopBtn.style.display = 'block';
  logEl.classList.add('visible');
  progressEl.classList.add('visible');
  logEl.innerHTML = '';
  addLog('Starting extraction...', 'log-info');

  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      world: 'MAIN',
      func: runExtraction,
      args: [clickDelay, expandDelay]
    }, function(results) {
      if (chrome.runtime.lastError) {
        addLog('Error: ' + chrome.runtime.lastError.message, 'log-warn');
        extractBtn.disabled = false;
        stopBtn.style.display = 'none';
        return;
      }
    });

    // Poll for progress messages from the content script
    var pollInterval = setInterval(function() {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        world: 'MAIN',
        func: function() { return window.__extractorMessages || []; }
      }, function(results) {
        if (chrome.runtime.lastError || !results || !results[0]) return;
        var msgs = results[0].result || [];
        if (msgs.length === 0) return;

        // Clear messages on the page
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          world: 'MAIN',
          func: function() { window.__extractorMessages = []; }
        });

        msgs.forEach(function(m) {
          addLog(m.text, m.cls);
          if (m.progress) {
            progressText.textContent = m.progress;
          }
          if (m.percent !== undefined) {
            barFill.style.width = m.percent + '%';
          }
          if (m.done) {
            clearInterval(pollInterval);
            extractBtn.disabled = false;
            stopBtn.style.display = 'none';
            progressText.textContent = 'Complete!';
            barFill.style.width = '100%';
          }
        });
      });
    }, 500);

    stopBtn.addEventListener('click', function() {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        world: 'MAIN',
        func: function() { window.__extractorStop = true; }
      });
      clearInterval(pollInterval);
      addLog('Stopped by user.', 'log-warn');
      extractBtn.disabled = false;
      stopBtn.style.display = 'none';
    });
  });
});

function runExtraction(CLICK_DELAY, EXPAND_DELAY) {
  window.__extractorMessages = [];
  window.__extractorStop = false;

  function msg(text, cls, extra) {
    var m = { text: text, cls: cls || '' };
    if (extra) Object.assign(m, extra);
    window.__extractorMessages.push(m);
  }

  function delay(ms) {
    return new Promise(function(r) { setTimeout(r, ms); });
  }

  function getCode() {
    try {
      var models = window.monaco.editor.getModels();
      if (models.length > 0) return models[0].getValue();
    } catch(e) {}
    try {
      var eds = window.monaco.editor.getEditors();
      for (var i = 0; i < eds.length; i++) {
        var v = eds[i].getValue();
        if (v) return v;
      }
    } catch(e) {}
    return null;
  }

  function getAllButtons() {
    var spans = document.querySelectorAll('span.truncate.flex-1.text-left');
    var btns = [];
    spans.forEach(function(s) {
      var btn = s.closest('button');
      if (btn) btns.push({ btn: btn, name: s.textContent.trim() });
    });
    return btns;
  }

  function isFolder(btn) {
    var svg = btn.querySelector('svg');
    if (!svg) return false;
    var cls = svg.getAttribute('class') || '';
    return cls.indexOf('chevron') > -1;
  }

  function isCollapsed(btn) {
    var svgs = btn.querySelectorAll('svg');
    for (var i = 0; i < svgs.length; i++) {
      var c = svgs[i].getAttribute('class') || '';
      if (c.indexOf('chevron') > -1) {
        return c.indexOf('-rotate-90') > -1;
      }
    }
    return false;
  }

  function getDepth(btn) {
    var pl = parseInt(btn.style.paddingLeft) || 8;
    return Math.round((pl - 8) / 24);
  }

  (async function() {
    var files = {};
    var totalFiles = 0;
    var visited = new Set();
    var pathStack = [];
    var maxPasses = 80;

    msg('Scanning file tree...', 'log-info');

    for (var pass = 0; pass < maxPasses; pass++) {
      if (window.__extractorStop) {
        msg('Extraction stopped.', 'log-warn', { done: true });
        return;
      }

      var items = getAllButtons();
      var foundNew = false;

      for (var i = 0; i < items.length; i++) {
        var btn = items[i].btn;
        var name = items[i].name;
        if (!name || visited.has(btn)) continue;
        visited.add(btn);
        foundNew = true;

        var depth = getDepth(btn);
        var folder = isFolder(btn);

        pathStack.length = depth;
        pathStack[depth] = name;
        var fullPath = pathStack.filter(Boolean).join('/');

        if (folder) {
          var collapsed = isCollapsed(btn);
          msg((collapsed ? '> ' : 'v ') + fullPath, 'log-folder', {
            progress: 'Expanding folders...'
          });
          if (collapsed) {
            btn.click();
            await delay(EXPAND_DELAY);
            break;
          }
        } else {
          totalFiles++;
          var total = items.filter(function(x) { return !isFolder(x.btn); }).length;
          var pct = Math.round((totalFiles / Math.max(total, 1)) * 100);

          msg('  ' + fullPath, 'log-file', {
            progress: totalFiles + ' files captured',
            percent: Math.min(pct, 95)
          });

          btn.click();
          await delay(CLICK_DELAY);

          var code = getCode();
          if (code) {
            files[fullPath] = code;
            msg('    OK (' + code.length + ' chars)', 'log-ok');
          } else {
            files[fullPath] = '// ERROR: Could not extract code';
            msg('    WARN: No code found', 'log-warn');
          }
        }

        if (window.__extractorStop) {
          msg('Extraction stopped.', 'log-warn', { done: true });
          break;
        }
      }
      if (!foundNew) break;
    }

    msg('', '');
    msg('Extraction complete! ' + Object.keys(files).length + ' files.', 'log-ok', {
      progress: Object.keys(files).length + ' files extracted',
      percent: 100,
      done: true
    });

    // Build ZIP file with full directory structure
    function buildZip(filesMap) {
      var entries = [];
      var offset = 0;
      var centralDir = [];
      var encoder = new TextEncoder();

      function dosTime(d) {
        var time = (d.getSeconds() >> 1) | (d.getMinutes() << 5) | (d.getHours() << 11);
        var date = d.getDate() | ((d.getMonth() + 1) << 5) | ((d.getFullYear() - 1980) << 9);
        return { time: time, date: date };
      }

      var now = dosTime(new Date());
      var paths = Object.keys(filesMap).sort();

      // Collect all directories
      var dirs = new Set();
      paths.forEach(function(p) {
        var parts = p.split('/');
        for (var i = 1; i < parts.length; i++) {
          dirs.add(parts.slice(0, i).join('/') + '/');
        }
      });

      // Add directory entries
      Array.from(dirs).sort().forEach(function(dirPath) {
        var nameBytes = encoder.encode(dirPath);
        var localHeader = new ArrayBuffer(30 + nameBytes.length);
        var v = new DataView(localHeader);
        v.setUint32(0, 0x04034b50, true);   // local file header sig
        v.setUint16(4, 20, true);            // version needed
        v.setUint16(6, 0, true);             // flags
        v.setUint16(8, 0, true);             // compression: stored
        v.setUint16(10, now.time, true);
        v.setUint16(12, now.date, true);
        v.setUint32(14, 0, true);            // crc32
        v.setUint32(18, 0, true);            // compressed size
        v.setUint32(22, 0, true);            // uncompressed size
        v.setUint16(26, nameBytes.length, true);
        v.setUint16(28, 0, true);            // extra length
        new Uint8Array(localHeader, 30).set(nameBytes);
        entries.push(new Uint8Array(localHeader));

        // Central directory entry
        var cdEntry = new ArrayBuffer(46 + nameBytes.length);
        var cd = new DataView(cdEntry);
        cd.setUint32(0, 0x02014b50, true);
        cd.setUint16(4, 20, true);
        cd.setUint16(6, 20, true);
        cd.setUint16(8, 0, true);
        cd.setUint16(10, 0, true);
        cd.setUint16(12, now.time, true);
        cd.setUint16(14, now.date, true);
        cd.setUint32(16, 0, true);
        cd.setUint32(20, 0, true);
        cd.setUint32(24, 0, true);
        cd.setUint16(28, nameBytes.length, true);
        cd.setUint16(30, 0, true);
        cd.setUint16(32, 0, true);
        cd.setUint16(34, 0, true);
        cd.setUint16(36, 0, true);
        cd.setUint32(38, 0x10, true);        // external attr: directory
        cd.setUint32(42, offset, true);
        new Uint8Array(cdEntry, 46).set(nameBytes);
        centralDir.push(new Uint8Array(cdEntry));

        offset += localHeader.byteLength;
      });

      // Add file entries
      paths.forEach(function(filePath) {
        var nameBytes = encoder.encode(filePath);
        var contentBytes = encoder.encode(filesMap[filePath]);

        // CRC32
        var crc = 0xFFFFFFFF;
        for (var b = 0; b < contentBytes.length; b++) {
          crc ^= contentBytes[b];
          for (var k = 0; k < 8; k++) {
            crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
          }
        }
        crc ^= 0xFFFFFFFF;

        var localHeader = new ArrayBuffer(30 + nameBytes.length);
        var v = new DataView(localHeader);
        v.setUint32(0, 0x04034b50, true);
        v.setUint16(4, 20, true);
        v.setUint16(6, 0, true);
        v.setUint16(8, 0, true);             // stored (no compression)
        v.setUint16(10, now.time, true);
        v.setUint16(12, now.date, true);
        v.setUint32(14, crc, true);
        v.setUint32(18, contentBytes.length, true);
        v.setUint32(22, contentBytes.length, true);
        v.setUint16(26, nameBytes.length, true);
        v.setUint16(28, 0, true);
        new Uint8Array(localHeader, 30).set(nameBytes);
        entries.push(new Uint8Array(localHeader));
        entries.push(contentBytes);

        var cdEntry = new ArrayBuffer(46 + nameBytes.length);
        var cd = new DataView(cdEntry);
        cd.setUint32(0, 0x02014b50, true);
        cd.setUint16(4, 20, true);
        cd.setUint16(6, 20, true);
        cd.setUint16(8, 0, true);
        cd.setUint16(10, 0, true);
        cd.setUint16(12, now.time, true);
        cd.setUint16(14, now.date, true);
        cd.setUint32(16, crc, true);
        cd.setUint32(20, contentBytes.length, true);
        cd.setUint32(24, contentBytes.length, true);
        cd.setUint16(28, nameBytes.length, true);
        cd.setUint16(30, 0, true);
        cd.setUint16(32, 0, true);
        cd.setUint16(34, 0, true);
        cd.setUint16(36, 0, true);
        cd.setUint32(38, 0x20, true);        // external attr: file
        cd.setUint32(42, offset, true);
        new Uint8Array(cdEntry, 46).set(nameBytes);
        centralDir.push(new Uint8Array(cdEntry));

        offset += localHeader.byteLength + contentBytes.length;
      });

      // End of central directory
      var cdOffset = offset;
      var cdSize = 0;
      centralDir.forEach(function(e) { cdSize += e.length; });

      var eocd = new ArrayBuffer(22);
      var ev = new DataView(eocd);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, dirs.size + paths.length, true);
      ev.setUint16(10, dirs.size + paths.length, true);
      ev.setUint32(12, cdSize, true);
      ev.setUint32(16, cdOffset, true);
      ev.setUint16(20, 0, true);

      var allParts = entries.concat(centralDir, [new Uint8Array(eocd)]);
      return new Blob(allParts, { type: 'application/zip' });
    }

    // Download as ZIP
    var zipBlob = buildZip(files);
    var url = URL.createObjectURL(zipBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'base44-project.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    msg('Downloaded base44-project.zip - just unzip it!', 'log-ok');
    window.__extractedFiles = files;
  })();
}
