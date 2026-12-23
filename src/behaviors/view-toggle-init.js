(() => {
  const apply = () => {
    let waiting = false;
    for (const toggle of document.querySelectorAll("[data-hv-view-toggle]")) {
      let view = null;
      try {
        view = localStorage.getItem(`hv.view.${toggle.dataset.hvViewToggle}`);
      } catch {}
      if (view !== "list" && view !== "table") continue;
      toggle.dataset.view = view;
      const name = toggle.getAttribute(view === "table" ? "data-label-table" : "data-label-list");
      if (name) {
        toggle.setAttribute("aria-label", name);
        toggle.dataset.tooltip = name;
      }
      const target = document.getElementById(toggle.getAttribute("aria-controls") || "");
      if (target) target.dataset.view = view;
      else waiting = true;
    }
    return waiting;
  };
  // The list usually comes after its toggle: watch for it until the page has parsed.
  if (apply() && document.readyState === "loading" && !document.hvViewWatch) {
    const watch = new MutationObserver(() => {
      if (!apply()) watch.disconnect();
    });
    document.hvViewWatch = watch;
    watch.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => watch.disconnect(), { once: true });
  }
  const flag = "happyui:view-toggle";
  if (window[flag]) return;
  window[flag] = true;
  document.addEventListener("astro:after-swap", apply);
})();
