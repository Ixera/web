/* Langue du visiteur : la page du blogue lue (français ou anglais) devient sa langue pour le reste du site.
   Sur une page anglaise, les liens vers l'accueil et Écosystème gardent l'anglais (?lang=en). */
(function () {
  const lang = /^en/i.test(document.documentElement.lang || "") ? "en" : "fr";
  try { localStorage.setItem("ixera-language", lang); } catch (e) {}
  if (lang !== "en") return;
  document.querySelectorAll("a[href]").forEach((a) => {
    let u;
    try { u = new URL(a.getAttribute("href"), window.location.href); } catch (e) { return; }
    if (u.origin !== window.location.origin) return;
    if (!/(^|\/)(index\.html|ecosysteme\.html|investisseurs)?$/.test(u.pathname) || /\/blogue\//.test(u.pathname)) return;
    u.searchParams.set("lang", "en");
    a.setAttribute("href", u.pathname + u.search + u.hash);
  });
})();

/* En-tête des pages du blogue : les trois parcours, en menu déroulant sur téléphone (repris de script.js) */
// ===== En-tête sur téléphone : un seul onglet déroulant (Entreprises, Investisseurs, Écosystème) =====
// Le bouton affiche le profil actif; un toucher ouvre les trois choix. Chaque choix déclenche l’onglet d’origine.
(function () {
  const sw = document.querySelector(".site-header .aud-switch");
  if (!sw) return;
  const tabs = Array.from(sw.querySelectorAll(".aud-tab"));
  if (!tabs.length) return;
  const tog = document.createElement("button");
  tog.type = "button";
  tog.className = "aud-toggle";
  tog.setAttribute("aria-haspopup", "true");
  tog.setAttribute("aria-expanded", "false");
  const label = document.createElement("span");
  tog.appendChild(label);
  const menu = document.createElement("div");
  menu.className = "aud-menu";
  menu.hidden = true;
  const items = tabs.map((t) => {
    const it = document.createElement("button");
    it.type = "button";
    it.className = "aud-menu-item";
    it.addEventListener("click", () => { close(); t.click(); });
    menu.appendChild(it);
    return it;
  });
  sw.appendChild(tog);
  sw.appendChild(menu);
  function refresh() {
    const act = tabs.find((t) => t.classList.contains("is-active")) || tabs[0];
    label.textContent = act.textContent.trim();
    items.forEach((it, i) => { it.textContent = tabs[i].textContent.trim(); it.classList.toggle("is-on", tabs[i] === act); });
  }
  function close() { menu.hidden = true; tog.setAttribute("aria-expanded", "false"); }
  tog.addEventListener("click", (e) => {
    e.stopPropagation();
    refresh();
    const opening = menu.hidden;
    menu.hidden = !opening;
    tog.setAttribute("aria-expanded", String(opening));
  });
  document.addEventListener("click", (e) => { if (!sw.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  const mo = new MutationObserver(refresh);
  tabs.forEach((t) => mo.observe(t, { attributes: true, attributeFilter: ["class"], childList: true, characterData: true, subtree: true }));
  refresh();
})();
