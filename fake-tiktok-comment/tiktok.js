/* Fake TikTok comment — live state -> DOM, then FauxExport. */
(function () {
  "use strict";
  const { $, richText, formatCount, initials, bindAvatar, fitPreview } = window.FX;

  const capture = $("#capture");
  const inputs = {
    user: $("#tk-user-input"), verified: $("#tk-verified-input"),
    text: $("#tk-text-input"), time: $("#tk-time-input"),
    likes: $("#tk-likes-input"), liked: $("#tk-liked-input"),
  };
  let theme = "dark";

  function render() {
    const user = inputs.user.value.trim() || "username";
    $("#tk-user").textContent = user;
    $("#tk-ava-fallback").textContent = initials(user);
    $("#tk-verified").classList.toggle("on", inputs.verified.checked);
    $("#tk-text").innerHTML = richText(inputs.text.value);
    $("#tk-time").textContent = inputs.time.value.trim();
    $("#tk-likes").textContent = formatCount(inputs.likes.value);
    $("#tk-like").classList.toggle("liked", inputs.liked.checked);
    capture.setAttribute("data-theme", theme);
  }

  Object.values(inputs).forEach((el) => { el.addEventListener("input", render); el.addEventListener("change", render); });
  bindAvatar($("#tk-avatar-input"), $("#tk-avatar"), () => { $("#tk-avatar-name").textContent = "photo added ✓"; });

  $("#tk-theme").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]"); if (!b) return;
    theme = b.dataset.theme;
    $("#tk-theme").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  });

  window.FauxExport.bindButton($("#tk-generate"), () => capture, () => ({ filename: "fake-tiktok-comment.png", scale: 3, shareTitle: "Fake TikTok Comment", shareText: "Made with fauxpost.vercel.app" }));

  render();
  fitPreview($(".fx-stage"), $("#tk-scaler"), capture);
})();
