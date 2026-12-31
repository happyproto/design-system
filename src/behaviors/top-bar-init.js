(() => {
  const apply = () => {
    const signedIn = document.cookie.split(/;\s*/).includes("hp_signed_in=1");
    for (const label of document.querySelectorAll("[data-hv-account]")) label.textContent = signedIn ? "Dashboard" : "Log in";
    for (const bar of document.querySelectorAll("[data-hv-top-bar]:not([data-menu])")) bar.dataset.menu = "closed";
  };
  apply();
  const flag = "happyui:top-bar";
  if (window[flag]) return;
  window[flag] = true;
  document.addEventListener("astro:after-swap", apply);
  addEventListener("pageshow", (event) => {
    if (event.persisted) apply();
  });
})();
