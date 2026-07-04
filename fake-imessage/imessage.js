/* Fake iMessage generator — message list state -> bubble thread, then FauxExport. */
(function () {
  "use strict";
  const { $, escapeHtml, initials, bindAvatar, fitPreview } = window.FX;

  let messages = [
    { side: "them", text: "wait you made this with FauxPost??" },
    { side: "me", text: "yep 😎 100% in the browser" },
    { side: "me", text: "nothing gets uploaded anywhere" },
    { side: "them", text: "okay that's actually sick 🔥" },
  ];
  let theme = "light";
  let refit = null;

  const capture = $("#capture");
  const thread = $("#im-thread");
  const editor = $("#im-msgs");

  const bubbleHtml = (t) => escapeHtml(t).replace(/\r\n|\r|\n/g, "<br>");

  function renderThread() {
    const list = messages.filter((m) => m.text.trim() !== "");
    let html = "";
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const lastOfGroup = i === list.length - 1 || list[i + 1].side !== m.side;
      const cls = "im-row im-" + (m.side === "me" ? "me" : "them") + (lastOfGroup ? " grp-end" : "");
      const tail = lastOfGroup ? " tail" : "";
      html += '<div class="' + cls + '"><div class="im-bubble' + tail + '">' + bubbleHtml(m.text) + "</div></div>";
    }
    thread.innerHTML = html;
    if (refit) refit();
  }

  function renderEditor() {
    editor.innerHTML = "";
    messages.forEach((m, i) => {
      const row = document.createElement("div");
      row.className = "fx-msg";
      row.innerHTML =
        '<button type="button" class="fx-side" data-side="' + (m.side === "me" ? "me" : "them") + '">' +
        (m.side === "me" ? "Me" : "Them") + "</button>" +
        '<input type="text" value="" placeholder="Message…">' +
        '<button type="button" class="fx-del" aria-label="Delete">&times;</button>';
      const input = row.querySelector("input");
      input.value = m.text;
      input.addEventListener("input", () => { messages[i].text = input.value; renderThread(); });
      row.querySelector(".fx-side").addEventListener("click", () => {
        messages[i].side = messages[i].side === "me" ? "them" : "me";
        renderEditor(); renderThread();
      });
      row.querySelector(".fx-del").addEventListener("click", () => {
        messages.splice(i, 1);
        if (!messages.length) messages.push({ side: "them", text: "" });
        renderEditor(); renderThread();
      });
      editor.appendChild(row);
    });
  }

  // ── static field bindings ────────────────────────────────────────────────
  const cnameInput = $("#im-cname-input");
  const avaFallback = $("#im-ava-fallback");
  function syncContact() {
    const name = cnameInput.value.trim() || "Contact";
    $("#im-cname").textContent = name;
    avaFallback.textContent = initials(name);
  }
  cnameInput.addEventListener("input", () => { syncContact(); if (refit) refit(); });

  $("#im-sbtime-input").addEventListener("input", (e) => { $("#im-sbtime").textContent = e.target.value || "9:41"; });

  const timeLabelInput = $("#im-timelabel-input");
  function syncTimeLabel() {
    const v = timeLabelInput.value.trim();
    const el = $("#im-timelabel");
    // Bold the trailing time portion if present (e.g. "Today 9:41 AM")
    el.innerHTML = v ? escapeHtml(v).replace(/([0-9]{1,2}:[0-9]{2}(\s?[AP]M)?)\s*$/i, "<b>$1</b>") : "";
    el.style.display = v ? "" : "none";
    if (refit) refit();
  }
  timeLabelInput.addEventListener("input", syncTimeLabel);

  $("#im-addmsg").addEventListener("click", () => {
    const last = messages[messages.length - 1];
    messages.push({ side: last && last.side === "them" ? "me" : "them", text: "" });
    renderEditor(); renderThread();
    // focus the new input
    const inputs = editor.querySelectorAll("input");
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  $("#im-theme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]");
    if (!b) return;
    theme = b.dataset.theme;
    $("#im-theme").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    capture.setAttribute("data-theme", theme);
  });

  bindAvatar($("#im-avatar-input"), $("#im-avatar"), () => { $("#im-avatar-name").textContent = "photo added ✓"; });

  window.FauxExport.bindButton($("#im-generate"), () => capture, () => ({
    filename: "fake-imessage.png",
    scale: 3,
    shareTitle: "Fake iMessage",
    shareText: "Made with fauxpost.vercel.app",
  }));

  // ── init ──────────────────────────────────────────────────────────────────
  syncContact();
  syncTimeLabel();
  renderEditor();
  refit = fitPreview($(".fx-stage"), $("#im-scaler"), capture);
  renderThread();
})();
