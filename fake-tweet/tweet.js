/* Fake Tweet generator — live state -> DOM, then FauxExport for the PNG. */
(function () {
  "use strict";
  const { $, richText, formatCount, initials, bindAvatar, fitPreview } = window.FX;

  const els = {
    capture: $("#capture"),
    name: $("#tw-name"), avaFallback: $("#tw-ava-fallback"), avatar: $("#tw-avatar"),
    handle: $("#tw-handle"), verified: $("#tw-verified"),
    text: $("#tw-text"), meta: $("#tw-meta"),
    replies: $("#tw-replies"), reposts: $("#tw-reposts"), likes: $("#tw-likes"), views: $("#tw-views"),
  };
  const inputs = {
    name: $("#tw-name-input"), handle: $("#tw-handle-input"),
    verified: $("#tw-verified-input"),
    text: $("#tw-text-input"),
    time: $("#tw-time-input"), date: $("#tw-date-input"),
    replies: $("#tw-replies-input"), reposts: $("#tw-reposts-input"),
    likes: $("#tw-likes-input"), views: $("#tw-views-input"),
  };

  let badgeColor = "blue";
  let theme = "light";

  function render() {
    const name = inputs.name.value.trim() || "Name";
    els.name.textContent = name;
    els.avaFallback.textContent = initials(name);

    const handle = inputs.handle.value.trim().replace(/^@+/, "") || "username";
    els.handle.textContent = "@" + handle;

    els.text.innerHTML = richText(inputs.text.value);

    // verified badge
    els.verified.classList.toggle("on", inputs.verified.checked);
    els.verified.classList.remove("blue", "gold", "gray");
    els.verified.classList.add(badgeColor);

    // engagement counts
    els.replies.textContent = formatCount(inputs.replies.value);
    els.reposts.textContent = formatCount(inputs.reposts.value);
    els.likes.textContent = formatCount(inputs.likes.value);
    els.views.textContent = formatCount(inputs.views.value);

    // meta line: "3:42 PM · Jul 4, 2026 · 120K Views"
    const parts = [];
    if (inputs.time.value.trim()) parts.push(inputs.time.value.trim());
    if (inputs.date.value.trim()) parts.push(inputs.date.value.trim());
    let meta = parts.join(" · ");
    const viewsFmt = formatCount(inputs.views.value);
    if (viewsFmt) meta += (meta ? " · " : "") + "<b>" + viewsFmt + "</b> Views";
    els.meta.innerHTML = meta;

    els.capture.setAttribute("data-theme", theme);
  }

  // ── wire up ────────────────────────────────────────────────────────────────
  Object.values(inputs).forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  bindAvatar($("#tw-avatar-input"), els.avatar, () => {
    $("#tw-avatar-name").textContent = "photo added ✓";
  });

  // badge color segmented control
  $("#tw-vcolor").addEventListener("click", (e) => {
    const b = e.target.closest("[data-color]");
    if (!b) return;
    badgeColor = b.dataset.color;
    $("#tw-vcolor").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  });

  // theme segmented control
  $("#tw-theme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]");
    if (!b) return;
    theme = b.dataset.theme;
    $("#tw-theme").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  });

  // export
  window.FauxExport.bindButton($("#tw-generate"), () => els.capture, () => ({
    filename: "fake-tweet.png",
    scale: 3,
    shareTitle: "Fake Tweet",
    shareText: "Made with fauxpost.vercel.app",
  }));

  render();
  fitPreview($(".fx-stage"), $("#tw-scaler"), els.capture);
})();
