// Toujours revenir en haut de la page au chargement
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

const btn = document.getElementById("langToggle");

// Langue à l'ouverture, dans l'ordre : ?lang=, puis le choix déjà fait par le visiteur (bouton FR/EN ou blogue lu),
// puis la langue de son ordinateur ou de son téléphone (français si elle commence par « fr », sinon anglais).
// Les robots (Google, Bing, LinkedIn, etc.) voient toujours le français.
function getInitialLang() {
  const param = new URLSearchParams(window.location.search).get("lang");
  if (param === "en" || param === "fr") return param;
  let savedLanguage = null;
  try { savedLanguage = localStorage.getItem("ixera-language"); } catch (e) {}
  if (savedLanguage === "en" || savedLanguage === "fr") return savedLanguage;
  if (/bot|crawl|spider|slurp|facebookexternalhit|linkedin|embedly|preview/i.test(navigator.userAgent || "")) return "fr";
  const pref = (navigator.languages && navigator.languages[0]) || navigator.language || "fr";
  return /^fr/i.test(pref) ? "fr" : "en";
}

// Texte affiché tel qu'écrit : continuité managériale traitée comme nom commun, sans MC ni TM.
// « | » dans un titre : coupure de ligne sur téléphone seulement (sur ordinateur, un simple espace).
function appendWithBreaks(el, text) {
  text.split("|").forEach((part, k) => {
    if (k) {
      el.appendChild(document.createTextNode(" "));
      const br = document.createElement("br");
      br.className = "mbr";
      el.appendChild(br);
    }
    el.appendChild(document.createTextNode(part));
  });
}

function renderText(el, text) {
  const t = text == null ? "" : text;
  // Titre en deux tons (haut de page) : première ligne légère et grise, la suite en gras
  if (el.hasAttribute("data-two-tone")) {
    const i = t.indexOf("\n");
    if (i >= 0) {
      el.textContent = "";
      const light = document.createElement("span");
      light.className = "title-light";
      appendWithBreaks(light, t.slice(0, i));
      el.appendChild(light);
      const rest = t.slice(i + 1);
      const m = el.hasAttribute("data-dot") ? rest.match(/^([\s\S]*?)(…|\.|\?)\s*$/) : null;
      appendWithBreaks(el, m ? m[1] : rest);
      if (m) {
        const dot = document.createElement("span");
        dot.className = "brand-dot";
        dot.textContent = m[2];
        el.appendChild(dot);
      }
      return;
    }
  }
  // Touche de marque : le point final (ou le point d’interrogation) des grands titres est rouge
  if (el.hasAttribute("data-dot")) {
    const m = t.match(/^([\s\S]*?)(…|\.|\?)\s*$/);
    if (m) {
      el.textContent = "";
      appendWithBreaks(el, m[1]);
      const dot = document.createElement("span");
      dot.className = "brand-dot";
      dot.textContent = m[2];
      el.appendChild(dot);
      return;
    }
  }
  if (t.indexOf("|") >= 0) { el.textContent = ""; appendWithBreaks(el, t); return; }
  el.textContent = t;
}

function setLang(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-fr]").forEach((el) => {
    renderText(el, el.dataset[lang]);
  });
  // Liens qui changent selon la langue (ex. articles du blogue en anglais)
  document.querySelectorAll("[data-href-en]").forEach((el) => {
    if (!el.dataset.hrefFr) el.dataset.hrefFr = el.getAttribute("href");
    el.setAttribute("href", lang === "en" ? el.dataset.hrefEn : el.dataset.hrefFr);
  });
  if (btn) {
    btn.textContent = lang === "fr" ? "EN" : "FR";
  }
  // Une page qui a son propre titre (ex. Écosystème) le garde
  const ownTitle = document.body && document.body.dataset.titleFr;
  document.title = ownTitle
    ? (lang === "fr" ? document.body.dataset.titleFr : document.body.dataset.titleEn)
    : lang === "fr"
      ? "Ixera | Recrutement de cadres et continuité managériale, Montréal"
      : "Ixera | Executive recruitment and leadership continuity, Montréal";
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && !ownTitle) {
    metaDescription.setAttribute(
      "content",
      lang === "fr"
        ? "Votre stratégie dépend de quelques postes clés. Ixera vous aide à anticiper, du recrutement de dirigeants à la continuité de votre équipe de direction."
        : "Your strategy depends on a few key roles. Ixera helps you anticipate, from executive recruitment to the continuity of your leadership team."
    );
  }
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute(
      "content",
      lang === "fr"
        ? "Ixera | Continuité managériale"
        : "Ixera | Leadership continuity"
    );
  }
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) {
    ogDescription.setAttribute(
      "content",
      lang === "fr"
        ? "Recruter les bons dirigeants. Réduire le risque managérial. Préparer les décisions avant l’urgence."
        : "Recruit the right executives. Reduce leadership risk. Prepare decisions before urgency."
    );
  }
  localStorage.setItem("ixera-language", lang);
  if (typeof sizeAboutPortrait === "function") sizeAboutPortrait();
  if (typeof reserveHeroHeight === "function") reserveHeroHeight();
  if (typeof renderHeroDots === "function") renderHeroDots();
  if (typeof fitServicesTitle === "function") fitServicesTitle();
}

// Titre de la section Services : sur ordinateur, chaque phrase tient sur une ligne.
// Si la première phrase dépasse la colonne, le titre rapetisse juste assez (police du lecteur mesurée sur place).
function fitServicesTitle() {
  const t = document.querySelector(".services-title");
  if (!t) return;
  t.style.fontSize = "";
  t.classList.remove("is-wrapping");
  const light = t.querySelector(".title-light");
  if (!light || !window.matchMedia("(min-width: 900px)").matches) return;
  const base = parseFloat(getComputedStyle(t).fontSize);
  const need = Math.max(light.scrollWidth, t.scrollWidth), have = t.clientWidth;
  if (!base || need <= have) return;
  const size = Math.floor(base * (have / need) * 0.99 * 2) / 2;
  // Même taille que les autres titres de section : on rapetisse d’au plus 5 %, sinon la phrase passe à la ligne
  if (size < base * 0.95) t.classList.add("is-wrapping");
  else t.style.fontSize = size + "px";
}
window.addEventListener("resize", fitServicesTitle);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitServicesTitle);

setLang(getInitialLang());

// À propos : la photo (entière, proportions intactes) prend la hauteur du bloc de texte
function sizeAboutPortrait() {
  const copy = document.querySelector(".about-copy");
  const img = document.querySelector(".about-portrait");
  const founder = document.querySelector(".about-founder");
  if (!copy || !img || !founder) return;
  if (window.matchMedia("(max-width:980px)").matches) {
    img.style.height = "";
    founder.style.width = "";
    return;
  }
  // Du haut du premier paragraphe au bas du dernier (le bouton est exclu)
  const paras = copy.querySelectorAll("p");
  if (!paras.length) return;
  const top = paras[0].getBoundingClientRect().top;
  const bottom = paras[paras.length - 1].getBoundingClientRect().bottom;
  const h = Math.round(bottom - top);
  img.style.height = h + "px";
  // La légende (nom, titre) ne dépasse jamais la largeur de la photo
  const name = founder.querySelector(".about-founder-name");
  if (img.naturalWidth && img.naturalHeight) {
    const w = Math.round(h * img.naturalWidth / img.naturalHeight);
    founder.style.width = w + "px";
    // Le nom reste sur une ligne : on réduit sa taille juste assez pour tenir dans la photo
    if (name) {
      name.style.fontSize = "";
      const needed = name.scrollWidth;
      if (needed > w) {
        const fs = parseFloat(getComputedStyle(name).fontSize);
        name.style.fontSize = Math.max(10, Math.floor(fs * (w - 2) / needed * 10) / 10) + "px";
      }
    }
  } else {
    founder.style.width = "";
    if (name) name.style.fontSize = "";
  }
}
window.addEventListener("load", sizeAboutPortrait);
window.addEventListener("resize", sizeAboutPortrait);
(function () {
  const img = document.querySelector(".about-portrait");
  if (img) img.addEventListener("load", sizeAboutPortrait);
})();
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(sizeAboutPortrait);
}

if (btn) {
  btn.addEventListener("click", () => {
    const currentLang = document.documentElement.lang === "fr" ? "en" : "fr";
    setLang(currentLang);
  });
}

document.querySelectorAll(".hero-toggle").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const panelId = toggle.getAttribute("aria-controls");
    const panel = document.getElementById(panelId);
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    document.querySelectorAll(".hero-toggle").forEach((item) => {
      item.setAttribute("aria-expanded", "false");
    });
    document.querySelectorAll(".hero-panel").forEach((item) => {
      item.hidden = true;
    });
    if (!isOpen && panel) {
      toggle.setAttribute("aria-expanded", "true");
      panel.hidden = false;
    }
  });
});

// Approche : un clic sur n'importe quel « + » ouvre ou ferme les quatre cartes ensemble (toutes fermées au chargement)
const approachToggles = document.querySelectorAll(".approach-toggle");
approachToggles.forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    // Ordinateur : les quatre boîtes s’ouvrent ensemble (elles sont côte à côte).
    // Téléphone et tablette (une boîte par rangée) : chaque + n’ouvre que sa boîte.
    const together = window.matchMedia("(min-width: 981px)").matches;
    approachToggles.forEach((item) => {
      if (!together && item !== toggle) return;
      const detail = item.closest(".approach-step").querySelector(".approach-detail");
      item.setAttribute("aria-expanded", String(open));
      if (detail) detail.hidden = !open;
    });
  });
});

// ===== CARROUSELS : BALAYAGE COMMUN =====
// Un seul mécanisme pour tous les carrousels du site : doigt (téléphone, tablette) et souris (ordinateur).
// Un geste surtout horizontal prend la main; un geste vertical laisse défiler la page (touch-action: pan-y).
// h.onStart() au début du glissement, h.onMove(dx) pendant, h.onEnd(dx, vitesse) au relâchement (dx = 0 si annulé).
function attachSwipe(el, h) {
  if (!el || !window.PointerEvent) return;
  el.classList.add("swipe-zone");
  let id = null, x0 = 0, y0 = 0, lastX = 0, lastT = 0, vx = 0, dragging = false;
  const reset = () => { id = null; dragging = false; el.classList.remove("is-dragging"); };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    id = e.pointerId; x0 = lastX = e.clientX; y0 = e.clientY; lastT = performance.now(); vx = 0; dragging = false;
    if (e.pointerType === "mouse") e.preventDefault(); // la souris glisse le carrousel au lieu de sélectionner le texte
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { reset(); return; } // défilement vertical
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      dragging = true;
      el.classList.add("is-dragging");
      try { el.setPointerCapture(id); } catch (_) {}
      if (h.onStart) h.onStart();
    }
    const now = performance.now();
    if (now > lastT) vx = (e.clientX - lastX) / (now - lastT);
    lastX = e.clientX; lastT = now;
    if (h.onMove) h.onMove(dx);
  });
  const end = (e, cancel) => {
    if (e.pointerId !== id) return;
    const was = dragging, dx = e.clientX - x0;
    reset();
    if (!was) return;
    // Un glissement n'est pas un clic
    const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    el.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
    if (h.onEnd) h.onEnd(cancel ? 0 : dx, cancel ? 0 : vx);
  };
  el.addEventListener("pointerup", (e) => end(e, false));
  el.addEventListener("pointercancel", (e) => end(e, true));
  el.addEventListener("dragstart", (e) => e.preventDefault());
}

// Carrousel de messages : le texte suit le geste, puis glisse vers le message voisin ou revient en place.
// go(dir) affiche le message suivant (1) ou précédent (-1). hooks.onStart / hooks.onCancel : pause et reprise.
function swipeMessages(zone, els, go, hooks) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  hooks = hooks || {};
  const set = (x, o, t) => els.forEach((e) => {
    e.style.transition = t || "none";
    e.style.transform = x ? "translateX(" + x + "px)" : "";
    e.style.opacity = o == null ? "" : String(o);
  });
  attachSwipe(zone, {
    onStart: () => { if (hooks.onStart) hooks.onStart(); },
    onMove: (dx) => { if (!reduce) set(dx * 0.5, Math.max(0.3, 1 - Math.abs(dx) / 400)); },
    onEnd: (dx, vx) => {
      const w = zone.getBoundingClientRect().width || 300;
      const swipe = Math.abs(dx) > Math.min(80, w * 0.18) || (Math.abs(dx) > 30 && Math.abs(vx) > 0.4);
      if (!swipe) {
        set(0, null, reduce ? "none" : "transform .25s ease, opacity .25s ease");
        setTimeout(() => set(0, null), 270);
        if (hooks.onCancel) hooks.onCancel();
        return;
      }
      const dir = dx < 0 ? 1 : -1;
      if (reduce) { set(0, null); go(dir); return; }
      set(-dir * 60, 0, "transform .2s ease-in, opacity .2s ease-in");
      setTimeout(() => {
        go(dir);
        set(dir * 60, 0);
        void els[0].offsetWidth;
        set(0, 1, "transform .32s ease-out, opacity .32s ease-out");
        setTimeout(() => set(0, null), 340);
      }, 200);
    },
  });
}

// Variantes du hero selon le rôle choisi (FR + EN)
// Chaque profil alterne entre quatre messages (fondu). Les traits sous le texte
// laissent le lecteur choisir : dès qu’il s’en sert, l’alternance automatique s’arrête.
var heroVariants = {
  // Messages par profil (quatre pour Entreprises, quatre pour Investisseurs), plus le message des Fêtes en saison.
  // puis anticipation et passage du recrutement réactif au management stratégique.
  // Titres et phrases sur deux lignes sur ordinateur, coupées au sens (\n).
  // « | » : coupure sur téléphone seulement (titre sur quatre lignes, phrase sur trois).
  pdg: {
    messages: [
      {
        titleFr: "Du recrutement|réactif\nau management|stratégique.",
        titleEn: "From reactive|recruiting\nto strategic|management.",
        leadFr: "Nous anticipons les risques\n|et préparons vos options|avant l’urgence.",
        leadEn: "We anticipate risks|and develop your options\n|before the need becomes urgent."
      },
      {
        titleFr: "Le risque|managérial\nest un enjeu|de gouvernance.",
        titleEn: "Leadership|risk\nis a governance|issue.",
        leadFr: "Nous aidons le PDG à anticiper|ses décisions\net le conseil|à surveiller le risque managérial.",
        leadEn: "We help CEOs plan|leadership decisions\nand boards|oversee leadership risk."
      },
      {
        titleFr: "Votre stratégie|et votre équipe\ndoivent évoluer|ensemble.",
        titleEn: "Your strategy|and your team\nmust evolve|together.",
        leadFr: "Nous bâtissons l’équipe de direction\n|dont vous avez besoin,|aujourd’hui et demain.",
        leadEn: "We build the leadership team\n|you need today|and in the years ahead."
      },
      {
        titleFr: "Connaître le marché|des dirigeants\nest un avantage|stratégique.",
        titleEn: "Knowing the executive|talent market\nis a strategic|advantage.",
        leadFr: "Nous suivons son évolution|en continu\npour éclairer|vos décisions de management.",
        leadEn: "We monitor it|continuously\nto inform|your leadership decisions."
      }
    ]
  },
  invest: {
    messages: [
      {
        titleFr: "Chaque|investissement\nrepose sur|une équipe.",
        titleEn: "Every|investment\ndepends on|a team.",
        leadFr: "Nous bâtissons les équipes|de direction\nqui porteront|votre plan de création de valeur.",
        leadEn: "We build the leadership teams\n|that will deliver|your value creation plan."
      },
      {
        titleFr: "Dans un plan|d’investissement,\nchaque mois|compte.",
        titleEn: "In an|investment plan,\nevery month|counts.",
        leadFr: "Nous anticipons les besoins|managériaux\npour avoir les|bonnes capacités au bon moment.",
        leadEn: "We anticipate leadership needs\n|so the right capabilities|are in place when needed."
      },
      {
        titleFr: "Le risque|managérial\nse gère dans|le temps.",
        titleEn: "Leadership|risk\nis managed|over time.",
        leadFr: "Nous identifions les vulnérabilités|managériales\nà l’échelle de votre|portefeuille d’investissement.",
        leadEn: "We identify|leadership vulnerabilities\nacross|your investment portfolio."
      },
      {
        titleFr: "Du recrutement|réactif\nau management|stratégique.",
        titleEn: "From reactive|recruiting\nto strategic|management.",
        leadFr: "Intégrez la gestion|des équipes de direction\n|à votre stratégie d’investissement.",
        leadEn: "Integrate leadership team|management\ninto your|investment strategy."
      }
    ]
  }
};

// ===== Temps des Fêtes : actif jusqu’au 6 janvier 2027 inclus, puis disparaît tout seul =====
// Test : ?fetes=1 pour forcer, ?fetes=0 pour couper.
var IXERA_FETES = (function () {
  const q = new URLSearchParams(window.location.search).get("fetes");
  if (q === "1") return true;
  if (q === "0") return false;
  return new Date() < new Date(2027, 0, 7);
})();
if (IXERA_FETES) {
  document.documentElement.classList.add("fetes");
  const voeux = {
    titleFr: "Les bonnes|équipes\nfont les bonnes|années.",
    titleEn: "Great|teams\nmake for great|years.",
    leadFr: "Merci pour 2026. Joyeuses Fêtes.\n|Au plaisir de bâtir la suite|ensemble en 2027.",
    leadEn: "Thank you for 2026. Happy holidays.\n|Here’s to building what’s next|together in 2027."
  };
  heroVariants.pdg.messages.unshift(voeux);
  // Le premier message affiché au chargement est celui des Fêtes
  const t0 = document.getElementById("heroTitle"), l0 = document.getElementById("heroLead");
  if (t0) { t0.setAttribute("data-fr", voeux.titleFr); t0.setAttribute("data-en", voeux.titleEn); }
  if (l0) { l0.setAttribute("data-fr", voeux.leadFr); l0.setAttribute("data-en", voeux.leadEn); }
  const en0 = document.documentElement.lang === "en";
  if (t0) renderText(t0, en0 ? voeux.titleEn : voeux.titleFr);
  if (l0) renderText(l0, en0 ? voeux.leadEn : voeux.leadFr);
}

const HERO_ROTATE_MS = 6000;  // durée d’affichage de chaque message
const HERO_FADE_MS = 450;      // durée du fondu (doit suivre styles.css)
var heroTimer = null;
var heroIndex = 0;
var heroRole = "pdg";
var heroManual = false;        // le lecteur a pris le contrôle : plus d’alternance automatique

function heroEls() {
  return {
    title: document.getElementById("heroTitle"),
    lead: document.getElementById("heroLead")
  };
}

// Écrit un message dans les attributs data-fr / data-en, puis réaffiche dans la langue courante
function writeHeroMessage(m) {
  const { title, lead } = heroEls();
  if (title) { title.dataset.fr = m.titleFr; title.dataset.en = m.titleEn; }
  if (lead) { lead.dataset.fr = m.leadFr; lead.dataset.en = m.leadEn; }
  setLang(document.documentElement.lang === "en" ? "en" : "fr");
}

// Nombre de lignes réellement affichées par un élément de texte
function heroLineCount(el) {
  // Seulement les boîtes de texte (pas celles des éléments, dont la hauteur varie selon la police),
  // et deux boîtes sont sur la même ligne si leurs centres sont à moins d’une demi-hauteur.
  const mids = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    if (!node.textContent.trim()) continue;
    r.selectNodeContents(node);
    Array.prototype.forEach.call(r.getClientRects(), (x) => {
      if (x.width < 2) return;
      const mid = x.top + x.height / 2;
      if (!mids.some((y) => Math.abs(y - mid) < x.height / 2)) mids.push(mid);
    });
  }
  return mids.length;
}

// Ajuste la taille d’un texte du hero pour que tous les messages prennent le même nombre de lignes.
// La police vient de l’ordinateur du lecteur (Aptos, Segoe UI, San Francisco…) : sa largeur varie,
// donc on mesure sur place plutôt que de se fier à un nombre de caractères.
// Ordinateur : « lines » lignes au plus. Partout : le moins d’écart possible entre le message le plus long
// et le plus court, en gardant la plus grande taille qui y arrive.
// Limites : jamais sous « floor » (part de la taille d’origine) ni sous « minPx ».
function fitHeroText(el, texts, opts) {
  el.style.fontSize = "";
  const base = parseFloat(getComputedStyle(el).fontSize);
  if (!base || !texts.length) return;
  const desktop = window.matchMedia("(min-width: 981px)").matches;
  const lines = opts.lines || 2;
  const step = opts.step || 1;
  const limit = Math.max(base * opts.floor, opts.minPx || 0);
  const measure = () => {
    let max = 0, min = Infinity;
    texts.forEach((t) => {
      renderText(el, t);
      const n = heroLineCount(el);
      max = Math.max(max, n);
      min = Math.min(min, n);
    });
    return [(desktop || opts.strict) && max > lines ? 1 : 0, opts.equalize === false ? 0 : max - min];
  };
  let best = measure(), bestSize = null;
  if (best[0] === 0 && best[1] === 0) return; // déjà bon à la taille d’origine
  for (let size = Math.floor(base) - step; size >= limit; size -= step) {
    el.style.fontSize = size + "px";
    const score = measure();
    if (score[0] < best[0] || (score[0] === best[0] && score[1] < best[1])) {
      best = score;
      bestSize = size;
      if (score[0] === 0 && score[1] === 0) break;
    }
  }
  el.style.fontSize = bestSize === null ? "" : bestSize + "px";
}

// Ordinateur : la phrase sous le titre occupe deux lignes, coupées au sens dans les textes (\n).
// Ici, une seule règle à faire respecter : aucune ligne plus large que son titre.
// Si une phrase dépasse, on réduit un peu la taille de toutes (jusqu’à 85 %), pour garder la même partout.
function fitHeroLead(title, lead, messages, lang) {
  lead.style.fontSize = "";
  lead.style.maxWidth = "none";
  const base = parseFloat(getComputedStyle(lead).fontSize);
  if (!base) return;
  const widestLine = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    let w = 0;
    Array.prototype.forEach.call(r.getClientRects(), (x) => { w = Math.max(w, x.width); });
    return w;
  };
  let ratio = 1;
  messages.forEach((m) => {
    renderText(title, lang === "en" ? m.titleEn : m.titleFr);
    renderText(lead, lang === "en" ? m.leadEn : m.leadFr);
    const tw = widestLine(title), lw = widestLine(lead);
    if (tw && lw) ratio = Math.min(ratio, tw / lw);
  });
  if (ratio < 1) {
    const size = Math.max(base * 0.85, Math.floor(base * ratio * 0.995 * 2) / 2);
    lead.style.fontSize = size + "px";
  }
}

var heroFitKey = "";

// Réserve, sur le bloc du message, la hauteur du plus long message du profil :
// les traits, les bulles et la carte noire ne bougent pas quand le message change.
function reserveHeroHeight(force) {
  if (typeof heroVariants === "undefined") return;
  const { title, lead } = heroEls();
  if (!title || !lead) return;
  const box = document.getElementById("heroMessage") || title.parentElement;
  if (!box) return;
  const v = heroVariants[heroRole] || heroVariants.pdg;
  const lang = document.documentElement.lang === "en" ? "en" : "fr";
  const keepT = title.innerHTML, keepL = lead.innerHTML;
  box.style.minHeight = "";

  // Refait seulement si la largeur, la langue, le profil ou la police ont changé (pas à chaque changement de message).
  // Ordinateur : les six messages ensemble, pour garder la même taille d’un profil à l’autre.
  // Téléphone : profil par profil, la colonne est trop étroite pour égaliser les six.
  const desktop = window.matchMedia("(min-width: 981px)").matches;
  const key = window.innerWidth + "|" + lang + "|" + (desktop ? "" : heroRole);
  if (force || key !== heroFitKey) {
    heroFitKey = key;
    const set = desktop ? heroVariants.pdg.messages.concat(heroVariants.invest.messages) : v.messages;
    const all = heroVariants.pdg.messages.concat(heroVariants.invest.messages);
    // Titre : ordinateur et tablette, deux lignes. Téléphone (moins de 600 px), quatre lignes coupées à la main (« | »).
    // Une seule taille pour les six titres; elle baisse seulement si une ligne ne tient pas dans la largeur.
    const narrow = window.matchMedia("(max-width: 599px)").matches;
    fitHeroText(title, all.map((m) => (lang === "en" ? m.titleEn : m.titleFr)), { floor: 0.8, lines: narrow ? 4 : 2, strict: true, equalize: false });
    if (desktop) fitHeroLead(title, lead, set, lang);
    else {
      lead.style.maxWidth = "";
      // Téléphone : trois lignes coupées à la main, une seule taille pour les six phrases. Tablette : même nombre de lignes.
      if (narrow) fitHeroText(lead, all.map((m) => (lang === "en" ? m.leadEn : m.leadFr)), { floor: 0.88, lines: 3, strict: true, equalize: false });
      else fitHeroText(lead, set.map((m) => (lang === "en" ? m.leadEn : m.leadFr)), { floor: 0.88 });
    }
  }

  let max = 0;
  v.messages.forEach((m) => {
    renderText(title, lang === "en" ? m.titleEn : m.titleFr);
    renderText(lead, lang === "en" ? m.leadEn : m.leadFr);
    max = Math.max(max, box.offsetHeight);
  });
  title.innerHTML = keepT;
  lead.innerHTML = keepL;
  if (v.messages.length > 1) box.style.minHeight = max + "px";
}

// Traits sous le message : un par message, le trait actif est foncé
function renderHeroDots(active) {
  const box = document.getElementById("heroDots");
  if (!box || typeof heroVariants === "undefined") return;
  const v = heroVariants[heroRole] || heroVariants.pdg;
  const n = v.messages.length;
  const en = document.documentElement.lang === "en";
  const current = typeof active === "number" ? active : heroIndex;
  box.hidden = n < 2;
  box.setAttribute("aria-label", en ? "Opening messages" : "Messages d’accueil");
  if (box.children.length !== n) {
    box.textContent = "";
    for (let i = 0; i < n; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hero-dot";
      b.addEventListener("click", () => showHeroMessage(i, true));
      box.appendChild(b);
    }
  }
  Array.prototype.forEach.call(box.children, (b, i) => {
    const on = i === current;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-current", on ? "true" : "false");
    b.setAttribute("aria-label", "Message " + (i + 1) + (en ? " of " : " de ") + n);
  });
}

function stopHeroRotation() {
  if (heroTimer) { clearTimeout(heroTimer); heroTimer = null; }
  const { title, lead } = heroEls();
  if (title) title.classList.remove("is-fading");
  if (lead) lead.classList.remove("is-fading");
}

// Affiche le message demandé (fondu). manual = le lecteur a cliqué ou glissé : l’alternance s’arrête.
function showHeroMessage(index, manual) {
  const v = heroVariants[heroRole];
  if (!v) return;
  const n = v.messages.length;
  const target = ((index % n) + n) % n;
  if (manual) heroManual = true;
  stopHeroRotation();
  renderHeroDots(target);
  if (target === heroIndex) { scheduleHeroRotation(); return; }
  const { title, lead } = heroEls();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const swap = () => {
    heroIndex = target;
    writeHeroMessage(v.messages[heroIndex]);
    if (title) title.classList.remove("is-fading");
    if (lead) lead.classList.remove("is-fading");
    scheduleHeroRotation();
  };
  if (reduce || !title || !lead) { swap(); return; }
  title.classList.add("is-fading");
  lead.classList.add("is-fading");
  heroTimer = setTimeout(swap, HERO_FADE_MS);
}

// Comme dans À propos : le premier message (le principal) reste plus longtemps; si le lecteur
// prend la main, l’alternance fait une pause de 15 secondes, puis repart toute seule.
function scheduleHeroRotation() {
  const v = heroVariants[heroRole];
  if (!v || v.messages.length < 2) return;
  if (heroTimer) clearTimeout(heroTimer);
  const wait = heroManual ? 15000 : (heroIndex === 0 ? 6500 : HERO_ROTATE_MS);
  heroManual = false;
  heroTimer = setTimeout(() => showHeroMessage(heroIndex + 1, false), wait);
}

// Glissement : le message change tout de suite (l'animation de glissement remplace le fondu).
// Le lecteur a pris la main : l'alternance automatique s'arrête, comme avec les traits.
function jumpHeroMessage(index) {
  const v = heroVariants[heroRole];
  if (!v) return;
  const n = v.messages.length;
  heroManual = true;
  stopHeroRotation();
  heroIndex = ((index % n) + n) % n;
  renderHeroDots(heroIndex);
  writeHeroMessage(v.messages[heroIndex]);
  scheduleHeroRotation();
}

// Contrôle du lecteur : flèches du clavier sur les traits, glissement du doigt sur le message
(function () {
  const dots = document.getElementById("heroDots");
  if (dots) {
    dots.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const n = dots.children.length;
      const next = (heroIndex + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
      showHeroMessage(next, true);
      if (dots.children[next]) dots.children[next].focus();
    });
  }
  // Glissement du doigt ou de la souris sur le message (mécanisme commun des carrousels)
  const msg = document.getElementById("heroMessage");
  if (!msg) return;
  const { title, lead } = heroEls();
  swipeMessages(msg, [title, lead].filter(Boolean), (dir) => jumpHeroMessage(heroIndex + dir), {
    onStart: stopHeroRotation,
    onCancel: scheduleHeroRotation,
  });
})();

// Textes qui varient selon le profil ailleurs dans la page (carte noire, Services).
// Chaque élément porte data-fr-pdg / data-en-pdg et data-fr-invest / data-en-invest.
function applyRoleVariants(role) {
  document.querySelectorAll("[data-fr-pdg]").forEach((el) => {
    let fr = el.getAttribute("data-fr-" + role);
    let en = el.getAttribute("data-en-" + role);
    if (fr === null) fr = el.getAttribute("data-fr-pdg");
    if (en === null) en = el.getAttribute("data-en-pdg");
    if (fr !== null) el.setAttribute("data-fr", fr);
    if (en !== null) el.setAttribute("data-en", en);
  });
}

function applyRole(role) {
  stopHeroRotation();
  heroRole = role in heroVariants ? role : "pdg";
  heroIndex = 0;
  const v = heroVariants[heroRole];
  applyRoleVariants(heroRole);
  writeHeroMessage(v.messages[0]);
  renderHeroDots();
  reserveHeroHeight();
  scheduleHeroRotation();
}

// Haut de page, comme À propos : pendant que la page défile et que le message est visible, les messages défilent très vite;
// quand la page s’arrête, on reste sur le message en cours et l’alternance normale reprend.
(function () {
  const { title, lead } = heroEls();
  if (!title || !lead) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const FLASH_MS = 130;
  let flashing = 0, stopTimer = 0, k = 0;
  const en = () => document.documentElement.lang === "en";
  const visible = () => { const r = title.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
  const flashTo = (n) => {
    const v = heroVariants[heroRole];
    const m = v.messages[n];
    title.dataset.fr = m.titleFr; title.dataset.en = m.titleEn;
    lead.dataset.fr = m.leadFr; lead.dataset.en = m.leadEn;
    renderText(title, en() ? m.titleEn : m.titleFr);
    renderText(lead, en() ? m.leadEn : m.leadFr);
    renderHeroDots(n);
  };
  const stopFlash = () => {
    clearInterval(flashing); flashing = 0;
    document.documentElement.classList.remove("hero-flashing");
    const v = heroVariants[heroRole];
    heroIndex = Math.min(k, v.messages.length - 1); // on s’arrête sur le message en cours
    writeHeroMessage(v.messages[heroIndex]);
    renderHeroDots(heroIndex);
    scheduleHeroRotation();
  };
  // Une fois la page immobile 1,2 seconde avec le haut de page à l’écran, les messages ne s’emballent plus :
  // ils défilent tranquillement. L’effet se réarme seulement quand le haut de page sort de l’écran.
  let locked = false, lockTimer = 0;
  window.addEventListener("scroll", () => {
    const v = heroVariants[heroRole];
    if (!v || v.messages.length < 2) return;
    if (visible()) {
      if (locked) return;
      clearTimeout(lockTimer);
      lockTimer = setTimeout(() => { if (visible()) locked = true; }, 1200);
      if (!flashing) {
        stopHeroRotation();
        document.documentElement.classList.add("hero-flashing");
        k = 1;
        flashTo(k);
        flashing = setInterval(() => { k = k >= v.messages.length - 1 ? 1 : k + 1; flashTo(k); }, FLASH_MS);
      }
      clearTimeout(stopTimer);
      stopTimer = setTimeout(stopFlash, 220);
    } else {
      locked = false; clearTimeout(lockTimer);
      if (flashing) { clearTimeout(stopTimer); stopFlash(); }
    }
  }, { passive: true });
})();

// Au chargement: message 1 du profil Direction & Gouvernance, puis alternance
window.addEventListener("load", () => {
  renderHeroDots();
  reserveHeroHeight(true);
  scheduleHeroRotation();
});
window.addEventListener("resize", reserveHeroHeight);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => reserveHeroHeight(true));

// Onglets de profil du hero
const roleTabs = document.querySelectorAll(".hero-role");

// Parcours Investisseurs : adresse propre /investisseurs. C'est la page d'accueil, servie à cette adresse par vercel.json.
// Hors du site en ligne (fichier ouvert sur un ordinateur), on garde l'ancienne forme ?role=invest.
const roleOnWeb = /^https?:$/.test(window.location.protocol);
function roleFromLocation() {
  if (/\/investisseurs\/?$/.test(window.location.pathname)) return "invest";
  if (new URLSearchParams(window.location.search).get("role") === "invest") return "invest";
  return "pdg";
}
function roleUrl(role) {
  const u = new URL(window.location.href);
  u.searchParams.delete("role");
  if (roleOnWeb) u.pathname = role === "invest" ? "/investisseurs" : "/";
  else if (role === "invest") u.searchParams.set("role", "invest");
  return u.pathname + u.search + u.hash;
}

function setActiveTab(role) {
  roleTabs.forEach((tab) => {
    const active = tab.getAttribute("data-role") === role;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-pressed", String(active));
  });
}

roleTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const role = tab.getAttribute("data-role");
    if (role) {
      applyRole(role);
      setActiveTab(role);
      localStorage.setItem("ixera-role", role);
      // L'adresse suit le choix : /investisseurs pour le parcours Investisseurs, / pour Entreprises.
      // Un rafraîchissement garde le parcours affiché, et chaque passage compte comme une page vue dans la mesure d'audience.
      try {
        const target = roleUrl(role);
        if (target !== location.pathname + location.search + location.hash) {
          if (roleOnWeb) history.pushState({ role: role }, "", target);
          else history.replaceState(null, "", target);
        }
      } catch (e) {}
      // Le choix est dans l'en-tête : si on est plus bas dans la page, on remonte pour voir le message changer.
      if (window.scrollY > 200) window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
});

// Arrivée directe sur /investisseurs (ou par un ancien lien ?role=invest) : le profil Investisseurs s'ouvre.
if (roleTabs.length && roleFromLocation() === "invest") {
  applyRole("invest");
  setActiveTab("invest");
  // Ancien lien : l'adresse devient /investisseurs, pour que la visite soit comptée au bon endroit
  try {
    if (roleOnWeb && !/\/investisseurs\/?$/.test(location.pathname)) history.replaceState(null, "", roleUrl("invest"));
  } catch (e) {}
}

// Bouton Précédent ou Suivant du navigateur : le parcours affiché suit l'adresse
window.addEventListener("popstate", () => {
  if (!roleTabs.length) return;
  const role = roleFromLocation();
  if (role !== heroRole) {
    applyRole(role);
    setActiveTab(role);
  }
});

// Au chargement, le hero affiche toujours le profil Conseil d'administration.
// Le choix cliqué reste mémorisé uniquement pour préremplir le formulaire de contact.

const distinctionOpen = document.getElementById("distinctionOpen");
const distinctionClose = document.getElementById("distinctionClose");
const distinctionOverlay = document.getElementById("distinctionOverlay");

if (distinctionOpen && distinctionOverlay) {
  distinctionOpen.addEventListener("click", () => {
    distinctionOverlay.hidden = false;
    document.body.style.overflow = "hidden";
  });

  function closeDistinction() {
    distinctionOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  if (distinctionClose) {
    distinctionClose.addEventListener("click", closeDistinction);
  }

  distinctionOverlay.addEventListener("click", (e) => {
    if (e.target === distinctionOverlay) {
      closeDistinction();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !distinctionOverlay.hidden) {
      closeDistinction();
    }
  });
}

// ===== BULLES DU HERO : trois fenêtres (postes clés, méthodologie, continuité) =====
(function () {
  const chips = document.querySelectorAll("[data-chip]");
  const overlays = document.querySelectorAll(".chip-overlay");
  if (!chips.length || !overlays.length) return;
  let lastChip = null;

  function closeChips(restoreFocus) {
    overlays.forEach((o) => { o.hidden = true; });
    document.body.style.overflow = "";
    if (restoreFocus && lastChip) lastChip.focus();
    lastChip = null;
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const overlay = document.getElementById("chip-" + chip.dataset.chip);
      if (!overlay) return;
      lastChip = chip;
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      const close = overlay.querySelector(".distinction-close");
      if (close) close.focus();
    });
  });

  overlays.forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      const closer = e.target.closest("[data-chip-close]");
      if (e.target === overlay) closeChips(true);
      // Un lien (ex. vers la section Approche) ferme la fenêtre sans ramener le focus sur la bulle
      else if (closer) closeChips(closer.tagName !== "A");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.querySelector(".chip-overlay:not([hidden])")) closeChips(true);
  });

  // Lien direct : ixera.ca/pratique (ou #pratique) ouvre la figure « Notre pratique » et son animation
  if (location.hash === "#pratique") {
    const chip = document.querySelector('[data-chip="continuite"]');
    if (chip) chip.click();
    history.replaceState(null, "", location.pathname + location.search);
  }
})();

// ===== POP-UP MISSION ET VISION =====
const mvOverlay = document.getElementById("mvOverlay");
const mvClose = document.getElementById("mvClose");
const mvOpen = document.getElementById("mvOpen");

if (mvOverlay) {
  function openMv() {
    mvOverlay.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeMv() {
    mvOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  if (mvOpen) {
    mvOpen.addEventListener("click", openMv);
  }
  if (mvClose) {
    mvClose.addEventListener("click", closeMv);
  }

  mvOverlay.addEventListener("click", (e) => {
    if (e.target === mvOverlay) {
      closeMv();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !mvOverlay.hidden) {
      closeMv();
    }
  });
}
// ===== COMPTE À REBOURS — à ajouter à la fin de script.js =====
(function () {
  const el = document.getElementById("countdown");
  if (!el) return;
  const deadline = new Date(el.dataset.deadline).getTime();

  function pad(n) { return String(n).padStart(2, "0"); }

  function tick() {
    const diff = deadline - Date.now();
    if (diff <= 0) {
      el.querySelectorAll("[data-cd]").forEach((n) => (n.textContent = "00"));
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    el.querySelector('[data-cd="days"]').textContent = days;
    el.querySelector('[data-cd="hours"]').textContent = pad(hours);
    el.querySelector('[data-cd="minutes"]').textContent = pad(mins);
    el.querySelector('[data-cd="seconds"]').textContent = pad(secs);
  }

  tick();
  setInterval(tick, 1000);
})();

// ===== APPARITIONS AU DÉFILEMENT =====
(function () {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const targets = document.querySelectorAll(
    ".section, .formed-by, .hero-copy, .stat-section, .value-stat-section"
  );

  if (prefersReduced || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  targets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
  );

  targets.forEach((el) => observer.observe(el));
})();

// ===== LIEN DE MENU ACTIF SELON LA SECTION VISIBLE =====
(function () {
  const navLinks = Array.from(
    document.querySelectorAll('.nav-links a[href^="#"]')
  );
  if (!navLinks.length) return;

  const entries = [];
  navLinks.forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    const section = document.getElementById(id);
    if (section) entries.push({ link, section });
  });
  if (!entries.length) return;

  function setActive() {
    const marker = window.innerHeight * 0.35;
    let current = null;
    entries.forEach((e) => {
      const top = e.section.getBoundingClientRect().top;
      if (top <= marker) current = e;
    });

    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;
    if (atBottom) {
      current = entries[entries.length - 1];
    }

    navLinks.forEach((l) => l.classList.remove("is-active"));
    if (current) current.link.classList.add("is-active");
  }

  let ticking = false;
  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        setActive();
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  setActive();
})();

// ===== FENÊTRE FORMULAIRE CONTACT =====
(function () {
  const overlay = document.getElementById("contactOverlay");
  const closeBtn = document.getElementById("contactClose");
  const openBtns = document.querySelectorAll(".contact-open");
  const form = document.getElementById("contactForm");
  const status = document.getElementById("contactStatus");
  if (!overlay || !form) return;

  const roleMap = {
    pdg: "PDG | Direction générale",
    invest: "Investisseur"
  };

  function openContact() {
    overlay.hidden = false;
    const navCb = document.getElementById("nav-toggle");
    if (navCb) navCb.checked = false; // referme le menu mobile
    document.body.style.overflow = "hidden";
    // Reprendre le profil actif sur la page (l'onglet sélectionné du hero)
    const activeTab = document.querySelector(".hero-role.is-active");
    const role = activeTab
      ? activeTab.getAttribute("data-role")
      : localStorage.getItem("ixera-role");
    const roleSelect = form.querySelector('select[name="role"]');
    if (role && roleSelect) {
      const mapped = roleMap[role];
      if (mapped) roleSelect.value = mapped;
    }
  }
  function closeContact() {
    overlay.hidden = true;
    document.body.style.overflow = "";
  }

  openBtns.forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault(); // le bouton de l’en-tête est un lien : on ouvre la fenêtre au lieu de descendre
    openContact();
  }));

  // Depuis une autre page (blogue) : index.html#joindre ouvre la fenêtre directement
  if (location.hash === "#joindre") {
    openContact();
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (closeBtn) closeBtn.addEventListener("click", closeContact);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeContact();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) closeContact();
  });

  function msg(key) {
    const lang = document.documentElement.lang === "en" ? "en" : "fr";
    const t = {
      sending: { fr: "Envoi en cours…", en: "Sending…" },
      ok: { fr: "Merci. Votre message est envoyé, on vous revient rapidement.", en: "Thank you. Your message was sent, we’ll get back to you quickly." },
      error: { fr: "Une erreur est survenue. Réessayez ou écrivez à jf.lavigne@ixera.ca.", en: "Something went wrong. Try again or email jf.lavigne@ixera.ca." },
      badEmail: { fr: "Veuillez entrer une adresse courriel valide (exemple : nom@domaine.com).", en: "Please enter a valid email address (example: name@domain.com)." }
    };
    return t[key][lang];
  }

  const emailRe = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const emailField = form.querySelector('input[name="email"]');
    if (emailField && !emailRe.test(emailField.value.trim())) {
      status.hidden = false;
      status.className = "contact-status is-error";
      status.textContent = msg("badEmail");
      emailField.focus();
      return;
    }

    status.hidden = false;
    status.className = "contact-status";
    status.textContent = msg("sending");

    try {
      const data = new FormData(form);
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: data
      });
      const json = await res.json();
      if (json.success) {
        status.classList.add("is-ok");
        status.textContent = msg("ok");
        form.reset();
        setTimeout(closeContact, 2200);
      } else {
        status.classList.add("is-error");
        status.textContent = msg("error");
      }
    } catch (err) {
      status.classList.add("is-error");
      status.textContent = msg("error");
    }
  });
})();

// ===== ALIGNEMENT DU DESCRIPTIF (deux lignes de meme largeur, quelle que soit la police) =====
(function () {
  function fitBrandDesc() {
    var t = document.querySelector(".brand-desc .bd-top");
    var b = document.querySelector(".brand-desc .bd-bot");
    if (!t || !b) return;
    t.style.letterSpacing = "";
    b.style.letterSpacing = "";
    var tw = t.getBoundingClientRect().width;
    var bw = b.getBoundingClientRect().width;
    if (tw > bw) {
      var n = b.textContent.trim().length - 1;
      if (n > 0) b.style.letterSpacing = ((tw - bw) / n) + "px";
    } else if (bw > tw) {
      var m = t.textContent.trim().length - 1;
      if (m > 0) t.style.letterSpacing = ((bw - tw) / m) + "px";
    }
  }
  window.addEventListener("load", fitBrandDesc);
  window.addEventListener("resize", fitBrandDesc);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBrandDesc);
  var lt = document.getElementById("langToggle");
  if (lt) lt.addEventListener("click", function () { setTimeout(fitBrandDesc, 40); });
  fitBrandDesc();
})();

// ===== Section Dirigeants : le bouton ouvre le formulaire avec « Dirigeant | Carrière » déjà choisi =====
document.querySelectorAll("[data-contact-role]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setTimeout(() => {
      const sel = document.querySelector('#contactForm select[name="role"]');
      if (sel) sel.value = btn.dataset.contactRole;
    }, 0);
  });
});

// À propos : titre fixe « ixera est née d’une conviction. » (le carrousel de six messages a été retiré)

// Nos parcours : bandeau de logos. Il défile seul, s'arrête sous la souris,
// et se glisse au doigt ou à la souris (mécanisme commun des carrousels). Sans script, l'animation CSS prend le relais.
(function () {
  const tk = document.querySelector(".logo-ticker");
  const track = tk && tk.querySelector(".logo-track");
  if (!track || !window.requestAnimationFrame) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const CYCLE_MS = 28000; // même vitesse que l'animation CSS : un demi-bandeau en 28 s
  tk.classList.add("is-js");
  let half = 0, pos = 0, hover = false, drag = false, base = 0, last = 0, onScreen = true;
  const apply = () => {
    if (half) pos = ((((pos + half) % half) + half) % half) - half; // reste entre -half et 0 : la boucle ne se voit pas
    track.style.transform = "translateX(" + pos + "px)";
  };
  const measure = () => { const h = track.scrollWidth / 2; if (h && h !== half) { pos = half ? (pos / half) * h : -h; half = h; } apply(); };
  const frame = (t) => {
    const dt = last ? Math.min(t - last, 64) : 0;
    last = t;
    if (!reduce && !hover && !drag && onScreen && half) { pos += (half / CYCLE_MS) * dt; apply(); }
    requestAnimationFrame(frame);
  };
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if ("IntersectionObserver" in window) new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; }).observe(tk);
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    tk.addEventListener("mouseenter", () => { hover = true; });
    tk.addEventListener("mouseleave", () => { hover = false; });
  }
  attachSwipe(tk, {
    onStart: () => { drag = true; base = pos; },
    onMove: (dx) => { pos = base + dx; apply(); },
    onEnd: () => { drag = false; },
  });
  requestAnimationFrame(frame);
})();

// Services : toute la carte ouvre la même fenêtre que son lien.
document.querySelectorAll(".services-two .service-card").forEach((card) => {
  const more = card.querySelector(".service-more");
  if (!more) return;
  card.addEventListener("click", (e) => {
    if (e.target.closest("button, a")) return;
    if (window.getSelection && String(window.getSelection())) return;
    more.click();
  });
});

// Dirigeants : le schéma se forme au défilement (cellulaire : d'un coup, aux trois quarts visible, et il se défait en remontant vers le haut de l'écran; ordinateur : il suit l'écran).
// En remontant, il se défait.
(function () {
  const fig = document.querySelector(".leaders-figure");
  if (!fig || !fig.querySelector(".venn--two")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  fig.classList.add("is-scroll");
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - Math.pow(1 - x, 2);
  const apply = (p) => {
    fig.style.setProperty("--vp-move", ease(clamp(p / 0.8)).toFixed(3));
    fig.style.setProperty("--vp-core", clamp((p - 0.72) / 0.2).toFixed(3));
    fig.style.setProperty("--vp-cap", clamp((p - 0.85) / 0.15).toFixed(3));
  };
  // Cellulaire : le schéma se forme d'un coup quand les trois quarts sont visibles au bas de l'écran,
  // et se défait quand on remonte sous ce seuil. Ordinateur : il suit le défilement.
  let cur = 0, goal = 0, raf = 0, last = 0;
  const step = (t) => {
    const dt = last ? t - last : 16; last = t;
    const d = dt / 900; // environ 0,9 s pour se former
    cur = goal > cur ? Math.min(goal, cur + d) : Math.max(goal, cur - d);
    apply(cur);
    raf = cur !== goal ? requestAnimationFrame(step) : 0;
    if (!raf) last = 0;
  };
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = fig.getBoundingClientRect();
    const vh = window.innerHeight;
    if (window.innerWidth <= 600) {
      const seen = (vh - r.top) / r.height; // part du schéma visible depuis le bas
      // Il se forme aux trois quarts visible au bas de l'écran et se défait quand il remonte vers le haut de l'écran
      goal = seen >= 0.75 && r.top > vh * 0.3 ? 1 : 0;
      if (cur !== goal && !raf) raf = requestAnimationFrame(step);
      return;
    }
    apply(clamp((vh - r.top) / (vh / 2 + r.height / 2)));
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
})();

// Chiffres clés (95 %, 8x, 70 %) : pendant que la page défile, le chiffre tourne comme un compteur.
// Dès que le défilement s'arrête, il ralentit et se pose sur la bonne valeur. Rien ne bouge si les animations sont désactivées.
(function () {
  const nums = Array.from(document.querySelectorAll(".stat-number"));
  if (!nums.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = (el) => el.getAttribute(document.documentElement.lang === "en" ? "data-en" : "data-fr") || el.textContent.trim();
  const parts = (el) => {
    const m = target(el).match(/^(\D*?)(\d+)([\s\S]*)$/);
    return m ? { pre: m[1], end: parseInt(m[2], 10), post: m[3], min: /x/i.test(m[3]) ? 1 : 0 } : null;
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
  const state = new Map(); // el -> { spinning, raf, value }
  const lock = (el) => { if (!el.style.minWidth) { el.style.minWidth = el.getBoundingClientRect().width + "px"; el.style.textAlign = "right"; } };
  const unlock = (el) => { el.style.minWidth = ""; el.style.textAlign = ""; };

  const spin = (el) => {
    const st = state.get(el) || {};
    if (st.spinning) return;
    const p = parts(el); if (!p) return;
    lock(el);
    st.spinning = true;
    cancelAnimationFrame(st.raf);
    let last = 0;
    const max = p.end < 10 ? 9 : 99;
    const tick = (now) => {
      if (!st.spinning) return;
      if (now - last > 55) {
        last = now;
        const q = parts(el); if (!q) return;
        st.value = q.min + Math.floor(Math.random() * (max - q.min + 1));
        el.textContent = q.pre + st.value + q.post;
      }
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
    state.set(el, st);
  };

  const settle = (el) => {
    const st = state.get(el); if (!st || !st.spinning) return;
    st.spinning = false;
    cancelAnimationFrame(st.raf);
    const from = typeof st.value === "number" ? st.value : 0;
    const t0 = performance.now(), dur = 900;
    const step = (now) => {
      const q = parts(el); if (!q) { unlock(el); return; }
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = q.pre + Math.round(from + (q.end - from) * e) + q.post;
      if (k < 1) st.raf = requestAnimationFrame(step);
      else { el.textContent = target(el); unlock(el); }
    };
    st.raf = requestAnimationFrame(step);
  };

  // Une fois la page immobile 1,2 seconde avec le chiffre à l’écran, le chiffre reste fixe.
  // Il ne se remet à tourner qu’après être sorti de l’écran.
  let stopTimer = 0, lockTimer = 0;
  const locked = new Set();
  window.addEventListener("scroll", () => {
    nums.forEach((el) => {
      if (!visible(el)) { locked.delete(el); settle(el); return; }
      if (!locked.has(el)) spin(el);
    });
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => nums.forEach(settle), 220);
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => nums.forEach((el) => { if (visible(el)) locked.add(el); }), 1200);
  }, { passive: true });
})();

// Haut de page (ordinateur) : le bloc de gauche est centré verticalement sur le tableau noir fermé.
// Calculé une fois fermé, pour que l'ouverture d'un volet du tableau ne fasse pas bouger le texte.
(function () {
  const copy = document.querySelector(".hero-copy");
  const card = document.querySelector(".hero-card");
  if (!copy || !card) return;
  const center = () => {
    if (!window.matchMedia("(min-width: 981px)").matches) { copy.style.marginTop = ""; return; }
    if (card.querySelector(".hero-panel:not([hidden])")) return;
    copy.style.marginTop = "";
    const d = (card.getBoundingClientRect().height - copy.getBoundingClientRect().height) / 2;
    copy.style.marginTop = d > 0 ? Math.round(d) + "px" : "";
  };
  center();
  window.addEventListener("load", center);
  window.addEventListener("resize", center);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(center);
  document.querySelectorAll("#langToggle, .hero-role").forEach((b) => b.addEventListener("click", () => setTimeout(center, 60)));
})();

// Menu du téléphone : il se referme dès qu’on choisit un lien.
(function () {
  const cb = document.getElementById("nav-toggle");
  if (!cb) return;
  document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => { cb.checked = false; }));
})();



// ===== Temps des Fêtes : portraits de Noël et sapin à la place de la carte noire =====
(function () {
  if (typeof IXERA_FETES === "undefined" || !IXERA_FETES) return;
  const img = document.querySelector('.about-person img[src="assets/jfl-portrait.jpg"]');
  if (img) img.src = "assets/jfl-portrait-noel.jpg";
  const img2 = document.querySelector('.about-person img[src="assets/dauphin-portrait.jpg"]');
  if (img2) img2.src = "assets/dauphin-portrait-noel.jpg";
  // Sapin : remplace la carte noire tant que le message des Fêtes est affiché
  const card = document.querySelector(".hero-card");
  const title = document.getElementById("heroTitle");
  if (!card || !title) return;
  const tree = document.createElement("img");
  tree.className = "xmas-tree";
  tree.src = "assets/sapin.svg";
  tree.alt = "";
  tree.setAttribute("aria-hidden", "true");
  card.appendChild(tree);
  const phone = window.matchMedia("(max-width: 600px)"); // sur téléphone, pas de sapin : la carte noire reste
  const sync = () => {
    if (document.documentElement.classList.contains("hero-flashing")) return; // défilement rapide : la droite reste figée
    const on = !phone.matches && (title.dataset.fr || "").indexOf("Les bonnes|équipes") === 0;
    card.classList.toggle("is-tree", on);
    card.setAttribute("aria-hidden", on ? "true" : "false");
  };
  sync();
  new MutationObserver(sync).observe(title, { attributes: true, attributeFilter: ["data-fr"] });
  if (phone.addEventListener) phone.addEventListener("change", sync);
})();

// ===== Neige des Fêtes : seulement pendant le message des Fêtes du carrousel, jusqu’au 4 janvier 2027 inclus =====
// Test : ?fetes=1 force aussi la neige.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof IXERA_FETES === "undefined" || !IXERA_FETES) return;
  const forced = new URLSearchParams(window.location.search).get("fetes") === "1";
  if (!forced && new Date() >= new Date(2027, 0, 5)) return;
  const title = document.getElementById("heroTitle");
  if (!title) return;
  let active = false;

  function start(fx) {
    const c = document.createElement("canvas");
    c.className = "hero-snow";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener("resize", size);
    const per = { 1: 0.3, 2: 0.6, 3: 1 }[fx.level] || 0.6;
    const total = Math.round(Math.min(420, Math.max(160, (w * h) / 2600)) * per);
    // Flocons dessinés une fois (ombre douce pour ressortir sur le fond pâle), puis recopiés
    const sprites = [2, 3, 4.5, 6].map((r) => {
      const sc = document.createElement("canvas"), pad = 6, sz = Math.ceil((r + pad) * 2 * dpr);
      sc.width = sc.height = sz;
      const g = sc.getContext("2d");
      g.scale(dpr, dpr);
      g.shadowColor = "rgba(40,35,30,.3)";
      g.shadowBlur = 6;
      g.fillStyle = "#fff";
      g.beginPath(); g.arc(r + pad, r + pad, r, 0, Math.PI * 2); g.fill();
      return { c: sc, half: r + pad };
    });
    const items = [];
    function make(top) {
      const rain = fx.kind === "rain" || (fx.kind === "mix" && Math.random() < 0.5);
      const k = Math.floor(Math.random() * 4);
      return rain
        ? { rain: true, x: Math.random() * (w + 200) - 100, y: top ? -30 - Math.random() * h : Math.random() * h,
            vy: 9 + Math.random() * 6, vx: 1.2 + Math.random() * 0.8, len: 12 + Math.random() * 12, a: 0.25 + Math.random() * 0.25 }
        : { k: k, x: Math.random() * (w + 200) - 100, y: top ? -20 - Math.random() * h : Math.random() * h,
            vy: 1.2 + k * 0.55 + Math.random() * 1.2, vx: 0.6 + Math.random() * 1.2, ph: Math.random() * Math.PI * 2, a: 0.75 + Math.random() * 0.25 };
    }
    for (let i = 0; i < total; i++) items.push(make(false));
    const t0 = performance.now();
    let running = false;
    function kick() { if (!running && active && !document.hidden) { running = true; requestAnimationFrame(frame); } }
    document.addEventListener("visibilitychange", kick);
    // La neige suit le message des Fêtes : elle apparaît avec lui et s’efface quand le carrousel passe au suivant
    // Elle reste dans le haut de page : dès que le haut de page sort de l'écran, elle s'efface.
    const hero = title.closest(".hero") || title;
    let heroSeen = true;
    const sync = () => {
      const voeux = (title.dataset.fr || "").indexOf("Les bonnes|équipes") === 0;
      if (heroSeen && document.documentElement.classList.contains("hero-flashing")) return; // défilement rapide dans le haut de page : la neige reste comme elle est
      active = voeux && heroSeen;
      c.classList.toggle("is-on", active);
      kick();
    };
    sync();
    new MutationObserver(sync).observe(title, { attributes: true, attributeFilter: ["data-fr"] });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((en) => { heroSeen = en[0].intersectionRatio > 0.15; sync(); }, { threshold: [0, 0.15, 0.3] }).observe(hero);
    }
    function frame(t) {
      if (document.hidden || (!active && getComputedStyle(c).opacity === "0")) { running = false; return; }
      const el = t - t0;
      const gust = 1.2 + Math.sin(el / 1700) * 1.1 + Math.sin(el / 640) * 0.5;
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      for (const f of items) {
        if (f.rain) {
          f.y += f.vy; f.x += f.vx;
          if (f.y > h + 30) { Object.assign(f, make(true)); f.y = -30; }
          ctx.globalAlpha = f.a;
          ctx.strokeStyle = "#6b7685";
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * f.len / f.vy, f.y - f.len); ctx.stroke();
        } else {
          f.ph += 0.03; f.y += f.vy;
          f.x += f.vx * gust + Math.sin(f.ph) * 0.6;
          if (f.y > h + 20 || f.x > w + 40) { Object.assign(f, make(true)); f.y = -20; f.x = Math.random() * (w + 200) - 200; }
          const sp = sprites[f.k];
          ctx.globalAlpha = f.a;
          ctx.drawImage(sp.c, f.x - sp.half, f.y - sp.half, sp.half * 2, sp.half * 2);
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    kick();
  }

  start({ kind: "snow", level: 2 });
})();


// ===== Autodiagnostic de l’accueil (bulle « Le risque managérial en 5 questions ») =====
// Une question à la fois, comme le test de la page Écosystème. Deux versions : Entreprises (PDG) et Investisseurs.
// La version suit l’onglet actif au moment d’ouvrir la fenêtre.
// Score = indice de préparation : Oui 2, En partie 1, Non 0. Aucun niveau de risque n’est affiché.
// Investisseurs : « Je ne sais pas » est exclu du calcul (score sur 2 × réponses connues) et signalé à part.
// Les pistes de réflexion apparaissent dans l’ordre : Non, Je ne sais pas, En partie.
(function () {
  const card = document.getElementById("homeQuiz");
  if (!card) return;
  const PROFILES = {
    pdg: {
      // Parcours Entreprises : 1 Adéquation, 2 Dépendance, 3 Disponibilité, 4 Synchronisation, 5 Gouvernance (références internes, non affichées)
      simple: true,
      answers: [["Oui", "Yes"], ["En partie", "Partly"], ["Non", "No"]],
      q: [
        ["Votre équipe de direction réunit-elle les compétences nécessaires pour atteindre vos objectifs d’affaires?",
         "Does your leadership team have the skills needed to achieve your business objectives?"],
        ["Pourriez-vous absorber le départ d’un dirigeant clé sans compromettre la continuité de vos activités?",
         "Could your business absorb the departure of a key executive without disrupting operations?"],
        ["Avez-vous un banc de relève interne pour vos postes clés et, au besoin, accès à des bassins de dirigeants externes?",
         "Do you have an internal leadership bench for key roles and access to external executive talent pools when needed?"],
        ["Votre équipe de direction évolue-t-elle au rythme qu’exige votre stratégie?",
         "Is your leadership team evolving at the pace your strategy demands?"],
        ["Faites-vous régulièrement le point sur le risque managérial et l’efficacité des mesures préventives?",
         "Do you regularly review leadership risk and the effectiveness of preventive measures?"],
      ],
      // Seuils : 0 à 2 faible, 3 à 6 modéré, 7 à 10 élevé. Un seul Non donne au moins « Modéré » (le score ne change pas).
      levels: [[2, "Faible", "Low"], [6, "Modéré", "Moderate"], [10, "Élevé", "High"]],
      noFloor: 1,
      levelText: [
        ["Votre entreprise semble bien préparée à faire évoluer son équipe de direction et à préserver sa capacité d’exécution.",
         "Your company appears well prepared to adapt its leadership team and sustain its ability to execute its strategy."],
        ["Certaines vulnérabilités pourraient limiter votre capacité à réaliser vos projets ou à faire face à un départ imprévu.",
         "Some vulnerabilities could affect your ability to deliver on your plans or manage an unexpected executive departure."],
        ["Vos réponses suggèrent que certains enjeux managériaux pourraient compromettre la continuité de vos activités et l’exécution de votre stratégie.",
         "Your responses suggest that certain leadership issues could disrupt operations and compromise your ability to execute your strategy."],
      ],
      // Intitulés des pistes en accordéon sur cell
      labels: [["Les compétences de l’équipe", "Your team’s skills"], ["Le départ d’un dirigeant clé", "Losing a key executive"],
               ["Les options internes et externes", "Internal and external options"], ["L’évolution de l’équipe", "Leadership team evolution"],
               ["La surveillance du risque", "Monitoring the risk"]],
      pistes: [
        ["Quelle expertise vous manque autour de la table pour réaliser vos ambitions?",
         "What expertise is missing at the table to help you achieve your ambitions?"],
        ["Un départ pourrait-il vous coûter des clients majeurs ou faire échouer une acquisition?",
         "Could losing a key executive cost you major clients or derail an acquisition?"],
        ["Si votre relève interne n’était pas prête à temps, sur qui pourriez-vous compter à l’externe?",
         "If your internal successors weren’t ready in time, who could you turn to outside the company?"],
        ["Quel projet pourrait être retardé faute d’avoir réuni les bonnes compétences à temps?",
         "Which project could be delayed if the right expertise isn’t in place on time?"],
        ["À quand remonte votre dernière discussion sur le risque managérial? Qu’en est-il ressorti?",
         "When did you last discuss leadership risk? What came out of that discussion?"],
      ],
      note: ["Ce questionnaire fournit une première indication de votre exposition au risque managérial. Il ne constitue ni un diagnostic ni une mesure validée du risque.",
             "This questionnaire provides an initial indication of your exposure to leadership risk. It is neither a diagnosis nor a validated measure of risk."],
    },
    invest: {
      // Parcours Investisseurs : mêmes cinq dimensions et même logique que le parcours Entreprises
      simple: true,
      answers: [["Oui", "Yes"], ["En partie", "Partly"], ["Non", "No"]],
      q: [
        ["Avant d’investir, faites-⁠vous évaluer par des spécialistes la capacité de l’équipe de direction à exécuter votre plan de création de valeur?",
         "Before investing, do you have specialists assess the leadership team’s ability to execute your value creation plan?"],
        ["Votre plan de création de valeur prévoit-⁠il des mesures pour réduire la dépendance de l’entreprise envers ses dirigeants clés?",
         "Does your value creation plan include measures to reduce the company’s reliance on key executives?"],
        ["Durant la détention, le PDG peut-⁠il compter sur un banc de relève à l’interne et sur des bassins de dirigeants à l’externe?",
         "Throughout the holding period, can the CEO draw on a strong internal bench and external pools of executive talent?"],
        ["À chaque étape du plan de création de valeur, revoyez-⁠vous avec le PDG la composition de son équipe de direction?",
         "At each stage of the value creation plan, do you and the CEO review the composition of the leadership team?"],
        ["Le risque managérial fait-⁠il l’objet d’un suivi régulier à l’échelle de votre portefeuille?",
         "Do you regularly monitor leadership risk across your portfolio?"],
      ],
      levels: [[2, "Faible", "Low"], [6, "Modéré", "Moderate"], [10, "Élevé", "High"]],
      noFloor: 1,
      levelText: [
        ["Vos pratiques semblent bien intégrer le risque managérial à vos décisions d’investissement et au suivi de vos participations.",
         "Your investment decisions and portfolio oversight appear to take leadership risk into account consistently."],
        ["Certaines vulnérabilités managériales pourraient ralentir la création de valeur et affecter le rendement de vos investissements.",
         "Leadership vulnerabilities could slow value creation and affect the returns on your investments."],
        ["Vos réponses suggèrent que certains enjeux managériaux pourraient compromettre l’exécution de vos plans de création de valeur et le rendement attendu de vos investissements.",
         "Your answers suggest that certain leadership issues could jeopardize the execution of your value creation plans and your expected returns."],
      ],
      labels: [["La vérification diligente", "Due diligence"], ["La dépendance aux dirigeants clés", "Reliance on key executives"],
               ["La profondeur managériale", "Leadership bench strength"], ["La continuité managériale", "Leadership continuity"],
               ["La surveillance du portefeuille", "Portfolio oversight"]],
      pistes: [
        ["Quelle partie de votre plan repose sur des compétences que l’équipe n’a pas encore démontrées?",
         "Which parts of your plan rely on capabilities the team has yet to demonstrate?"],
        ["Quels objectifs de création de valeur seraient compromis par le départ d’un seul dirigeant?",
         "Which value creation objectives would be compromised if a single executive left?"],
        ["Si un dirigeant clé quittait l’entreprise, sur qui le PDG pourrait-il compter à l’interne ou à l’externe pour prendre la relève?",
         "If a key executive left, who could the CEO turn to, internally or externally, to step into the role?"],
        ["Quel serait l’impact sur votre TRI si un enjeu managérial retardait votre sortie d’un an?",
         "How would your IRR be affected if a leadership issue delayed your exit by a year?"],
        ["Dans quelles participations le risque managérial justifie-t-il une intervention prioritaire?",
         "Which portfolio companies warrant the most immediate attention based on their exposure to leadership risk?"],
      ],
note: ["Ce questionnaire fournit une première indication de votre exposition au risque managérial. Il ne constitue ni un diagnostic ni une mesure validée du risque.",
             "This questionnaire provides an initial indication of your exposure to leadership risk. It is neither a diagnosis nor a validated measure of risk."],
    },
  };
  // Risque managérial : Oui 0, En partie 1, Non 2, Je ne sais pas exclu du calcul. Résultat ramené sur 10, arrondi.
  const POINTS = [0, 1, 2, null];
  const LEVELS = [[3, "Faible", "Low"], [6, "Modéré", "Moderate"], [10, "Élevé", "High"]];
  const COUNT_FR = ["", "Une piste de réflexion", "Deux pistes de réflexion", "Trois pistes de réflexion", "Quatre pistes de réflexion", "Cinq pistes de réflexion"];
  const COUNT_EN = ["", "One area to consider", "Two areas to consider", "Three areas to consider", "Four areas to consider", "Five areas to consider"];
  const NUM_FR = ["", "Un élément reste", "Deux éléments restent", "Trois éléments restent", "Quatre éléments restent", "Cinq éléments restent"];
  const NUM_EN = ["", "One item", "Two items", "Three items", "Four items", "Five items"];
  const en = () => document.documentElement.lang === "en";
  const T = (el, fr, enText) => { el.dataset.fr = fr; el.dataset.en = enText; renderText(el, en() ? enText : fr); return el; };
  const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  // Une question à la fois : ni introduction ni sous-titre, seulement les points de progression, la question et les réponses
  let P = PROFILES.pdg;
  let picks = [];
  let cur = 0;
  // Surtitre rouge : celui du questionnaire pendant les questions, « Résultat » à l’affichage du résultat
  const kicker = card.querySelector(".eco-card-kicker");
  const kickerQ = kicker ? [kicker.dataset.fr, kicker.dataset.en] : null;
  const setKicker = (result) => { if (kicker) T(kicker, result ? "Résultat" : kickerQ[0], result ? "Result" : kickerQ[1]); };
  const body = make("div", "eco-q-body");
  body.style.display = "flex"; body.style.flexDirection = "column"; body.style.flex = "1";
  card.appendChild(body);

  function setProfile() {
    const tab = document.querySelector(".hero-role.is-active");
    const role = tab && tab.getAttribute("data-role") === "invest" ? "invest" : "pdg";
    P = PROFILES[role];
    card.dataset.profile = role;

    picks = new Array(P.q.length).fill(null);
    cur = 0;
    card.classList.remove("is-result");
  }

  function showQuestion(focus) {
    setKicker(false);
    body.innerHTML = "";
    body.removeAttribute("aria-live");
    const N = P.q.length;
    const step = T(make("p", "eco-q-step"), "Question " + (cur + 1) + " sur " + N, "Question " + (cur + 1) + " of " + N);
    const bar = make("div", "eco-q-bar eco-q-dots");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", en() ? "Question " + (cur + 1) + " of " + N : "Question " + (cur + 1) + " sur " + N);
    P.q.forEach((_, n) => { const s = make("span"); if (n < cur || picks[n] !== null && n === cur) s.className = "is-done"; if (n === cur) s.classList.add("is-current"); bar.appendChild(s); });
    const q = T(make("p", "eco-q-text"), P.q[cur][0], P.q[cur][1]);
    q.id = "home-q-text";
    const row = make("div", "eco-q-answers" + (P.answers.length === 4 ? " is-four" : ""));
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-labelledby", q.id);
    P.answers.forEach((a, k) => {
      const b = T(make("button", "eco-q-a"), a[0], a[1]);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(picks[cur] === k));
      b.addEventListener("click", () => {
        // Un double toucher sur cell ne doit pas sauter la question suivante : un seul choix par affichage
        if (row.dataset.locked) return;
        row.dataset.locked = "1";
        picks[cur] = k;
        row.querySelectorAll(".eco-q-a").forEach((x, n) => x.setAttribute("aria-checked", String(n === k)));
        bar.children[cur].className = "is-done";
        setTimeout(() => {
          const missing = picks.indexOf(null);
          if (cur < N - 1) { cur++; showQuestion(true); }
          else if (missing === -1) showResult();
          else { cur = missing; showQuestion(true); }
        }, 280);
      });
      row.appendChild(b);
    });
    const back = T(make("button", "eco-q-back"), "Question précédente", "Previous question");
    back.type = "button";
    back.style.visibility = cur === 0 ? "hidden" : "";
    back.addEventListener("click", () => { if (cur > 0) { cur--; showQuestion(true); } });
    [bar, q, row, back].forEach((e) => body.appendChild(e));
    if (focus) { const f = row.querySelector(".eco-q-a"); if (f) f.focus({ preventScroll: true }); }
  }

  // Parcours Entreprises : niveau de risque, texte du niveau, pistes dans l’ordre des questions, mention sous les résultats
  function showSimpleResult() {
    setKicker(true);
    body.innerHTML = "";
    const score = picks.reduce((s, k) => s + POINTS[k], 0); // cinq questions, 0 à 10
    let li = P.levels.findIndex((l) => score <= l[0]);
    if (P.noFloor && li < P.noFloor && picks.includes(2)) li = P.noFloor; // un seul Non : au moins « Modéré »
    const level = P.levels[li];
    const parts = [];
    // Aucun résultat chiffré : seulement le niveau de risque
    const head = make("p", "eco-r-count is-text diag-score");
    head.appendChild(T(make("span", "diag-level"), "Risque " + level[1].toLowerCase(), level[2] + " risk"));
    parts.push(head);
    const dots = make("div", "eco-r-dots");
    dots.setAttribute("aria-hidden", "true");
    picks.forEach((k) => dots.appendChild(make("span", k === 0 ? "is-ok" : k === 1 ? "is-unsure" : "is-yes")));
    parts.push(dots);
    parts.push(T(make("p", "diag-level-text"), P.levelText[li][0], P.levelText[li][1]));
    const ids = [];
    picks.forEach((k, i) => { if (k === 1 || k === 2) ids.push(i); });
    if (ids.length) {
      parts.push(T(make("p", "diag-pistes-title"), "Pistes de réflexion", "Points to consider"));
      if (window.matchMedia("(max-width:600px)").matches && P.labels) {
        // Cell : une section par piste, qu’on ouvre une à une
        const list = make("div", "diag-obs");
        ids.forEach((i) => {
          const d = make("details", "diag-ob");
          if (ids.length === 1) d.open = true;
          d.appendChild(T(make("summary"), P.labels[i][0], P.labels[i][1]));
          d.appendChild(T(make("p"), P.pistes[i][0], P.pistes[i][1]));
          list.appendChild(d);
        });
        parts.push(list);
      } else {
        const ul = make("ul", "diag-pistes");
        ids.forEach((i) => ul.appendChild(T(make("li"), P.pistes[i][0], P.pistes[i][1])));
        parts.push(ul);
      }
    }
    parts.push(T(make("p", "diag-note"), P.note[0], P.note[1]));
    const again = T(make("button", "eco-q-again"), "Recommencer", "Start over");
    again.type = "button";
    again.addEventListener("click", () => { card.classList.remove("is-result"); picks.fill(null); cur = 0; showQuestion(true); });
    parts.push(again);
    card.classList.add("is-result");
    parts.forEach((e) => body.appendChild(e));
    body.setAttribute("aria-live", "polite");
    again.focus({ preventScroll: true });
  }

  function showResult() {
    setKicker(true);
    if (P.simple) return showSimpleResult();
    body.innerHTML = "";
    const known = picks.filter((k) => POINTS[k] !== null);
    const unknown = picks.length - known.length;
    const raw = known.reduce((s, k) => s + POINTS[k], 0);
    const score = known.length ? Math.round(raw / (known.length * 2) * 10) : 0;
    const level = LEVELS.find((l) => score <= l[0]);
    const obs = [];
    [2, 3, 1].forEach((kind) => picks.forEach((k, i) => { if (k === kind) obs.push(i); }));
    const parts = [];

    // Score affiché seulement si au moins trois questions ont une réponse connue
    if (known.length >= 3) {
      // Aucun résultat chiffré : seulement le niveau de risque
      const head = make("p", "eco-r-count is-text diag-score");
      head.appendChild(T(make("span", "diag-level"), "Risque " + level[1].toLowerCase(), level[2] + " risk"));
      parts.push(head);
      const dots = make("div", "eco-r-dots");
      dots.setAttribute("aria-hidden", "true");
      picks.forEach((k) => dots.appendChild(make("span", k === 0 ? "is-ok" : k === 1 ? "is-unsure" : k === 2 ? "is-yes" : "is-unknown")));
      parts.push(dots);
    }
    if (unknown) {
      parts.push(T(make("p", "diag-unknown"),
        NUM_FR[unknown] + " à clarifier avec le PDG.",
        NUM_EN[unknown] + " to clarify with the CEO."));
    }
    if (!obs.length) {
      parts.push(T(make("p", "eco-r-invite"), P.allYes[0], P.allYes[1]));
    } else {
      parts.push(T(make("p", "eco-r-reflect"), COUNT_FR[obs.length], COUNT_EN[obs.length]));
      const list = make("div", "diag-obs");
      const phone = window.matchMedia("(max-width:600px)").matches;
      obs.forEach((i) => {
        const d = make("details", "diag-ob");
        if (obs.length === 1 || (!phone && obs.length <= 3)) d.open = true; // sinon, accordéon : les intitulés seulement
        d.appendChild(T(make("summary"), P.obs[i][0], P.obs[i][1]));
        d.appendChild(T(make("p"), P.obs[i][2], P.obs[i][3]));
        list.appendChild(d);
      });
      parts.push(list);
    }

    // Aucun appel à l’action commercial dans le diagnostic : seulement « Recommencer »
    const again = T(make("button", "eco-q-again"), "Recommencer", "Start over");
    again.type = "button";
    again.addEventListener("click", () => { card.classList.remove("is-result"); picks.fill(null); cur = 0; showQuestion(true); });
    parts.push(again);
    card.classList.add("is-result");
    parts.forEach((e) => body.appendChild(e));
    body.setAttribute("aria-live", "polite");
    again.focus({ preventScroll: true });
  }

  // À chaque ouverture : la version suit l’onglet actif, et le test repart du début
  const overlay = card.closest(".chip-overlay");
  if (overlay) new MutationObserver(() => {
    if (!overlay.hidden) { setProfile(); showQuestion(false); }
  }).observe(overlay, { attributes: true, attributeFilter: ["hidden"] });

  setProfile();
  showQuestion(false);

  // Lien direct : index.html#autodiagnostic ouvre le test
  if (location.hash === "#autodiagnostic") {
    const chip = document.querySelector('[data-chip="postes"]');
    if (chip) chip.click();
    history.replaceState(null, "", location.pathname + location.search);
  }
})();

// ===== Autodiagnostic dans la carte de la page Écosystème : une question à la fois, résultat dans la carte =====
(function () {
  const card = document.getElementById("ecoQuiz");
  if (!card) return;
  // Version pour les partenaires : reconnaître des signes, sans évaluer l’entreprise. Pas de score, pas de niveau de risque.
  const EQ = [
    ["Votre client éprouve-t-il des difficultés à pourvoir un poste de direction clé?",
     "Is your client struggling to fill a key leadership role?"],
    ["Le départ imprévu d’un dirigeant pourrait-il compromettre la continuité des affaires?",
     "Could the unexpected departure of an executive jeopardize business continuity?"],
    ["Votre client prévoit-il une acquisition, une vente, une expansion ou une transformation sans avoir évalué les capacités de son équipe de direction?",
     "Is your client planning an acquisition, a sale, an expansion or a transformation without having assessed its leadership team’s capabilities?"],
    ["La relève du PDG ou d’un dirigeant clé demeure-t-elle incertaine?",
     "Is succession for the CEO or a key executive still uncertain?"],
    ["Votre client vous a-t-il déjà confié que son équipe de direction manquait de certaines compétences pour réaliser ses ambitions?",
     "Has your client ever told you their leadership team lacked certain skills to achieve its ambitions?"],
  ];

  const EA = [["Oui", "Yes"], ["Non", "No"], ["Je ne sais pas", "I don’t know"]]; // 0 = oui, 1 = non, 2 = je ne sais pas
  const en = () => document.documentElement.lang === "en";
  const T = (el, fr, enText) => { el.dataset.fr = fr; el.dataset.en = enText; renderText(el, en() ? enText : fr); return el; };
  const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const picks = new Array(EQ.length).fill(null);
  let cur = 0;
  // Surtitre rouge : celui du questionnaire pendant les questions, « Résultat » à l’affichage du résultat
  const kicker = card.querySelector(".eco-card-kicker");
  const kickerQ = kicker ? [kicker.dataset.fr, kicker.dataset.en] : null;
  const setKicker = (result) => { if (kicker) T(kicker, result ? "Résultat" : kickerQ[0], result ? "Result" : kickerQ[1]); };
  const body = make("div", "eco-q-body");
  body.style.display = "flex"; body.style.flexDirection = "column"; body.style.flex = "1";
  card.appendChild(body);

  function showQuestion(focus) {
    setKicker(false);
    body.innerHTML = "";
    const invite = T(make("p", "eco-q-step"), "Question " + (cur + 1) + " sur " + EQ.length, "Question " + (cur + 1) + " of " + EQ.length);
    const bar = make("div", "eco-q-bar eco-q-dots");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", en() ? "Question " + (cur + 1) + " of " + EQ.length : "Question " + (cur + 1) + " sur " + EQ.length);
    EQ.forEach((_, n) => { const s = make("span"); if (n < cur || picks[n] !== null && n === cur) s.className = "is-done"; if (n === cur) s.classList.add("is-current"); bar.appendChild(s); });
    const q = T(make("p", "eco-q-text"), EQ[cur][0], EQ[cur][1]);
    q.id = "eco-q-text";
    const row = make("div", "eco-q-answers");
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-labelledby", q.id);
    EA.forEach((a, k) => {
      const b = T(make("button", "eco-q-a"), a[0], a[1]);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(picks[cur] === k));
      b.addEventListener("click", () => {
        if (row.dataset.locked) return; // double toucher : un seul choix par affichage
        row.dataset.locked = "1";
        picks[cur] = k;
        row.querySelectorAll(".eco-q-a").forEach((x, n) => x.setAttribute("aria-checked", String(n === k)));
        bar.children[cur].className = "is-done";
        setTimeout(() => {
          const missing = picks.indexOf(null);
          if (cur < EQ.length - 1) { cur++; showQuestion(true); }
          else if (missing === -1) showResult();
          else { cur = missing; showQuestion(true); }
        }, 280);
      });
      row.appendChild(b);
    });
    const back = T(make("button", "eco-q-back"), "Question précédente", "Previous question");
    back.type = "button";
    back.style.visibility = cur === 0 ? "hidden" : ""; // la place reste réservée : la carte ne change pas de hauteur
    back.addEventListener("click", () => { if (cur > 0) { cur--; showQuestion(true); } });
    [bar, invite, q, row, back].forEach((e) => body.appendChild(e));
    if (focus) { const f = row.querySelector(".eco-q-a"); if (f) f.focus({ preventScroll: true }); }
  }

  function showResult() {
    setKicker(true);
    body.innerHTML = "";
    // Le chiffre compte les signes observés (les Oui). Il ne mesure pas la gravité du risque.
    // « Je ne sais pas » ne compte ni comme un oui ni comme un non; trois ou plus donnent « Réponses insuffisantes », sauf avec 4 ou 5 Oui.
    const n = picks.filter((k) => k === 0).length;
    const u = picks.filter((k) => k === 2).length;
    const insufficient = u >= 3 && n < 4;
    const R = insufficient
      ? ["Un risque qui reste à apprécier", "A risk still to assess",
         "La capacité d’une équipe de direction à réaliser les ambitions de l’entreprise est parfois difficile à apprécier de l’extérieur.",
         "A leadership team’s ability to deliver on the company’s ambitions is sometimes hard to assess from the outside."]
      : n >= 4
      ? ["Le risque managérial mérite une attention particulière", "Leadership risk deserves particular attention",
         "La croissance, la performance et la continuité des affaires pourraient être compromises. Une réflexion sur l’évolution de l’équipe de direction serait pertinente.",
         "Growth, performance and business continuity could be at stake. Reflecting on how the leadership team should evolve would be worthwhile."]
      : n >= 2
      ? ["Un risque managérial à explorer", "A leadership risk to explore",
         "Ces signes justifient de s’intéresser à la composition de l’équipe de direction et à sa capacité à répondre aux besoins actuels et futurs de l’entreprise.",
         "These signs warrant a closer look at the leadership team’s makeup and its ability to meet the company’s current and future needs."]
      : n === 1
      ? ["Un risque managérial à considérer", "A leadership risk to consider",
         "Un seul facteur peut compromettre la capacité d’une entreprise à réaliser ses ambitions. Tout dépend du rôle que joue le dirigeant ou de celui que l’équipe de direction sera appelée à jouer.",
         "A single factor can jeopardize a company’s ability to achieve its ambitions. It all depends on the role the executive plays, or the role the leadership team will be called to play."]
      : ["Aucun signe apparent", "No apparent sign",
         "Le risque managérial évolue avec les ambitions de l’entreprise, son environnement et son équipe de direction.",
         "Leadership risk evolves with the company’s ambitions, its environment and its leadership team."];
    // Aucun résultat chiffré : seule la mention « Réponses insuffisantes » reste, au besoin
    const head = make("p", "eco-r-count is-text");
    if (insufficient) head.appendChild(T(make("span"), "Réponses insuffisantes", "Not enough answers"));
    const dots = make("div", "eco-r-dots");
    dots.setAttribute("aria-hidden", "true");
    picks.forEach((k) => dots.appendChild(make("span", k === 0 ? "is-yes" : k === 2 ? "is-unsure" : "is-no")));
    const label = T(make("p", "eco-r-reflect"), R[0], R[1]);
    const txt = T(make("p", "eco-r-invite"), R[2], R[3]);
    // Aucun appel à l’action commercial dans le diagnostic : seulement « Recommencer »
    const again = T(make("button", "eco-q-again"), "Recommencer", "Start over");
    again.type = "button";
    again.addEventListener("click", () => { card.classList.remove("is-result"); picks.fill(null); cur = 0; showQuestion(true); });
    card.classList.add("is-result");
    (insufficient ? [head, dots, label, txt, again] : [dots, label, txt, again]).forEach((e) => body.appendChild(e));
    body.setAttribute("aria-live", "polite");
    again.focus({ preventScroll: true });
  }
  showQuestion(false);
})();

// Services : toute la carte est cliquable (pratique sur téléphone)
document.querySelectorAll("#service .service-card").forEach((card) => {
  const btn = card.querySelector(".service-more");
  if (!btn) return;
  card.addEventListener("click", (e) => { if (!e.target.closest(".service-more")) btn.click(); });
});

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
