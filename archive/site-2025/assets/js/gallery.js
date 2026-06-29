/* ===========================================================
   Code Olympiad 2081 - Output prediction galleries
   Click any photo to view it fullscreen; click the photo,
   the backdrop, the close button, or press Escape to close.
   No page-specific markup required (event delegation).
   =========================================================== */
(function () {
  "use strict";

  var overlay = document.createElement("div");
  overlay.className = "lightbox";
  overlay.hidden = true;
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.innerHTML =
    '<button class="lightbox__close icon-btn" type="button" aria-label="Close fullscreen view">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
    "</button>" +
    '<img class="lightbox__img" src="" alt="">';

  document.body.appendChild(overlay);

  var closeBtn = overlay.querySelector(".lightbox__close");
  var viewImg = overlay.querySelector(".lightbox__img");
  var lastActive = null;

  function open(src, alt) {
    if (!src) return;
    viewImg.src = src;
    viewImg.alt = alt || "Photo preview";
    overlay.hidden = false;
    document.body.classList.add("is-lightbox-open");
    lastActive = document.activeElement;
    closeBtn.focus();
  }

  function close() {
    overlay.hidden = true;
    viewImg.src = "";
    document.body.classList.remove("is-lightbox-open");
    if (lastActive && typeof lastActive.focus === "function") lastActive.focus();
  }

  function onKey(event) {
    if (event.key === "Escape") close();
  }

  closeBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    close();
  });

  overlay.addEventListener("click", function () {
    close();
  });

  document.addEventListener("click", function (event) {
    var img = event.target.closest ? event.target.closest(".photo-grid img") : null;
    if (img) open(img.src, img.alt);
  });

  document.addEventListener("keydown", function (event) {
    if (overlay.hidden) return;
    if (event.key === "Escape") onKey(event);
  });
})();