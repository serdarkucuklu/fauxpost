/* FauxPost — freemium "Pro" unlock (remove watermark) via LemonSqueezy license keys.
   100% client-side, zero backend: the payment provider IS the backend.
   Flow: user buys "Pro" on LemonSqueezy (hosted checkout) -> gets a license key ->
   pastes it here -> we validate against LemonSqueezy's public license API -> unlock.
   NOTE: client-side gating is bypassable by technical users; acceptable for this market
   (the watermark is the real friction + growth engine). */
(function () {
  "use strict";
  const NV = window.NobleVision;

  // ── CONFIG — fill after creating the LemonSqueezy product (leave as-is to test UI) ──
  const CONFIG = {
    // Your LemonSqueezy checkout/buy URL for the "Pro" product:
    checkoutUrl: "https://fauxpost.lemonsqueezy.com/buy/PLACEHOLDER-PRODUCT-ID",
    // Public license validation endpoint (no secret key needed):
    validateUrl: "https://api.lemonsqueezy.com/v1/licenses/validate",
  };
  const STORE_KEY = "fauxpost_pro"; // localStorage: holds the validated license key

  function isPro() { return !!localStorage.getItem(STORE_KEY); }

  function applyState() {
    document.body.classList.toggle("pro", isPro());
    document.querySelectorAll("[data-pro-trigger]").forEach((el) => {
      el.textContent = isPro() ? "✓ Pro active — no watermark" : "🔓 Remove watermark";
    });
  }

  async function validate(key) {
    // LemonSqueezy license validate. Returns { valid: true, ... } for a good key.
    const res = await fetch(CONFIG.validateUrl, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ license_key: key }),
    });
    const data = await res.json().catch(() => ({}));
    return !!(data && data.valid);
  }

  // ── modal (reuses .fx-modal-* chrome) ──────────────────────────────────────
  let built = false;
  function buildModal() {
    if (built) return;
    const wrap = document.createElement("div");
    wrap.className = "fx-modal-overlay";
    wrap.id = "pro-overlay";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML =
      '<div class="fx-modal">' +
      '<button class="fx-modal-close" id="pro-close" type="button" aria-label="Close">&times;</button>' +
      '<h3 class="fx-modal-title">Go Pro — remove the watermark</h3>' +
      '<p class="pro-sub">One-time unlock. Exports become clean, no <b>FauxPost</b> mark. Everything still runs in your browser.</p>' +
      '<a class="nv-btn nv-btn--primary pro-buy" id="pro-buy" href="' + CONFIG.checkoutUrl + '" target="_blank" rel="noopener">Get Pro →</a>' +
      '<div class="pro-divider"><span>already bought?</span></div>' +
      '<div class="pro-activate">' +
      '<input type="text" id="pro-key" placeholder="Paste your license key" autocomplete="off">' +
      '<button class="nv-btn" id="pro-activate" type="button">Activate</button>' +
      "</div>" +
      '<p class="pro-msg" id="pro-msg"></p>' +
      "</div>";
    document.body.appendChild(wrap);

    const close = () => wrap.classList.remove("open");
    document.getElementById("pro-close").addEventListener("click", close);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && wrap.classList.contains("open")) close(); });

    document.getElementById("pro-activate").addEventListener("click", async () => {
      const key = document.getElementById("pro-key").value.trim();
      const msg = document.getElementById("pro-msg");
      if (!key) { msg.textContent = "Enter your license key."; msg.className = "pro-msg err"; return; }
      msg.textContent = "Checking…"; msg.className = "pro-msg";
      try {
        const ok = await validate(key);
        if (ok) {
          localStorage.setItem(STORE_KEY, key);
          applyState();
          msg.textContent = "Unlocked ✓ — watermark removed."; msg.className = "pro-msg ok";
          if (NV) NV.toast("Pro unlocked — watermark removed.", "up");
          setTimeout(close, 1200);
        } else {
          msg.textContent = "That key isn't valid. Check it and try again."; msg.className = "pro-msg err";
        }
      } catch (e) {
        msg.textContent = "Couldn't verify right now — check your connection."; msg.className = "pro-msg err";
      }
    });
    built = true;
  }

  function open() { buildModal(); document.getElementById("pro-overlay").classList.add("open"); }

  function init() {
    applyState();
    document.querySelectorAll("[data-pro-trigger]").forEach((el) => el.addEventListener("click", open));
  }

  // Dev/testing hook only (not linked in UI): FauxPro._grant('TESTKEY') to simulate a purchase.
  window.FauxPro = { init, open, isPro, _grant: (k) => { localStorage.setItem(STORE_KEY, k || "dev"); applyState(); }, _revoke: () => { localStorage.removeItem(STORE_KEY); applyState(); } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
