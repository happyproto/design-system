(() => {
  const apply = () => {
    for (const group of document.querySelectorAll("[data-hv-theme-switch]")) {
      let choice = null;
      try {
        choice = localStorage.getItem(group.dataset.key || "hv-theme");
      } catch {}
      const value = choice === "light" || choice === "dark" ? choice : "system";
      for (const radio of group.querySelectorAll('input[type="radio"]')) radio.checked = radio.value === value;
    }
  };
  apply();
  const flag = "happyui:theme-switch";
  if (window[flag]) return;
  window[flag] = true;
  document.addEventListener("astro:after-swap", apply);
})();
