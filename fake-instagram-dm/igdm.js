/* Fake Instagram DM — message list state -> bubble thread, then FauxExport. */
(function () {
  "use strict";
  const { $, escapeHtml, initials, bindAvatar, fitPreview } = window.FX;

  let messages = [
    { side: "them", text: "omg is this fake?? 😭" },
    { side: "me", text: "made it with FauxPost lol" },
    { side: "me", text: "took like 10 seconds" },
    { side: "them", text: "sending this to everyone" },
  ];
  let theme = "dark";
  let refit = null;

  const capture = $("#capture");
  const thread = $("#ig-thread");
  const editor = $("#ig-msgs");
  const bubbleHtml = (t) => escapeHtml(t).replace(/\r\n|\r|\n/g, "<br>");

  function renderThread() {
    const list = messages.filter((m) => m.text.trim() !== "");
    let html = "";
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const lastOfGroup = i === list.length - 1 || list[i + 1].side !== m.side;
      const cls = "ig-row ig-" + (m.side === "me" ? "me" : "them") + (lastOfGroup ? " grp-end" : "");
      html += '<div class="' + cls + '"><div class="ig-bubble">' + bubbleHtml(m.text) + "</div></div>";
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
        '<button type="button" class="fx-side" data-side="' + (m.side === "me" ? "me" : "them") + '">' + (m.side === "me" ? "Me" : "Them") + "</button>" +
        '<input type="text" placeholder="Message…">' +
        '<button type="button" class="fx-del" aria-label="Delete">&times;</button>';
      const input = row.querySelector("input");
      input.value = m.text;
      input.addEventListener("input", () => { messages[i].text = input.value; renderThread(); });
      row.querySelector(".fx-side").addEventListener("click", () => { messages[i].side = messages[i].side === "me" ? "them" : "me"; renderEditor(); renderThread(); });
      row.querySelector(".fx-del").addEventListener("click", () => { messages.splice(i, 1); if (!messages.length) messages.push({ side: "them", text: "" }); renderEditor(); renderThread(); });
      editor.appendChild(row);
    });
  }

  const userInput = $("#ig-user-input");
  function syncUser() {
    const name = userInput.value.trim() || "username";
    $("#ig-user").textContent = name;
    $("#ig-ava-fallback").textContent = initials(name);
  }
  userInput.addEventListener("input", () => { syncUser(); if (refit) refit(); });
  $("#ig-verified-input").addEventListener("change", (e) => { $("#ig-verified").classList.toggle("on", e.target.checked); if (refit) refit(); });
  $("#ig-active-input").addEventListener("input", (e) => { $("#ig-active").textContent = e.target.value; if (refit) refit(); });

  $("#ig-addmsg").addEventListener("click", () => {
    const last = messages[messages.length - 1];
    messages.push({ side: last && last.side === "them" ? "me" : "them", text: "" });
    renderEditor(); renderThread();
    const inputs = editor.querySelectorAll("input");
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  $("#ig-theme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]"); if (!b) return;
    theme = b.dataset.theme;
    $("#ig-theme").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    capture.setAttribute("data-theme", theme);
  });

  bindAvatar($("#ig-avatar-input"), $("#ig-avatar"), () => { $("#ig-avatar-name").textContent = "photo added ✓"; });
  window.FauxExport.bindButton($("#ig-generate"), () => capture, () => ({ filename: "fake-instagram-dm.png", scale: 3, shareTitle: "Fake Instagram DM", shareText: "Made with fauxpost.vercel.app" }));

  syncUser();
  renderEditor();
  refit = fitPreview($(".fx-stage"), $("#ig-scaler"), capture);
  renderThread();
})();
