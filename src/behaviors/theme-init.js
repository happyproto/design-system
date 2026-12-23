(() => {
  const key = document.currentScript?.dataset.key || "hv-theme";
  const flag = `happyui:theme:${key}`;
  if (window[flag]) return;
  window[flag] = true;
  const apply = () => {
    let theme = null;
    try {
      theme = localStorage.getItem(key);
    } catch {}
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
    else delete document.documentElement.dataset.theme;
  };
  apply();
  document.addEventListener("astro:after-swap", apply);
})();
