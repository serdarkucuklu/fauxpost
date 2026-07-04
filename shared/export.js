/* FauxPost — shared client-side PNG export + universal preview modal.
   Ported & generalized from 07-para-hub-agent/paragraf/paragraf.js
   (paylas / openShareModal / initModal). 100% client-side, zero backend:
   html2canvas -> PNG blob -> modal (download / native share / open / in-app long-press).
   Works in Instagram/TikTok in-app webviews where <a download> & share are restricted. */
(function () {
  "use strict";
  const NV = window.NobleVision;
  const H2C_SRC = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
  let lastObjectUrl = null;
  let modalBuilt = false;

  function ensureHtml2Canvas() {
    if (typeof html2canvas !== "undefined") return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = H2C_SRC;
      s.onload = res;
      s.onerror = () => rej(new Error("html2canvas could not load (network/blocked)."));
      document.head.appendChild(s);
    });
  }

  function buildModal() {
    if (modalBuilt) return;
    const wrap = document.createElement("div");
    wrap.className = "fx-modal-overlay";
    wrap.id = "fx-modal-overlay";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML =
      '<div class="fx-modal" id="fx-modal">' +
      '<button class="fx-modal-close" id="fx-modal-close" type="button" aria-label="Close">&times;</button>' +
      '<h3 class="fx-modal-title">Your image is ready 🎉</h3>' +
      '<div class="fx-modal-imgwrap"><img class="fx-modal-img" id="fx-modal-img" alt="Generated image preview"></div>' +
      '<div class="fx-modal-actions">' +
      '<a class="nv-btn nv-btn--primary" id="fx-modal-download" download="fauxpost.png" href="#"><span aria-hidden="true">⬇</span> Download</a>' +
      '<button class="nv-btn nv-btn--ghost" id="fx-modal-share" type="button" style="display:none;"><span aria-hidden="true">↗</span> Share</button>' +
      '<button class="nv-btn nv-btn--ghost" id="fx-modal-open" type="button"><span aria-hidden="true">⧉</span> Open in new tab</button>' +
      '</div>' +
      '<p class="fx-modal-hint" id="fx-modal-hint"></p>' +
      '</div>';
    document.body.appendChild(wrap);

    document.getElementById("fx-modal-close").addEventListener("click", closeModal);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) closeModal(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && wrap.classList.contains("open")) closeModal();
    });
    document.getElementById("fx-modal-open").addEventListener("click", () => {
      if (lastObjectUrl) window.open(lastObjectUrl, "_blank");
    });
    modalBuilt = true;
  }

  function closeModal() {
    const o = document.getElementById("fx-modal-overlay");
    if (o) o.classList.remove("open");
    if (lastObjectUrl) {
      setTimeout(() => { URL.revokeObjectURL(lastObjectUrl); lastObjectUrl = null; }, 500);
    }
  }

  function openShareModal(blob, opts) {
    buildModal();
    opts = opts || {};
    const filename = opts.filename || "fauxpost.png";
    if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
    lastObjectUrl = URL.createObjectURL(blob);
    const file = new File([blob], filename, { type: "image/png" });

    document.getElementById("fx-modal-img").src = lastObjectUrl;
    const dl = document.getElementById("fx-modal-download");
    dl.href = lastObjectUrl;
    dl.download = filename;

    // Native Web Share only when it can genuinely share the file.
    const shareBtn = document.getElementById("fx-modal-share");
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      shareBtn.style.display = "";
      shareBtn.onclick = async () => {
        try {
          await navigator.share({ files: [file], title: opts.shareTitle || "FauxPost", text: opts.shareText || "" });
        } catch (e) {
          if (!(e && e.name === "AbortError") && NV) NV.toast("Share canceled.", "info");
        }
      };
    } else {
      shareBtn.style.display = "none";
    }

    // In-app browsers (Instagram/FB/TikTok/...) restrict download & share ->
    // surface the long-press-to-save instruction (the ParaGraf lesson).
    const inApp = /Instagram|FBAN|FBAV|FB_IAB|Line|Twitter|Snapchat|Pinterest|TikTok|musical_ly/i.test(navigator.userAgent || "");
    const hint = document.getElementById("fx-modal-hint");
    hint.classList.toggle("inapp", inApp);
    hint.innerHTML = inApp
      ? 'You\'re in an in-app browser — to save, <b>long-press the image → "Save image"</b>, or open in Safari/Chrome from the top-right menu.'
      : 'If the download button does nothing, <b>long-press the image</b> → "Save image".';

    const overlay = document.getElementById("fx-modal-overlay");
    overlay.classList.add("open");
    if (NV && NV.focusTrap) NV.focusTrap(document.getElementById("fx-modal"));
  }

  /**
   * Capture a VISIBLE DOM node to a PNG and open the delivery modal.
   * @param {HTMLElement} node  natural-size capture node (not visually transformed)
   * @param {object} opts  { filename, bg, scale, shareTitle, shareText }
   */
  async function share(node, opts) {
    opts = opts || {};
    if (!node) throw new Error("Nothing to export.");
    await ensureHtml2Canvas();
    const canvas = await html2canvas(node, {
      backgroundColor: opts.bg || null,
      scale: opts.scale || 2,
      useCORS: true,
      logging: false,
    });
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("Image could not be generated (toBlob returned null).");
    openShareModal(blob, opts);
    return blob;
  }

  /** Wire an export button to capture `node`. Handles spinner + errors. */
  function bindButton(btn, getNode, opts) {
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const old = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = "Generating…";
      try {
        await share(getNode(), typeof opts === "function" ? opts() : opts);
      } catch (e) {
        console.error("export error", e);
        const msg = "Could not create image: " + (e && e.message ? e.message : e);
        if (NV) NV.toast(msg, "down"); else alert(msg);
      } finally {
        btn.disabled = false;
        btn.innerHTML = old;
      }
    });
  }

  window.FauxExport = { share, bindButton, ensureHtml2Canvas, closeModal };
})();
