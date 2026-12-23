(() => {
  const flag = "happyui:shell";
  if (window[flag]) return;
  window[flag] = true;
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const apply = () => {
    for (const shell of document.querySelectorAll("[data-hv-shell]")) {
      if (read(shell.dataset.key || "hv.sidebar.hidden") === "1") shell.dataset.sidebar = "hidden";
    }
    for (const nav of document.querySelectorAll("[data-hv-nav]")) {
      let names = [];
      try {
        names = JSON.parse(read(nav.dataset.key || "hv-nav-collapsed") || "[]");
      } catch {}
      if (!Array.isArray(names)) continue;
      for (const button of nav.querySelectorAll("button[data-hv-nav-group]")) {
        if (!names.includes(button.dataset.hvNavGroup)) continue;
        button.setAttribute("aria-expanded", "false");
        const list = document.getElementById(button.getAttribute("aria-controls"));
        if (list) list.hidden = true;
      }
    }
  };
  apply();
  document.addEventListener("astro:after-swap", apply);
})();
