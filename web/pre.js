// Snakeskin in the browser: the save folder (./save) is kept in IndexedDB.
// It is read back before main() starts, written out every few seconds while
// the game runs, when the page is hidden or closed, and when the game ends.
// Module.snakeskinSync(done) writes it out now (the page calls it on exit).

Module.preRun = Module.preRun || [];
Module.preRun.push(function () {
  FS.chdir("/");
  FS.mkdir("/save");
  FS.mount(IDBFS, { autoPersist: false }, "/save");
  addRunDependency("snakeskin-saves");
  FS.syncfs(true, function (err) {
    if (err) console.warn("Snakeskin: couldn't read the saves", err);
    removeRunDependency("snakeskin-saves");
  });
});

(function () {
  var syncing = false;
  var waiting = [];
  var again = false;

  function sync(done) {
    if (done) waiting.push(done);
    if (syncing) {
      again = true;
      return;
    }
    syncing = true;
    FS.syncfs(false, function (err) {
      if (err) console.warn("Snakeskin: couldn't write the saves", err);
      syncing = false;
      if (again) {
        again = false;
        sync();
        return;
      }
      var callbacks = waiting;
      waiting = [];
      callbacks.forEach(function (cb) { cb(err); });
    });
  }

  Module.snakeskinSync = sync;
  Module.postRun = Module.postRun || [];
  Module.postRun.push(function () {
    setInterval(function () { sync(); }, 5000);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") sync();
  });
  window.addEventListener("pagehide", function () { sync(); });
})();
