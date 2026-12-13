/* ============================================================
   Storage for فاتورة v2. One UI, two editions:
     edition "server" — a Node + SQLite server owns the data and
                        the page talks to it over a JSON API.
     edition "file"   — the data is a JSON file the user picks:
                        File System Access API where available
                        (auto-save), explicit save/open on iOS.
   Nothing here falls back to silent browser storage.
   ============================================================ */
var Store = (function () {
  'use strict';

  var EDITION = (typeof window !== 'undefined' && window.__EDITION__) || 'file';

  var api = {
    mode: EDITION,
    status: 'init',   // init | gate | ready | saving | saved | unsaved | error
    gate: null,       // login | file-pick | file-permission | manual
    message: '',
    fileName: '',
    userName: '',
    rev: 0,
    dirty: false,
    lastSavedAt: 0
  };

  var listeners = [];
  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](api); } catch (e) { /* ignore */ }
    }
  }
  function onChange(fn) { listeners.push(fn); }

  function jsonFetch(url, opts) {
    opts = opts || {};
    opts.credentials = 'same-origin';
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    return fetch(url, opts).then(function (res) {
      return res.text().then(function (text) {
        var body = null;
        try { body = text ? JSON.parse(text) : null; } catch (e) { body = null; }
        if (!res.ok) {
          var err = new Error((body && body.error) || ('HTTP ' + res.status));
          err.status = res.status;
          err.body = body;
          throw err;
        }
        return body;
      });
    });
  }

  /* ============ 1. server edition ============ */
  var server = {
    me: function () { return jsonFetch('/api/me', { method: 'GET' }); },
    login: function (email, password) {
      return jsonFetch('/api/login', { method: 'POST', body: JSON.stringify({ email: email, password: password }) })
        .then(function (out) { api.userName = (out && out.email) || email; return out; });
    },
    logout: function () { return jsonFetch('/api/logout', { method: 'POST' }).catch(function () {}); },
    load: function () {
      return jsonFetch('/api/state', { method: 'GET' }).then(function (out) {
        api.rev = out.rev;
        api.userName = out.email || api.userName;
        return out.state;
      });
    },
    persist: function (state) {
      api.status = 'saving'; notify();
      return jsonFetch('/api/state', {
        method: 'PUT',
        body: JSON.stringify({ rev: api.rev, state: state })
      }).then(function (out) {
        api.rev = out.rev;
        api.status = 'saved';
        api.dirty = false;
        api.lastSavedAt = Date.now();
        notify();
        return true;
      }).catch(function (err) {
        api.status = 'error';
        api.message = (err.status === 409) ? 'conflict' : (err.message || 'error');
        notify();
        return false;
      });
    },
    backup: function () { return jsonFetch('/api/backup', { method: 'POST' }); }
  };

  /* ============ 2. local-file edition: File System Access API ============ */
  var IDB_NAME = 'invoice-ar-files';
  var IDB_STORE = 'handles';

  function idb() {
    return new Promise(function (resolve) {
      if (!('indexedDB' in window)) { resolve(null); return; }
      var req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
    });
  }

  function idbGet(key) {
    return idb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var rq = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(key);
          rq.onsuccess = function () { resolve(rq.result || null); };
          rq.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }

  function idbSet(key, val) {
    return idb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(val, key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  var FILE_TYPES = [{ description: 'Invoice data (JSON)', accept: { 'application/json': ['.json'] } }];

  var fileStore = {
    handle: null,
    supportsFSA: typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function',
    timer: null,

    readHandle: function (handle) {
      return handle.getFile().then(function (f) {
        api.fileName = f.name;
        return f.text();
      }).then(function (text) {
        if (!text || !text.trim()) return null;
        return JSON.parse(text);
      });
    },

    pickNew: function () {
      return window.showSaveFilePicker({ suggestedName: 'فواتير.json', types: FILE_TYPES })
        .then(function (handle) {
          fileStore.handle = handle;
          api.fileName = handle.name;
          return idbSet('file', handle);
        })
        .then(function () { return null; });
    },

    pickExisting: function () {
      return window.showOpenFilePicker({ types: FILE_TYPES, multiple: false })
        .then(function (handles) {
          fileStore.handle = handles[0];
          api.fileName = handles[0].name;
          return idbSet('file', handles[0]);
        })
        .then(function () { return fileStore.readHandle(fileStore.handle); });
    },

    init: function () {
      if (!fileStore.supportsFSA) {
        api.gate = 'manual';
        return Promise.resolve(null);
      }
      return idbGet('file').then(function (handle) {
        if (!handle) { api.gate = 'file-pick'; return null; }
        fileStore.handle = handle;
        api.fileName = handle.name || '';
        return handle.queryPermission({ mode: 'readwrite' }).then(function (perm) {
          if (perm === 'granted') return fileStore.readHandle(handle);
          api.gate = 'file-permission';
          return null;
        });
      });
    },

    grant: function () {
      if (!fileStore.handle) { api.gate = 'file-pick'; return Promise.resolve(null); }
      return fileStore.handle.requestPermission({ mode: 'readwrite' }).then(function (perm) {
        if (perm !== 'granted') { api.gate = 'file-permission'; return null; }
        return fileStore.readHandle(fileStore.handle);
      });
    },

    write: function (state) {
      if (!fileStore.handle) return Promise.resolve(false);
      api.status = 'saving'; notify();
      var text = JSON.stringify(state, null, 2);
      return fileStore.handle.createWritable().then(function (w) {
        return w.write(text).then(function () { return w.close(); });
      }).then(function () {
        api.status = 'saved'; api.dirty = false; api.lastSavedAt = Date.now(); notify();
        return true;
      }).catch(function (err) {
        api.status = 'error';
        api.message = (err && err.name === 'NotAllowedError') ? 'permission' : ((err && err.message) || 'error');
        notify();
        return false;
      });
    },

    persist: function (state) {
      api.dirty = true;
      api.status = 'saving';
      notify();
      if (fileStore.timer) clearTimeout(fileStore.timer);
      fileStore.timer = setTimeout(function () {
        fileStore.timer = null;
        fileStore.write(state);
      }, 350);
      return true;
    },

    flush: function (state) {
      if (!fileStore.timer) return Promise.resolve(true);
      clearTimeout(fileStore.timer);
      fileStore.timer = null;
      return fileStore.write(state);
    }
  };

  /* ============ 3. local-file edition: explicit save/open (iOS) ============ */
  var manual = {
    fileName: 'فواتير.json',
    save: function (state) {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = manual.fileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
      api.status = 'saved'; api.dirty = false; api.lastSavedAt = Date.now(); notify();
      return Promise.resolve(true);
    },
    open: function (file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result));
            api.fileName = file.name;
            api.status = 'saved'; api.dirty = false; notify();
            resolve(parsed);
          } catch (e) { reject(new Error('bad-file')); }
        };
        reader.onerror = function () { reject(new Error('read-error')); };
        reader.readAsText(file);
      });
    }
  };

  /* ============ public surface ============ */
  return {
    api: api,
    edition: EDITION,
    onChange: onChange,
    notify: notify,
    supportsFSA: function () { return fileStore.supportsFSA; },

    // resolves to {state}, {gate} or {error}
    init: function () {
      api.gate = null;
      api.status = 'init';
      if (EDITION === 'server') {
        return server.me().then(function (me) {
          api.userName = (me && me.email) || '';
          return server.load();
        }).then(function (state) {
          api.status = 'ready'; notify();
          return { state: state };
        }).catch(function (err) {
          if (err.status === 401) { api.gate = 'login'; api.status = 'gate'; notify(); return { gate: 'login' }; }
          api.status = 'error'; api.message = err.message; notify();
          return { error: err.message };
        });
      }
      return fileStore.init().then(function (state) {
        if (api.gate) { api.status = 'gate'; notify(); return { gate: api.gate }; }
        api.status = 'ready'; notify();
        return { state: state };
      }).catch(function (err) {
        api.status = 'error'; api.message = (err && err.message) || 'error'; notify();
        return { error: api.message };
      });
    },

    login: function (email, password) { return server.login(email, password); },
    logout: function () { return server.logout(); },
    pickNew: function () { return fileStore.pickNew(); },
    pickExisting: function () { return fileStore.pickExisting(); },
    grant: function () { return fileStore.grant(); },
    openManual: function (file) { return manual.open(file); },
    saveManual: function (state) { return manual.save(state); },
    backup: function () { return server.backup(); },
    flush: function (state) { return fileStore.flush(state); },

    persist: function (state) {
      if (EDITION === 'server') return server.persist(state);
      if (fileStore.supportsFSA && fileStore.handle) return fileStore.persist(state);
      api.dirty = true;
      api.status = 'unsaved';
      notify();
      return true;
    }
  };
})();
