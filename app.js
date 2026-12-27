"use strict";
// État : v[id] = avis (3 adore, 2 aime bien, 1 pas pour moi) ; r[id] = repères entendus ; q["étape-question"] = 1 juste, 0 faux
const CLE = "premier-mouvement.v1";
const lire = (cle, def) => { try { return JSON.parse(localStorage.getItem(cle)) || def; } catch { return def; } };
const ecrire = (cle, val) => { try { localStorage.setItem(cle, JSON.stringify(val)); } catch { /* navigation privée */ } };
let etat = Object.assign({ v: {}, r: {}, q: {} }, lire(CLE, {}));
const sauver = () => ecrire(CLE, etat);

const page = document.getElementById("page");
const TOUT = ETAPES.flatMap((e, n) => e.ecoutes.map((o, m) => ({ ...o, n, m, coul: ACTES[e.acte].coul })));
const AVIS = [[3, "J’adore"], [2, "J’aime bien"], [1, "Pas pour moi"]];
const ech = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const duree = id => { const s = DUREES[id] || 0; return s >= 1800 ? Math.round(s / 60) + " min" : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const spotify = o => `https://open.spotify.com/${o.k}/${o.id}`;
const cherche = q => `https://open.spotify.com/search/${encodeURIComponent(q)}`;
const lien = o => `#/etape/${o.n + 1}/${o.m + 1}`;
const faites = n => ETAPES[n].ecoutes.filter(o => etat.v[o.id]).length;
const suivante = () => TOUT.find(o => !etat.v[o.id]);
const image = (n, cl) => DECOR.includes(n + 1) ? `<img class="${cl}" src="img/etape-${String(n + 1).padStart(2, "0")}.jpg" alt="">` : "";
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// Une vraie écriture de rythme : ronde = pas commencé, blanche = en cours, noire = terminé
function note(e, n) {
  const f = faites(n), y = 100 - e.note * 8, haut = e.note < 5;
  const hampe = f ? (haut ? `<path class="hampe" d="M61 ${y - 3}V${y - 50}"/>` : `<path class="hampe" d="M39 ${y + 3}V${y + 50}"/>`) : "";
  const lignes = [0, 1, 2, 3, 4].map(i => `<path class="lignes" d="M0 ${28 + i * 16}H100"/>`).join("");
  return `<svg viewBox="0 0 100 132" preserveAspectRatio="none" aria-hidden="true">${lignes}</svg>
    <svg class="${f === e.ecoutes.length ? "pleine" : ""}" style="margin-top:-132px" viewBox="0 0 100 132" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
    ${hampe}<ellipse class="tete" cx="50" cy="${y}" rx="11" ry="7.5" transform="rotate(-20 50 ${y})"/></svg>`;
}

function accueil() {
  const s = suivante(), nb = TOUT.filter(o => etat.v[o.id]).length;
  const carte = s ? `<a class="suite ${s.coul}" href="${lien(s)}">${image(s.n, "vignette")}
      <span>${nb ? "Votre prochaine écoute" : "Pour commencer"}</span><h2>${ech(s.t)}</h2>
      <div>${ech(s.c)}, ${duree(s.id)}</div><span class="aller">Écouter</span></a>`
    : `<a class="suite prune" href="#/carnet">${image(11, "vignette")}<span>60 écoutes sur 60</span><h2>Bravo, le parcours est terminé</h2><div>Vos coups de cœur vous attendent.</div><span class="aller">Ouvrir le carnet</span></a>`;
  page.innerHTML = `<section class="accueil"><div><h1>La musique classique, une écoute à la fois</h1>
      <p class="chapo">Douze étapes, soixante écoutes. Pour chacune, une histoire et trois choses à entendre. À votre rythme : une étape par semaine, c’est un trimestre.</p></div>${carte}</section>
    <ol class="portee">${ETAPES.map((e, n) => `<li class="${ACTES[e.acte].coul}"><a href="#/etape/${n + 1}">${note(e, n)}
      <div class="nom"><b>${n + 1}. ${ech(e.titre)}</b><small>${faites(n) ? `${faites(n)} sur ${e.ecoutes.length}` : ACTES[e.acte].nom}</small></div></a></li>`).join("")}</ol>
    <p class="legende">Ronde : à découvrir. Blanche : commencée. Noire : terminée. ${nb ? `Vous avez fait ${pluriel(nb, "écoute")} sur ${TOUT.length}.` : "Toutes les étapes sont ouvertes, mais l’ordre aide."}</p>`;
}

function etape(n) {
  const e = ETAPES[n];
  page.innerHTML = `<div class="${ACTES[e.acte].coul}"><a class="retour" href="#/">‹ Parcours</a>
    ${image(n, "bandeau")}<div class="entete"><h1>${n + 1}. ${ech(e.titre)}</h1><p>${ech(e.sous)}</p></div>
    <div class="deux"><section class="notion"><p class="histoire">${ech(e.intro)}</p>
      <h2>${ech(e.notion[0])}</h2><p>${ech(e.notion[1])}</p>
      <p class="geste"><b>À essayer.</b> ${ech(e.geste)}</p></section>
    <ol class="pistes">${e.ecoutes.map((o, m) => `<li class="${etat.v[o.id] ? "fait" : ""}"><a href="#/etape/${n + 1}/${m + 1}"><span class="rond">${etat.v[o.id] ? "✓" : m + 1}</span>
      <span><b>${ech(o.t)}</b><small>${ech(o.c)}, ${ech(o.a)}</small></span><span class="duree">${duree(o.id)}</span></a></li>`).join("")}</ol></div>
    <section class="quiz"><h2>Trois questions avant de continuer</h2><div id="questions"></div></section></div>`;
  const zone = document.getElementById("questions");
  e.quiz.forEach(([q, bonne, f1, f2, exp], i) => {
    const cle = `${n}-${i}`, d = document.createElement("div");
    d.className = "question";
    const ordre = [bonne, f1, f2].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    d.innerHTML = `<p>${ech(q)}</p><div class="choix long">${ordre.map(x => `<button>${ech(x)}</button>`).join("")}</div><p class="explication" aria-live="polite"></p>`;
    const boutons = [...d.querySelectorAll("button")];
    const montrer = choisi => {
      boutons.forEach(b => { b.disabled = true; if (b.textContent === bonne) b.classList.add("bon"); else if (b === choisi) b.classList.add("faux"); });
      d.querySelector(".explication").textContent = (choisi ? (choisi.textContent === bonne ? "Oui. " : "Pas tout à fait. ") : "") + exp;
    };
    boutons.forEach(b => b.onclick = () => { etat.q[cle] = b.textContent === bonne ? 1 : 0; sauver(); montrer(b); });
    if (etat.q[cle] === 1) montrer(null);   // une question ratée se repose à la visite suivante
    zone.append(d);
  });
}

function ecoute(n, m) {
  const e = ETAPES[n], o = e.ecoutes[m], i = TOUT.findIndex(x => x.n === n && x.m === m), apres = TOUT[i + 1];
  const vus = new Set(etat.r[o.id] || []);
  page.innerHTML = `<div class="oeuvre ${ACTES[e.acte].coul}"><a class="retour" href="#/etape/${n + 1}">‹ ${n + 1}. ${ech(e.titre)}</a>
    <div class="entete"><h1>${ech(o.t)}</h1><p class="qui">${ech(o.c)}, ${ech(o.a)}</p></div>
    <div class="deux"><div><section class="lecteur">
        <a class="bouton" href="${spotify(o)}" target="_blank" rel="noopener">Écouter dans Spotify (${duree(o.id)})</a>
        ${navigator.onLine === false ? "" : `<iframe title="Lecteur Spotify : ${ech(o.t)}" height="${o.k === "album" ? 352 : 152}" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" src="https://open.spotify.com/embed/${o.k}/${o.id}"></iframe>`}
        <p>${ech(o.i)}</p>
        <p>Si le lecteur ci-dessus s’arrête après 30 secondes, passez par le bouton : l’app Spotify joue l’œuvre entière.</p></section>${image(n, "decor")}</div>
      <div><p class="histoire">${ech(o.h)}</p>
        <section class="reperes"><h2>À entendre, dans l’ordre</h2>${o.r.map((t, k) => `<button aria-pressed="${vus.has(k)}" class="${vus.has(k) ? "fait" : ""}"><span class="rond">${vus.has(k) ? "✓" : k + 1}</span><span>${ech(t)}</span></button>`).join("")}</section>
        <section class="avis"><h2>Alors ?</h2><div class="choix">${AVIS.map(([v, t]) => `<button data-v="${v}" aria-pressed="${etat.v[o.id] === v}">${t}</button>`).join("")}</div>
          <div class="apres" aria-live="polite"></div></section></div></div></div>`;
  page.querySelectorAll(".reperes button").forEach((b, k) => b.onclick = () => {
    vus.has(k) ? vus.delete(k) : vus.add(k);
    etat.r[o.id] = [...vus]; sauver();
    b.setAttribute("aria-pressed", vus.has(k)); b.classList.toggle("fait", vus.has(k)); b.firstChild.textContent = vus.has(k) ? "✓" : k + 1;
  });
  const bloc = page.querySelector(".apres");
  const suite = () => {
    const v = etat.v[o.id];
    if (!v) { bloc.innerHTML = ""; return; }
    const mot = { 3: "Pour prolonger le plaisir : ", 2: "Dans la même veine : ", 1: "C’est noté, et c’est utile aussi. Pour une seconde chance, un jour : " }[v];
    const fin = m === e.ecoutes.length - 1;
    bloc.innerHTML = `<p>${mot}<a href="${cherche(o.p[1])}" target="_blank" rel="noopener">${ech(o.p[0])}</a>.</p>
      ${fin ? `<a class="bouton" href="#/etape/${n + 1}">Répondre aux trois questions</a>` : ""}
      ${!apres ? `<a class="bouton" href="#/carnet">Ouvrir mon carnet</a>` : fin ? `<a href="#/etape/${apres.n + 1}">Passer à l’étape ${apres.n + 1}</a>` : `<a class="bouton" href="${lien(apres)}">Écoute suivante : ${ech(apres.t)}</a>`}`;
  };
  page.querySelectorAll("[data-v]").forEach(b => b.onclick = () => {
    const v = +b.dataset.v;
    if (etat.v[o.id] === v) delete etat.v[o.id]; else etat.v[o.id] = v;
    sauver();
    page.querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", etat.v[o.id] === +x.dataset.v));
    suite();
  });
  suite();
}

function frise() {
  const d0 = 1650, d1 = 2030, pc = a => (a - d0) / (d1 - d0) * 100;
  // couleur = période où le compositeur a 30 ans
  const epoque = a => ["ocre", "vermillon", "bleu", "vert", "prune"][PERIODES.findIndex(p => a + 30 < p[2])];
  page.innerHTML = `<h1 class="titre-page">Qui vivait quand ?</h1><p class="sous-page">Les ${COMPOSITEURS.length} compositeurs du parcours, de la naissance à la mort. Touchez un nom pour l’écouter.</p>
    <div class="defile"><div class="frise">${PERIODES.map(([t, a, b]) => `<div class="periode" style="left:${pc(a)}%;width:${pc(b) - pc(a)}%">${t}<br>${a}</div>`).join("")}
    ${COMPOSITEURS.map(([nom, a, b]) => {
      const o = TOUT.find(x => x.c === nom), l = pc(b || 2026) - pc(a), court = l < 13;
      return `<div class="vie ${epoque(a)}"><a class="${court ? "court" : ""}" style="left:${pc(a)}%;width:${l}%" href="${lien(o)}" aria-label="${nom}, ${a} – ${b || "aujourd’hui"}">${court ? "" : nom}</a>${court ? `<span style="${a > 1940 ? `right:${100 - pc(a)}%;padding-right:8px` : `left:${pc(b || 2026)}%;padding-left:8px`}">${nom}</span>` : ""}</div>`;
    }).join("")}</div></div>`;
}

function lexique() {
  page.innerHTML = `<h1 class="titre-page">Les mots utiles</h1><p class="sous-page">De quoi lire une pochette ou un programme de concert sans se sentir perdu.</p>
    <dl class="mots">${LEXIQUE.map(([m, d]) => `<div><dt>${ech(m)}</dt><dd>${ech(d)}</dd></div>`).join("")}</dl>`;
}

function carnet() {
  const nb = TOUT.filter(o => etat.v[o.id]).length;
  const justes = Object.values(etat.q).filter(Boolean).length, total = ETAPES.length * 3;
  const ligne = o => `<li class="${o.coul}"><a href="${lien(o)}"><span><b>${ech(o.t)}</b><small>${ech(o.c)}</small></span><span class="duree">${duree(o.id)}</span></a></li>`;
  const groupes = [[3, "Vos coups de cœur"], [2, "Vous aimez bien"], [1, "Pas pour vous, pour l’instant"]]
    .map(([v, t]) => [t, TOUT.filter(o => etat.v[o.id] === v)]).filter(g => g[1].length);
  const pistes = TOUT.filter(o => etat.v[o.id] === 3);
  page.innerHTML = `<div class="carnet"><h1 class="titre-page">Votre carnet</h1>
    <p class="sous-page">${nb ? `${pluriel(nb, "écoute")} sur ${TOUT.length}, ${pluriel(justes, "bonne réponse").replace("bonne réponses", "bonnes réponses")} sur ${total}.` : "Il se remplira tout seul : après chaque écoute, dites ce que vous en avez pensé."}</p>
    ${groupes.map(([t, l]) => `<h2>${t}</h2><ol class="pistes">${l.map(ligne).join("")}</ol>`).join("")}
    ${pistes.length ? `<h2>Et pour aller plus loin</h2><ol class="pistes">${pistes.map(o => `<li><a href="${cherche(o.p[1])}" target="_blank" rel="noopener"><span><b>${ech(o.p[0])}</b><small>Parce que vous adorez : ${ech(o.t)}, ${ech(o.c)}</small></span><span class="duree">Spotify</span></a></li>`).join("")}</ol>` : ""}
    ${nb ? `<button class="discret">Recommencer le parcours à zéro</button>` : `<a class="suite ${suivante().coul}" style="max-width:420px" href="${lien(suivante())}"><h2 style="margin:0">Première écoute</h2><span class="aller">Écouter</span></a>`}</div>`;
  const b = page.querySelector(".discret");
  if (b) b.onclick = () => { if (confirm("Effacer toutes vos écoutes, avis et réponses ?")) { etat = { v: {}, r: {}, q: {} }; sauver(); carnet(); } };
}

function router() {
  const [, vue, a, b] = (location.hash || "#/").split("/"), n = a - 1, m = b - 1;
  const actif = ["frise", "lexique", "carnet"].includes(vue) ? vue : "parcours";
  document.querySelectorAll("[data-nav]").forEach(l => l.dataset.nav === actif ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"));
  if (vue === "frise") frise(); else if (vue === "lexique") lexique(); else if (vue === "carnet") carnet();
  else if (vue === "etape" && ETAPES[n]) ETAPES[n].ecoutes[m] ? ecoute(n, m) : etape(n);
  else accueil();
  scrollTo(0, 0);
  ecrire(CLE + ".vue", { h: location.hash, t: Date.now() });
}
addEventListener("hashchange", () => { router(); page.focus({ preventScroll: true }); });
// iOS peut fermer l'app pendant qu'on écoute dans Spotify : on revient sur la même page (dans les 3 heures)
const vue = lire(CLE + ".vue", null);
if (!location.hash && vue && vue.h && Date.now() - vue.t < 3 * 3600e3) history.replaceState(null, "", vue.h);
router();
if ("serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js").catch(() => {});
