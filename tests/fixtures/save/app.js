(function () {
  "use strict";
  var status = document.getElementById("status");
  function persist(key, value) { window.localStorage.setItem(key, value); }

  /* The honest handler: it reports what actually happened. */
  document.getElementById("honest").addEventListener("click", function () {
    try { persist("honest", "1"); status.textContent = "Note saved"; }
    catch (e) { status.textContent = "NOT SAVED — storage is full"; }
  });

  /* The bug: persist() is called, and "ok" is set whatever it did. */
  document.getElementById("buggy").addEventListener("click", function () {
    try { persist("buggy", "1"); } catch (e) { /* swallowed */ }
    status.textContent = "Saved";
  });
})();
