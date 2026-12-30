type Theme = "light" | "dark";

export function getTheme(doc: Document): Theme {
  const theme = doc.documentElement?.getAttribute("theme");
  if (theme === "light" || theme === "dark") return theme;
  return doc.defaultView?.matchMedia("(prefers-color-scheme: dark)")?.matches
    ? "dark"
    : "light";
}

export function initThemeObserver(win: _ZoteroTypes.MainWindow) {
  const { document } = win;
  const updateBodyClass = () => {
    document.body?.classList.remove("light", "dark");
    document.body?.classList.add(getTheme(document));
  };
  const observer = new win.MutationObserver(updateBodyClass);
  observer.observe(document.documentElement, {
    attributeFilter: ["theme"],
  });
  updateBodyClass();
  return () => observer.disconnect();
}
