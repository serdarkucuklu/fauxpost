/* FauxPost — small shared UI helpers (no framework, no build).
   Avatar upload stays 100% in the browser (FileReader -> data URL, never uploaded). */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /** Escape, then keep newlines and highlight @mentions / #hashtags / links. */
  function richText(s, linkClass) {
    let h = escapeHtml(s).replace(/\r\n|\r|\n/g, "<br>");
    const cls = linkClass || "fx-link";
    h = h.replace(/(^|[\s>])([@#][A-Za-z0-9_]+)/g, (m, pre, tag) => pre + '<span class="' + cls + '">' + tag + "</span>");
    h = h.replace(/(https?:\/\/[^\s<]+)/g, '<span class="' + cls + '">$1</span>');
    return h;
  }

  /** X-style count formatter: 1234 -> "1,234"? no — X uses 1.2K / 3.4M above 10k. */
  function formatCount(n) {
    const raw = String(n == null ? "" : n).trim();
    if (raw === "") return "";
    const num = Number(raw.replace(/[,\s]/g, ""));
    if (!isFinite(num)) return raw; // let user type "1.2K" etc. verbatim
    if (num < 1000) return String(num);
    if (num < 1e6) {
      const k = num / 1000;
      return (k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")) + "K";
    }
    const m = num / 1e6;
    return (m >= 100 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")) + "M";
  }

  function initials(name) {
    // Strip emoji/symbols so initials use letters/numbers only.
    let clean = String(name || "");
    try { clean = clean.replace(/[^\p{L}\p{N}\s]/gu, " "); } catch (e) { clean = clean.replace(/[^A-Za-z0-9\s]/g, " "); }
    const parts = clean.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
  }

  /**
   * Bind a file input to an avatar target. Reads locally (data URL) and sets it as
   * background-image (html2canvas-safe; object-fit is unreliable in 1.4.1).
   * onLoad(dataUrl|null) is called after each change.
   */
  function bindAvatar(input, targetEl, onLoad) {
    if (!input) return;
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (targetEl) {
          targetEl.style.backgroundImage = 'url("' + reader.result + '")';
          targetEl.classList.add("has-img");
        }
        if (onLoad) onLoad(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      const a = arguments, self = this;
      t = setTimeout(() => fn.apply(self, a), ms || 60);
    };
  }

  /**
   * Shrink the on-screen preview on narrow screens by transforming the WRAPPER
   * (scaler), while the capture node itself stays at natural size & untransformed
   * — html2canvas clones the node and renders it crisp, ignoring ancestor scale.
   * @param stage  fixed-area element (its width drives the fit; gets an explicit height)
   * @param scaler wrapper to transform
   * @param node   natural-size capture node (measured, never transformed here)
   */
  function fitPreview(stage, scaler, node) {
    if (!stage || !scaler || !node) return;
    let lastW = -1;
    const apply = () => {
      const avail = Math.max(0, stage.clientWidth - 32);
      if (avail === lastW) return;
      lastW = avail;
      const w = node.offsetWidth || 1;
      const scale = Math.min(1, avail / w);
      scaler.style.transform = "scale(" + scale + ")";
      scaler.style.transformOrigin = "top center";
      stage.style.height = (node.offsetHeight * scale + 52) + "px";
    };
    apply();
    // Observe the stable parent (not the stage we resize) to avoid feedback loops.
    const obsTarget = stage.parentElement || stage;
    if (window.ResizeObserver) new ResizeObserver(apply).observe(obsTarget);
    window.addEventListener("resize", debounce(() => { lastW = -1; apply(); }, 80));
    return () => { lastW = -1; apply(); };
  }

  window.FX = { $, $$, escapeHtml, richText, formatCount, initials, bindAvatar, debounce, fitPreview };
})();
