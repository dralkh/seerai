/* global document, window, Zotero */
document.addEventListener(
  "load",
  (event) => {
    const settings = event.target;
    if (settings?.id !== "seerai-ai-settings") return;

    for (const link of settings.querySelectorAll(".seerai-external-link")) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        Zotero.launchURL(link.href);
      });
    }
    const ready = Zotero.__addonInstance__.hooks.onPrefsEvent("load", {
      window,
    });
    event.waitUntil?.(ready);
  },
  true,
);
