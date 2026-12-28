/* peBs Urlaubsmodus – Karte custom:pebs-urlaubsmodus
 * Oben Reise und Zeiten, darunter Checkliste, Automatik-Info, Heizung mit Ersparnis.
 * Alle Entitäten, Kalender und Batterien kommen aus der Kartenkonfiguration (Dashboard) –
 * hier im Quelltext stehen bewusst keine persönlichen Daten.
 * Abgehakt wird in input_texten (Kürzel mit Komma), deshalb gilt es auf allen Geräten.
 * Eigene Punkte liegen in einer lokalen To-do-Liste und bleiben für die nächste Reise erhalten.
 */
import { PebsPosition, PebsAktualisieren, pebsStand } from "./peBs-urlaubsmodus-bausteine.js?v=1.1.0";
const VERSION = "1.1.0";
const ADAC = "https://www.adac.de/reise-freizeit/ratgeber/reisetipps/maut-europa/";
const LAENDER = {
  DE: ["🇩🇪", "Deutschland"],
  AT: ["🇦🇹", "Österreich", "v", "https://shop.asfinag.at"],
  CH: ["🇨🇭", "Schweiz", "v", ADAC, "Es gibt nur die Jahresvignette."],
  IT: ["🇮🇹", "Italien", "s", ADAC, "Auf einzelnen Strecken ohne Schranken vorher oder kurz danach online zahlen."],
  SI: ["🇸🇮", "Slowenien", "v", ADAC, "Nur als elektronische Vignette."],
  HR: ["🇭🇷", "Kroatien", "s", ADAC, "Das neue Mautsystem ohne Schranken ist verschoben. Vor der Fahrt nachsehen, was gerade gilt."],
  CZ: ["🇨🇿", "Tschechien", "v", ADAC, "Nur als elektronische Vignette."],
  SK: ["🇸🇰", "Slowakei", "v", ADAC, "Nur als elektronische Vignette."],
  HU: ["🇭🇺", "Ungarn", "v", ADAC, "Nur als elektronische Vignette."],
  RO: ["🇷🇴", "Rumänien", "v", ADAC, "Nur als elektronische Vignette."],
  BG: ["🇧🇬", "Bulgarien", "v", ADAC, "Nur als elektronische Vignette."],
  FR: ["🇫🇷", "Frankreich", "s", ADAC],
  ES: ["🇪🇸", "Spanien", "s", ADAC],
  PT: ["🇵🇹", "Portugal", "s", ADAC, "Einige Strecken nur elektronisch, vorher registrieren."],
  PL: ["🇵🇱", "Polen", "s", ADAC],
  GR: ["🇬🇷", "Griechenland", "s", ADAC],
  BA: ["🇧🇦", "Bosnien-Herzegowina", "s", ADAC],
  DK: ["🇩🇰", "Dänemark", "b", ADAC],
  SE: ["🇸🇪", "Schweden", "b", ADAC],
  NL: ["🇳🇱", "Niederlande", "b", ADAC],
  BE: ["🇧🇪", "Belgien", "b", ADAC],
};
const TAG = 86400000, STD = 3600000;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const zahl = (x, n = 0) => Number(x).toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
const kuerzel = (p, s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return p + (h % 46656).toString(36).padStart(3, "0"); };
const datum = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(s || ""); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null; };
const mitternacht = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const tage = (a, b) => Math.round((mitternacht(b) - mitternacht(a)) / TAG);
const uhr = (d) => d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const kurz = (d) => d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
const lang = (d) => d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
const wann = (d, jetzt) => { const n = tage(jetzt, d); return n === 0 ? "heute" : n === 1 ? "morgen" : n === 2 ? "übermorgen" : n === -1 ? "gestern" : lang(d); };
const fuerFeld = (s) => (s || "").slice(0, 16).replace(" ", "T");

class PebsUrlaubsmodus extends HTMLElement {
  static getStubConfig() { return {}; }
  setConfig(c) {
    this.c = c || {};
    this.auf = new Set(["liste", "pack"]);
    this.teile = {};
    this.stat = null; this.termine = null; this.muell = null;
  }
  getCardSize() { return 20; }
  getGridOptions() { return { columns: "full" }; }
  set hass(h) {
    this._h = h;
    if (!this.shadowRoot) this.bauen();
    const s = [this.z("abfahrt"), this.z("rueckkehr")].join();
    if (s !== this._zeiten) { this._zeiten = s; this.holen(); }
    this.abonnieren();
    this.zeichnen();
  }
  /* Eigene Punkte: Die To-do-Liste meldet Änderungen selbst, auch von anderen Geräten. */
  abonnieren() {
    const id = this.e("eigene_punkte");
    if (this._abo || !this.isConnected || !this._h || !id || !this.st(id)) return;
    const abo = (this._abo = this._h.connection.subscribeMessage((m) => {
      if (this._abo !== abo) return;
      this.eigene = (m.items || []).map((x) => this.lesen(x)); this.zeichnen();
    }, { type: "todo/item/subscribe", entity_id: id }));
    abo.catch(() => { if (this._abo === abo) setTimeout(() => { if (this._abo === abo) this._abo = null; }, 30000); });
  }
  lesen(x) {
    const f = (n) => new RegExp(`^${n}: *(.*)$`, "m").exec(x.description || "")?.[1].trim() || "";
    return { uid: x.uid, t: x.summary || "", g: f("Bereich"), diesmal: f("Gilt") === "nur diese Reise", seit: f("Angelegt"), war: f("Bisher"), fertig: x.status === "completed" };
  }
  connectedCallback() { this.abonnieren(); this._t = setInterval(() => this.holen(), 600000); this._m = setInterval(() => this._h && this.zeichnen(), 60000); }
  disconnectedCallback() { clearInterval(this._t); clearInterval(this._m); const abo = this._abo; this._abo = null; abo?.then((u) => u()).catch(() => {}); }

  e(k) { return (this.c.entitaeten || {})[k]; }
  st(id) { return id ? this._h.states[id] : undefined; }
  z(k) { return this.st(this.e(k))?.state; }
  n(id, d = NaN) { const v = parseFloat(this.st(id)?.state); return Number.isFinite(v) ? v : d; }
  text(k) { const v = this.z(k); return !v || v === "unknown" || v === "unavailable" ? "" : v; }
  erledigt(q = "erledigt") { return new Set(this.text(q).split(",").filter(Boolean)); }

  bauen() {
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="alles">
      <div data-t="kopf"></div><div data-t="form"></div><div data-t="nachher"></div>
      <div class="spalten"><div><div data-t="liste"></div><div data-t="pack"></div></div>
      <div><div data-t="heizung"></div><div data-t="info"></div><div data-t="hilfe"></div></div></div></div>`;
    const r = this.shadowRoot;
    PebsPosition.anbinden(r); PebsAktualisieren.anbinden(r);
    r.addEventListener("input", (ev) => { if (ev.target.name === "punkt" && this._np) this._np.text = ev.target.value; });
    // Beim Tippen wird nichts neu gezeichnet, sonst schlösse sich die Tastatur. Danach wird es nachgeholt.
    r.addEventListener("focusout", (ev) => { if (ev.target.name === "punkt") setTimeout(() => this.zeichnen(), 300); });
    r.addEventListener("click", (ev) => this.klick(ev));
    r.addEventListener("submit", (ev) => { ev.preventDefault(); ev.target.dataset.neu ? this.punktSpeichern(false) : this.speichern(); });
    r.addEventListener("toggle", (ev) => { const k = ev.target.dataset?.auf; if (k) ev.target.open ? this.auf.add(k) : this.auf.delete(k); }, true);
  }
  setze(t, html) {
    if (this.teile[t] === html) return;
    const el = this.shadowRoot.querySelector(`[data-t="${t}"]`), aktiv = this.shadowRoot.activeElement;
    if (!this._zwang && aktiv?.name === "punkt" && el.contains(aktiv)) return;
    this.teile[t] = html;
    el.innerHTML = html;
    const f = el.querySelector('[name="punkt"]');
    if (f && this._np) { f.value = this._np.text; if (this._np.fokus) { this._np.fokus = false; f.focus({ preventScroll: true }); } }
  }
  neuZeichnen() { this._zwang = true; try { this.zeichnen(); } finally { this._zwang = false; } }

  async holen() {
    const a = datum(this.z("abfahrt")), r = datum(this.z("rueckkehr"));
    if (!a || !r || !this._h) return;
    const marke = (this._holt = {});
    const start = mitternacht(a).toISOString(), ende = new Date(+mitternacht(r) + TAG).toISOString();
    const fehler = [];
    const kal = async (id, name) => { try { return await this._h.callApi("GET", `calendars/${id}?start=${encodeURIComponent(start)}&end=${encodeURIComponent(ende)}`); } catch (e) { fehler.push(name); return null; } };
    const quellen = this.c.kalender || [];
    const bat = (this.c.batterien || []).map((b) => b.entity);
    const heiz = this.c.ersparnis || {};
    const ws = async (ids, types, d) => { try { return ids.length ? await this._h.callWS({ type: "recorder/statistics_during_period", start_time: new Date(+mitternacht(new Date()) - d * TAG).toISOString(), statistic_ids: ids, period: "day", types }) : {}; } catch (e) { return {}; } };
    const [m, t, b, h] = await Promise.all([
      this.c.abfallkalender ? kal(this.c.abfallkalender, "Abfall") : null,
      Promise.all(quellen.map((q) => kal(q.entity, q.name))),
      ws(bat, ["mean"], 21),
      ws([heiz.strom, heiz.aussen].filter(Boolean), ["change", "mean"], 14),
    ]);
    if (marke !== this._holt) return null;
    if (!fehler.length) this._stand = Date.now();
    this.muell = m; this.termine = t; this.batt = b; this.heiz = h;
    this.zeichnen();
    return fehler;
  }
  /* Knopf „Aktualisieren“: erst die Kalender selbst neu abrufen lassen, dann alles neu lesen und rechnen. */
  aktualisieren(knopf) {
    return PebsAktualisieren.anbinden(this.shadowRoot).aktualisieren(knopf, async () => {
      const ids = [this.c.abfallkalender, ...(this.c.kalender || []).map((q) => q.entity)].filter((x) => this.st(x));
      if (ids.length) await this.dienst("homeassistant", "update_entity", { entity_id: ids });
      const fehler = await this.holen();
      return fehler?.length ? `Kalender nicht erreichbar: ${fehler.join(", ")}` : true;
    });
  }

  /* ---------- Rechnen ---------- */
  prognose(b, r) {
    const jetzt = this.n(b.entity);
    if (!Number.isFinite(jetzt)) return { b, weg: true };
    const werte = (this.batt?.[b.entity] || []).map((x) => x.mean).filter((x) => x != null);
    const minus = [];
    for (let i = 1; i < werte.length; i++) { const d = werte[i - 1] - werte[i]; if (d > -5) minus.push(d); }
    // Mittlerer Verbrauch je Tag; Sprünge nach oben (geladen, neue Batterie) zählen nicht.
    const rate = minus.length > 4 ? Math.max(0, minus.reduce((x, y) => x + y, 0) / minus.length) : (b.rate || 0);
    const dann = Math.max(0, jetzt - rate * Math.max(0, (r - Date.now()) / TAG));
    return { b, jetzt, rate, dann, knapp: dann < (this.c.batterie_grenze || 20) };
  }
  normal() {
    const an = this.z("heizung_abgesenkt") === "on";
    const k = this.n(this.e(an ? "komfort_vorher" : "komfort"), 22), e = this.n(this.e(an ? "eco_vorher" : "eco"), 21);
    return { k, e };
  }
  sparen(grad) {
    const a = datum(this.z("abfahrt")), r = datum(this.z("rueckkehr")), c = this.c.ersparnis || {};
    if (!a || !r) return null;
    const strom = this.heiz?.[c.strom] || [], aussen = new Map((this.heiz?.[c.aussen] || []).map((x) => [x.start, x.mean]));
    const { k, e } = this.normal(), mittel = (k * 14.5 + e * 9.5) / 24;
    const heute = +mitternacht(new Date());
    let kwh = 0, gradtage = 0;
    for (const x of strom) { const t = aussen.get(x.start); if (x.start < heute && x.change != null && t != null) { kwh += x.change; gradtage += Math.max(1, mittel - t); } }
    if (!gradtage) return null;
    const stunden = Math.max(0, (r - a) / STD - this.n(this.e("heizung_vorlauf"), 36));
    const minus = (Math.max(0, k - grad) * 14.5 + Math.max(0, e - grad) * 9.5) / 24;
    const spar = (kwh / gradtage) * minus * (stunden / 24);
    return { kwh: spar, euro: spar * this.n(c.preis, 0.37), stunden };
  }
  tonnen(a) {
    const out = new Map();
    for (const x of this.muell || []) {
      const s = x.start?.date || (x.start?.dateTime || "").slice(0, 10);
      const d = datum(s + " 00:00"); if (!d) continue;
      const k = kuerzel("b", x.summary + s);
      if (!out.has(k)) out.set(k, { k, name: x.summary, d, vorher: d <= mitternacht(a) });
    }
    return [...out.values()].sort((x, y) => x.d - y.d);
  }
  kalenderPunkte(a, r) {
    const weg = (this.c.kalender_ausblenden || []).map((x) => new RegExp(x, "i"));
    const liefer = /liefer|paket|zustell|versand/i, gesehen = new Set(), punkte = [];
    (this.c.kalender || []).forEach((q, i) => {
      const je = new Map();
      for (const x of this.termine?.[i] || []) {
        const ganz = !!x.start?.date;
        const s = ganz ? datum(x.start.date + " 00:00") : new Date(x.start?.dateTime), e = ganz ? datum(x.end.date + " 00:00") : new Date(x.end?.dateTime);
        if (!(s < r && e > a) || (ganz && e - s >= 2 * TAG)) continue; // mehrtägig = die Reise selbst
        const n = (x.summary || "").trim(); if (!n || weg.some((w) => w.test(n))) continue;
        if (!je.has(n)) je.set(n, []);
        je.get(n).push({ s, ganz });
      }
      for (const [n, w] of je) if (w.length >= 4 || gesehen.has(n)) je.delete(n); else gesehen.add(n); // tägliche Erinnerungen weglassen
      const zeit = (w) => w.map((x) => kurz(x.s) + (x.ganz ? "" : " " + uhr(x.s))).join(", ");
      const rest = [];
      for (const [n, w] of je) if (liefer.test(n)) punkte.push({ k: kuerzel("t", n + +w[0].s), t: `Lieferung am ${kurz(w[0].s)}: wer nimmt sie an?`, u: `${n} (Kalender ${q.name})` }); else rest.push([n, w]);
      if (rest.length > 3) punkte.push({ k: kuerzel("t", q.name + rest.map((x) => x[0] + +x[1][0].s).join()), t: `${q.name}: ${rest.length} Termine absagen oder klären`, liste: rest.map(([n, w]) => `${n} – ${zeit(w)}`) });
      else for (const [n, w] of rest) punkte.push({ k: kuerzel("t", n + +w[0].s), t: `${n} – absagen oder verschieben?`, u: `${zeit(w)} (Kalender ${q.name})` });
    });
    return punkte;
  }
  gruppen(a, r) {
    const g = [], c = this.c, auto = this.text("fahrzeug");
    const lampe = (gut, ja, nein) => ({ f: gut ? "gut" : "rot", x: gut ? ja : nein });
    const fenster = (c.fenster || []).map((f) => ({ ...f, z: this.st(f.entity)?.state }));
    const offen = fenster.filter((f) => f.z === "on"), stumm = fenster.filter((f) => !["on", "off"].includes(f.z));
    const tor = this.z("garagentor"), schloss = this.z("schloss");
    g.push({ id: "haus", n: "Haus", i: "🏠", p: [
      { k: "fe", t: "Alle Fenster und Terrassentür kontrollieren", live: [
        ...offen.map((f) => ({ f: "rot", x: `${f.name} ist offen` })),
        ...stumm.map((f) => ({ f: "gelb", x: `${f.name}: Sensor antwortet nicht, selbst nachsehen` })),
        ...(offen.length ? [] : [{ f: "gut", x: `${fenster.length - stumm.length} Kontakte melden zu` }])] },
      { k: "ga", t: "Garagentor zumachen", live: tor ? [lampe(tor === "closed", "ist zu", "ist nicht zu")] : [] },
      { k: "tu", t: "Haustür abschließen", live: schloss ? [lampe(schloss === "locked", "ist abgeschlossen", "ist gerade nicht abgeschlossen")] : [] },
      { k: "he", t: "Herd, Kaffeemaschine und Ladegeräte aus" },
      { k: "na", t: "Nachbarn Bescheid geben", u: "Briefkasten, Pakete, Handynummer für den Notfall" },
      { k: "wa", frei: true, t: "Wasser-Haupthahn zudrehen", hilfe: "Der Haupthahn sperrt das Trinkwasser fürs ganze Haus ab. Er sitzt meist dort, wo die Leitung ins Haus kommt, kurz vor dem Wasserfilter. Platzt ein Schlauch an Wasch- oder Spülmaschine, während niemand da ist, läuft sonst tagelang Wasser. Pflicht ist das nicht: Ihr könnt auch nur die Hähne an den beiden Maschinen zudrehen oder es lassen. Die Heizung läuft weiter, sie hat ihren eigenen Kreislauf. Nicht zudrehen, wenn während des Urlaubs jemand Wasser braucht, etwa zum Blumengießen oder fürs Aquarium." },
    ] });
    const tonnen = this.tonnen(a);
    g.push({ id: "muell", n: "Müll und Küche", i: "🗑️", p: [
      { k: "im", t: "Biomüll und alle Mülleimer im Haus in die Tonnen leeren", u: tonnen.length ? "Bevor die Tonnen rausgehen" : "" },
      ...tonnen.map((x) => ({ k: x.k, t: `${x.name} rausstellen`, u: x.vorher ? `Abholung ${wann(x.d, new Date())}, ${kurz(x.d)}: am Abend vorher raus` : `Abholung ${kurz(x.d)}, da seid ihr weg: Nachbarn bitten` })),
      ...(tonnen.length ? [{ k: "tk", t: "Klären, wer die Tonnen wieder reinstellt" }] : []),
      { k: "ku", t: "Kühlschrank durchsehen und Verderbliches rausnehmen" },
    ] });
    if (c.aquarium) { const w = this.n(c.aquarium); g.push({ id: "aquarium", n: "Aquarium", i: "🐠", p: [
      { k: "af", t: "Füttern klären", u: "Wer füttert wann und wie viel? Futter am besten vorportionieren." },
      { k: "ac", t: "CO₂-Flasche und Wasserstand ansehen", live: Number.isFinite(w) ? [{ f: "gut", x: `Wasser ${zahl(w, 1)} °C` }] : [] }] }); }
    const reise = [];
    if (auto !== "Ohne Auto") {
      const bis = tage(new Date(), a), dauer = tage(a, r) + 1;
      for (const l of this.text("laender").split(",").filter((x) => LAENDER[x] && x !== "DE")) {
        const [f, n, art, link, extra] = LAENDER[l];
        const at = l === "AT" ? `Die 10-Tages-Vignette gilt beim Online-Kauf sofort, Jahres- und 2-Monats-Vignette erst nach 18 Tagen${bis < 18 ? " – dafür ist es online zu spät" : ""}.${dauer > 10 ? ` Ihr seid ${dauer} Tage weg: Für die Rückfahrt braucht ihr eventuell eine zweite.` : ""}` : "";
        reise.push({ k: "v" + l, t: `${f} ${n}: ${art === "v" ? "Vignette kaufen" : art === "s" ? "Maut nach Strecke vorbereiten" : "Maut für Brücken und Tunnel prüfen"}`, u: [art === "v" && auto ? `Für das Kennzeichen vom ${auto}.` : "", at, extra].filter(Boolean).join(" "), link, linkText: l === "AT" ? "Offizieller Shop der ASFINAG" : "Regeln beim ADAC" });
      }
      reise.push({ k: "au", t: `${auto || "Auto"}: ${auto === "MG" ? "laden" : "tanken"}, Reifendruck, Wischwasser, Warnwesten` });
    }
    if (!c.packliste) reise.push({ k: "pa", t: "Ausweise, Führerschein, Krankenkarten, Ladekabel" });
    if (c.mg && auto !== "MG") {
      const ziel = this.n(c.mg.ziel), dach = this.st(c.mg.dach)?.state;
      reise.push({ k: "mg", t: "MG: angesteckt lassen, Ladeziel auf 80 %", u: "Nach der letzten Fahrt umstellen", live: [
        ...(Number.isFinite(ziel) ? [lampe(ziel <= 80, `Ladeziel ${zahl(ziel)} %`, `Ladeziel steht auf ${zahl(ziel)} %`)] : []),
        ...(dach === "on" ? [{ f: "gelb", x: "Schiebedach wird als offen gemeldet, bitte nachsehen" }] : [])] });
    }
    g.push({ id: "reise", n: "Reise", i: "🧳", p: reise });
    const alle = (c.batterien || []).map((b) => this.prognose(b, r)), knapp = alle.filter((x) => x.weg || x.knapp);
    g.push({ id: "batterien", n: "Batterien", i: "🔋", alle, p: knapp.map((x) => ({ k: kuerzel("a", x.b.entity), t: `${x.b.name}: ${x.b.laden ? "aufladen" : "Batterie wechseln"}`, live: [x.weg ? { f: "gelb", x: "meldet sich nicht, vermutlich leer" } : { f: "rot", x: `jetzt ${zahl(x.jetzt)} %, bei der Rückkehr etwa ${zahl(x.dann)} %` }] })) });
    if (c.kalender) g.push({ id: "termine", n: "Termine und Lieferungen", i: "📅", laedt: !this.termine, p: this.kalenderPunkte(a, r) });
    return this.mitEigenen(g);
  }
  mitEigenen(g) {
    for (const x of g) x.p.push(...(this.eigene || []).filter((y) => y.g === x.id).map((y) => this.eigen(y)));
    return g;
  }
  eigen(y) { return { k: "own", uid: y.uid, t: y.t, fertig: y.fertig, diesmal: y.diesmal }; }
  /* Packliste: Bereiche aus der Kartenkonfiguration, dazu eigene Punkte. */
  packen(a, r) {
    const dauer = tage(a, r) + 1, fuell = (s) => String(s || "").replaceAll("{tage}", dauer);
    const g = (this.c.packliste || []).map((b) => ({ id: b.id, n: b.name, i: b.icon || "🧳", p: (b.punkte || []).map((p) => {
      const w = p.live ? this.st(p.live.entity)?.attributes?.[p.live.attribut] : null, nur = p.live?.nur ? new RegExp(p.live.nur, "i") : null;
      return { k: p.k, q: "eingepackt", t: fuell(p.t), u: fuell(p.u), frei: p.frei, live: [].concat(w || []).filter((x) => !nur || nur.test(x)).map((x) => ({ f: "gelb", x: String(x) })) };
    }) }));
    const da = new Set([...g.map((x) => x.id), "haus", "muell", "aquarium", "reise", "batterien", "termine", "nachher", "vergessen"]);
    this.mitEigenen(g);
    const extra = (n, i, f) => { const p = (this.eigene || []).filter(f).map((y) => this.eigen(y)); if (p.length) g.push({ id: "", n, i, p }); };
    extra("Hat früher gefehlt", "💡", (y) => y.g === "vergessen");
    extra("Eigene Punkte", "📝", (y) => !da.has(y.g));
    return g;
  }

  /* ---------- Zeichnen ---------- */
  zeichnen() {
    if (!this.shadowRoot) return;
    const jetzt = new Date(), a = datum(this.z("abfahrt")), r = datum(this.z("rueckkehr")), phase = this.z("phase");
    const an = this.z("modus") === "on", fertig = this.erledigt(), gepackt = this.erledigt("eingepackt");
    const ab = (p) => (p.uid ? p.fertig : (p.q ? gepackt : fertig).has(p.k));
    const nachher = a && r && ((an && phase === "rueckkehr") || (!an && jetzt > a && r - a > 0 && jetzt - r < 3 * TAG && fertig.size));
    if (!an) {
      this.setze("kopf", this._form ? "" : `<div class="leer"><span>Kein Urlaub geplant</span><button data-a="planen" class="haupt">Urlaub planen</button></div>`);
      for (const t of ["liste", "pack", "heizung", "info"]) this.setze(t, "");
    } else if (a && r) {
      const da = tage(jetzt, a), weg = jetzt >= a;
      const gross = phase === "zeiten_pruefen" ? "Rückkehr liegt vor der Abfahrt" : !weg ? `Abfahrt ${wann(a, jetzt)}, ${uhr(a)} Uhr` : phase === "rueckkehr" ? "Willkommen zurück?" : "Ihr seid im Urlaub";
      const ziel = this.text("ziel"), zw = this.text("zwischenziele"), l = this.text("laender").split(",").filter((x) => LAENDER[x]);
      this.setze("kopf", `<div class="kopf ${weg ? "weg" : ""}">
        <div class="gross">${esc(gross)}</div>
        <div class="ziel">${ziel ? "📍 " + esc(ziel) : `<button data-a="aendern" class="geist">Reiseziel eintragen</button>`}</div>
        ${zw ? `<div class="weg-zeile">über ${esc(zw)}</div>` : ""}
        ${l.length ? `<div class="weg-zeile">${l.map((x) => `${LAENDER[x][0]} ${LAENDER[x][1]}`).join(" · ")}</div>` : ""}
        <div class="daten"><div><small>Abfahrt</small><b>${esc(kurz(a))}</b><span>${uhr(a)} Uhr</span></div><div><small>Rückkehr</small><b>${esc(kurz(r))}</b><span>${uhr(r)} Uhr</span></div><div><small>${weg ? "noch" : "Dauer"}</small><b>${weg ? Math.max(0, tage(jetzt, r)) : tage(a, r)}</b><span>Tage</span></div></div>
        ${da > 2 && !weg ? `<div class="weg-zeile">noch ${da} Tage</div>` : ""}
        <div class="knoepfe"><button data-a="aendern" class="geist">Reise ändern</button><button data-a="beenden" class="geist">${this._frage ? "Wirklich beenden?" : weg ? "Wir sind wieder da" : "Urlaub absagen"}</button></div>
        <div class="stand"><button data-a="aktualisieren" data-pebs-ak class="geist"><ha-icon icon="mdi:refresh"></ha-icon> <span>Aktualisieren</span></button><small>${pebsStand(this._stand)}</small></div></div>`);
      this.setze("liste", this.listeHtml("liste", "Checkliste vor der Abfahrt", this.gruppen(a, r), ab, "alles erledigt"));
      this.setze("pack", this.c.packliste ? this.listeHtml("pack", "Packliste: in den Urlaub mitnehmen", this.packen(a, r), ab, "alles eingepackt") : "");
      this.heizungZeichnen(a, r); this.infoZeichnen(a, r, jetzt);
    }
    this.setze("nachher", nachher ? `<div class="karte"><h2>Nach der Rückkehr</h2>${[
      { k: "rw", t: "Heißes Wasser an jeder Dusche und jedem Hahn ein paar Minuten laufen lassen", u: "Vor dem ersten Duschen, bei offenem Fenster. Das Wasser stand tagelang in den Leitungen." },
      { k: "rt", t: "Mülltonnen reinstellen" }, { k: "rb", t: "Briefkasten leeren, Pakete bei den Nachbarn holen" }, { k: "ra", t: "Aquarium ansehen" }, ...(this.eigene || []).filter((y) => y.g === "nachher").map((y) => this.eigen(y))].map((p) => this.punkt(p, ab(p))).join("")}${this.hinzu("nachher")}
      ${this.c.packliste ? `<h3>💡 Hat beim Packen etwas gefehlt?</h3><p class="leise">Jetzt eintragen, dann steht es beim nächsten Urlaub auf der Packliste.</p>${this.hinzu("vergessen")}` : ""}</div>` : "");
    this.setze("hilfe", `<details class="karte" data-auf="hilfe" ${this.auf.has("hilfe") ? "open" : ""}><summary><h2>So funktioniert's</h2></summary>
      <p><b>Planen:</b> Zeiten, Ziel, Zwischenziele und Länder eintragen und speichern. Alles startet von selbst und lässt sich unterwegs ändern. Checkliste, Batterien und Ersparnis werden dann neu gerechnet.</p>
      <p><b>Abhaken:</b> gilt auf allen Geräten. Beim nächsten Urlaub ist alles wieder offen.</p>
      <p><b>Aktualisieren (neu in 1.1):</b> ruft die Kalender neu ab und prüft Termine, Mülltonnen, Batterien und Ersparnis noch einmal. Von selbst passiert das alle 10 Minuten, solange die Seite offen ist. Fenster, Tür und Garagentor sind immer aktuell.</p>
      <p><b>Packliste (neu in 1.1):</b> alles zum Mitnehmen, auch die Diabetes-Sachen. Mengenangaben richten sich nach der Reisedauer.</p>
      <p><b>Hinzufügen (neu in 1.1):</b> unter jedem Bereich. „Für jede Reise“ bleibt gespeichert und steht beim nächsten Urlaub wieder da, „Nur diese Reise“ verschwindet dann. Löschen mit dem ✕ rechts.</p>
      <p><b>Dazulernen (neu in 1.1):</b> Nach der Rückkehr könnt ihr eintragen, was gefehlt hat. Eure Punkte liegen in der To-do-Liste „peBs Urlaub Eigene Punkte“, dort wird auch gezählt, auf wie vielen Reisen sie abgehakt wurden. Claude kann sie auswerten, wenn ihr danach fragt.</p>
      <p><b>Batterien:</b> Der Verbrauch der letzten drei Wochen wird bis zur Rückkehr weitergerechnet. Unter ${this.c.batterie_grenze || 20} % kommt das Gerät auf die Checkliste.</p>
      <p><b>Termine:</b> aus den Familienkalendern, dazu die Abfuhrtermine. Tägliche Erinnerungen und die Reise selbst bleiben weg.</p>
      <p><b>Länder:</b> Auch Länder antippen, durch die ihr nur durchfahrt. Daraus entstehen die Punkte zu Vignette und Maut.</p>
      <p><b>Ersparnis:</b> geschätzt aus dem Heizstrom und der Außentemperatur der letzten 14 Tage und eurem Strompreis. Wird es viel kälter oder wärmer, stimmt sie nur grob.</p>
      <p><b>Ende:</b> sobald das Handy wieder 5 Minuten zu Hause ist (frühestens 12 Stunden nach der Abfahrt) oder mit „Wir sind wieder da“.</p>
      <p class="leise">peBs Urlaubsmodus ${VERSION}</p></details>`);
  }
  listeHtml(id, titel, g, ab, fertigText) {
    const pflicht = g.flatMap((x) => x.p).filter((p) => !p.frei), offen = pflicht.filter((p) => !ab(p)).length;
    return `<details class="karte" data-auf="${id}" ${this.auf.has(id) ? "open" : ""}><summary><h2>${esc(titel)}</h2>${offen ? `<span class="orange">${offen}</span>` : `<span class="fertig">${fertigText}</span>`}</summary>
        <div class="balken"><i style="width:${pflicht.length ? Math.round(100 * (pflicht.length - offen) / pflicht.length) : 0}%"></i></div>
        ${g.map((x) => { const o = x.p.filter((p) => !p.frei && !ab(p)).length; return `<section><h3>${esc(x.i)} ${esc(x.n)}${o ? `<span class="orange">${o}</span>` : ""}</h3>${x.p.map((p) => this.punkt(p, ab(p))).join("")}
          ${x.laedt ? `<p class="leise">Kalender werden gelesen …</p>` : !x.p.some((p) => !p.uid) && (x.alle || x.id === "termine") ? `<p class="gut">${x.alle ? "Alle Batterien reichen bis zur Rückkehr." : "Nichts gefunden, was in den Urlaub fällt."}</p>` : ""}
          ${x.alle ? `<details data-auf="batt" ${this.auf.has("batt") ? "open" : ""}><summary class="klein">Alle ${x.alle.length} Batterien bis zur Rückkehr</summary><table><tr><th>Gerät</th><th>jetzt</th><th>dann etwa</th></tr>${x.alle.slice().sort((p, q) => (p.dann ?? -1) - (q.dann ?? -1)).map((p) => `<tr class="${p.weg || p.knapp ? "knapp" : ""}"><td>${esc(p.b.name)}</td><td>${p.weg ? "–" : zahl(p.jetzt) + " %"}</td><td>${p.weg ? "–" : zahl(p.dann) + " %"}</td></tr>`).join("")}</table></details>` : ""}
          ${x.id ? this.hinzu(x.id) : ""}</section>`; }).join("")}</details>`;
  }
  /* Knopf „Hinzufügen“ und das Feld dazu, direkt unter dem Bereich */
  hinzu(g) {
    if (!this.st(this.e("eigene_punkte"))) return "";
    const n = this._np?.g === g ? this._np : null;
    if (!n) return `<button class="plus" data-a="hinzu" data-g="${esc(g)}">+ Hinzufügen</button>`;
    return `<form class="neu" data-neu="1"><span class="feld"><input name="punkt" maxlength="200" placeholder="Was soll auf die Liste?" aria-label="Neuer Punkt" autocomplete="off" enterkeyhint="done"><button type="button" data-leer="punkt" aria-label="Feld leeren">✕</button></span>
      <div class="knoepfe"><button type="submit" class="haupt ${n.laeuft ? "laeuft" : ""}" ${n.laeuft ? "disabled" : ""}>${n.laeuft ? "wird gespeichert …" : "Für jede Reise"}</button><button type="button" data-a="diesmal" ${n.laeuft ? "disabled" : ""}>Nur diese Reise</button><button type="button" data-a="hinzu-zu">Fertig</button></div>
      ${n.fehler ? `<div class="fehler" role="alert">${esc(n.fehler)}</div>` : n.ok ? `<div class="gespeichert" role="status">✓ „${esc(n.ok)}“ gespeichert</div>` : ""}</form>`;
  }
  punkt(p, x) {
    if (p.uid) {
      const weg = this._weg === p.uid;
      return `<div class="punkt ${x ? "ab" : ""} eigen"><button data-k="own" data-uid="${esc(p.uid)}" role="checkbox" aria-checked="${x}" aria-label="${esc(p.t)}"><i></i></button><div><div class="t" data-k="own" data-uid="${esc(p.uid)}">${esc(p.t)}${p.diesmal ? ` <em>nur diese Reise</em>` : ""}</div></div>
        <button class="weg-knopf ${weg ? "sicher" : ""}" data-a="entfernen" data-g="${esc(p.uid)}" aria-label="${esc(p.t)} löschen">${weg ? "Löschen?" : "✕"}</button></div>`;
    }
    const q = p.q ? ` data-q="${p.q}"` : "";
    return `<div class="punkt ${x ? "ab" : ""}"><button data-k="${p.k}"${q} role="checkbox" aria-checked="${x}" aria-label="${esc(p.t)}"><i></i></button><div><div class="t" data-k="${p.k}"${q}>${esc(p.t)}${p.frei ? ` <em>freiwillig</em>` : ""}</div>
      ${x ? "" : `${(p.live || []).map((l) => `<div class="live ${l.f}">${esc(l.x)}</div>`).join("")}${p.u ? `<div class="u">${esc(p.u)}</div>` : ""}${p.liste ? `<ul>${p.liste.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${p.link ? `<a href="${p.link}" target="_blank" rel="noopener">${esc(p.linkText)}</a>` : ""}
      ${p.hilfe ? `<details data-auf="h${p.k}" ${this.auf.has("h" + p.k) ? "open" : ""}><summary class="klein">Was ist das und wozu?</summary><div class="u">${esc(p.hilfe)}</div></details>` : ""}`}</div></div>`;
  }
  heizungZeichnen(a, r) {
    const g = this.n(this.e("heizung"), 18), s = this.sparen(g), { k, e } = this.normal();
    this.setze("heizung", `<div class="karte"><h2>Heizung im Urlaub</h2><div class="regler"><button data-a="kaelter" aria-label="Kälter" ${g <= 15 ? "disabled" : ""}>−</button><b>${zahl(g, g % 1 ? 1 : 0)} °C</b><button data-a="waermer" aria-label="Wärmer" ${g >= 21 ? "disabled" : ""}>+</button></div>
      <div class="spar">${s ? `Spart etwa <b>${zahl(s.euro)} €</b> <span>(${zahl(s.kwh)} kWh Strom)</span>` : "Ersparnis wird gerechnet …"}</div>
      <div class="wahl">${[15, 16, 17, 18, 19, 20].map((x) => { const y = this.sparen(x); return `<button data-grad="${x}" class="${x === g ? "an" : ""}">${x} °C<small>${y ? "≈ " + zahl(y.euro) + " €" : ""}</small></button>`; }).join("")}</div>
      <p class="leise">Raum-Sollwert der Wärmepumpe, sonst ${zahl(k)} °C tagsüber und ${zahl(e)} °C nachts. ${this.n(this.e("heizung_vorlauf"), 36)} Stunden vor der Rückkehr läuft sie wieder normal.</p>
      ${g < 17 ? `<div class="live gelb">So tief ausgekühlt reichen ${this.n(this.e("heizung_vorlauf"), 36)} Stunden womöglich nicht, bis es überall wieder warm ist.</div>` : ""}</div>`);
  }
  infoZeichnen(a, r, jetzt) {
    const hv = new Date(r - this.n(this.e("heizung_vorlauf"), 36) * STD), wv = new Date(r - this.n(this.e("warmwasser_vorlauf"), 12) * STD), leg = new Date(r - 3.6 * STD), g = this.n(this.e("heizung"), 18);
    const licht = this.z("licht") === "on", auf = this.z("aufschliessen");
    const zeile = (d, t) => `<li class="${jetzt >= d ? "war" : ""}"><time>${esc(kurz(d))}<br>${uhr(d)}</time><div>${t}</div></li>`;
    this.setze("info", `<div class="karte"><h2>Das passiert automatisch</h2><p class="leise">Nur zur Info, hier ist nichts abzuhaken.</p><ol class="zeit">
      ${zeile(a, `<b>Heizung auf ${zahl(g, g % 1 ? 1 : 0)} °C, Warmwasser aus.</b> Die Thermostate bleiben offen. Die Legionellen-Automatik und der Lernmodus der Räume pausieren.`)}
      ${zeile(a, `<b>Morgens wird nicht aufgeschlossen.</b> Dafür wird euer Schalter „Haustür aufschließen aktiv?“ aus- und nach dem Urlaub wieder eingeschaltet. Er steht gerade auf ${auf === "on" ? "an" : "aus"}.`)}
      ${zeile(new Date(+a + STD / 2), `<b>Haustür wird abgeschlossen</b>, falls sie noch offen ist. Das abendliche Zuschließen läuft wie immer weiter.`)}
      ${zeile(hv, `<b>Heizung wieder normal.</b>`)}
      ${zeile(wv, `<b>Warmwasser wieder normal.</b>`)}
      ${zeile(leg, `<b>Warmwasser auf 60 °C</b> gegen Legionellen, fertig kurz vor eurer Ankunft.`)}
      ${zeile(r, `<b>Ihr seid zurück.</b> Ist nach 2 Stunden niemand da, kommt eine Nachfrage aufs Handy.`)}</ol>
      <h3>💡 Licht wie bewohnt <button data-a="licht" class="schalter ${licht ? "an" : ""}" role="switch" aria-checked="${licht}" aria-label="Licht wie bewohnt"><i></i></button></h3>
      <p>${esc(this.c.licht_text || "Abends gehen Lampen zu wechselnden Zeiten an und aus.")}</p>
      <h3>🔔 Meldung an ${esc(this.c.meldung_an || "euch")}</h3><p>${esc(this.c.meldung_text || "")}</p></div>`);
  }

  /* ---------- Bedienen ---------- */
  dienst(d, s, data) { return this._h.callService(d, s, data); }
  async klick(ev) {
    const el = ev.composedPath().find((x) => x.dataset && (x.dataset.k || x.dataset.a || x.dataset.grad || x.dataset.l || x.dataset.leer));
    if (!el) return;
    const { k, a, grad, l, leer } = el.dataset;
    if (leer) { ev.preventDefault(); const f = this.shadowRoot.querySelector(`[name="${leer}"]`); f.value = ""; if (leer === "punkt" && this._np) this._np.text = ""; f.focus(); return; }
    if (l) { ev.preventDefault(); el.classList.toggle("an"); el.setAttribute("aria-pressed", el.classList.contains("an")); return; }
    if (k === "own") {
      const p = (this.eigene || []).find((y) => y.uid === el.dataset.uid);
      return p && this.dienst("todo", "update_item", { entity_id: this.e("eigene_punkte"), item: p.uid, status: p.fertig ? "needs_action" : "completed" });
    }
    if (k) {
      const feld = el.dataset.q || "erledigt", s = this.erledigt(feld); s.has(k) ? s.delete(k) : s.add(k);
      let v = [...s].join(",");
      if (v.length > 255) { // alte Kürzel wegräumen, die es in dieser Liste nicht mehr gibt
        const da = new Set([...this.shadowRoot.querySelectorAll("button[data-k]")].map((x) => x.dataset.k)); v = [...s].filter((x) => da.has(x)).join(",").slice(0, 255);
      }
      return this.dienst("input_text", "set_value", { entity_id: this.e(feld), value: v });
    }
    if (grad) return this.dienst("input_number", "set_value", { entity_id: this.e("heizung"), value: +grad });
    if (a === "kaelter" || a === "waermer") return this.dienst("input_number", "set_value", { entity_id: this.e("heizung"), value: Math.min(21, Math.max(15, this.n(this.e("heizung"), 18) + (a === "waermer" ? 0.5 : -0.5))) });
    if (a === "licht") return this.dienst("input_boolean", "toggle", { entity_id: this.e("licht") });
    if (a === "aktualisieren") return this.aktualisieren(el);
    if (a === "hinzu") { this._np = { g: el.dataset.g, text: "", fokus: true }; return this.neuZeichnen(); }
    if (a === "hinzu-zu") { this._np = null; return this.neuZeichnen(); }
    if (a === "diesmal") return this.punktSpeichern(true);
    if (a === "entfernen") {
      const uid = el.dataset.g;
      clearTimeout(this._wegUhr);
      if (this._weg !== uid) { this._weg = uid; this._wegUhr = setTimeout(() => { this._weg = null; this.zeichnen(); }, 5000); return this.zeichnen(); }
      this._weg = null;
      return this.dienst("todo", "remove_item", { entity_id: this.e("eigene_punkte"), item: [uid] });
    }
    if (a === "planen" || a === "aendern") { this.formular(a === "planen"); return; }
    if (a === "abbrechen") { this._form = false; this.setze("form", ""); this.zeichnen(); return; }
    if (a === "beenden") {
      if (!this._frage) { this._frage = setTimeout(() => { this._frage = null; this.zeichnen(); }, 5000); this.zeichnen(); return; }
      clearTimeout(this._frage); this._frage = null;
      return this.dienst("input_boolean", "turn_off", { entity_id: this.e("modus") });
    }
  }
  async punktSpeichern(diesmal) {
    const n = this._np;
    if (!n || n.laeuft) return;
    const t = n.text.trim();
    n.ok = n.fehler = "";
    if (!t) n.fehler = "Bitte erst etwas eintragen.";
    else if ((this.eigene || []).some((y) => y.g === n.g && y.t.toLowerCase() === t.toLowerCase())) n.fehler = "Das steht schon auf der Liste.";
    if (n.fehler) { n.fokus = true; return this.neuZeichnen(); }
    n.laeuft = true; this.neuZeichnen();
    try {
      const reise = this.text("ziel");
      await this.dienst("todo", "add_item", { entity_id: this.e("eigene_punkte"), item: t, description: [`Bereich: ${n.g}`, `Gilt: ${diesmal ? "nur diese Reise" : "jede Reise"}`, `Angelegt: ${new Date().toLocaleDateString("de-DE")}${reise ? ", " + reise : ""}`].join("\n") });
      n.ok = t; n.text = "";
    } catch (e) { n.fehler = "Speichern hat nicht geklappt: " + (e?.message || e); }
    n.laeuft = false; n.fokus = true;
    if (this._np === n) this.neuZeichnen();
  }
  /* Neue Reise: eigene Punkte wieder öffnen, einmalige löschen. „Bisher“ hält fest, was je Reise abgehakt war. */
  async neueReise() {
    const id = this.e("eigene_punkte");
    if (!this.st(id)) return;
    const liste = this.eigene || [], einmal = liste.filter((y) => y.diesmal).map((y) => y.uid);
    if (einmal.length) await this.dienst("todo", "remove_item", { entity_id: id, item: einmal });
    for (const y of liste.filter((z) => !z.diesmal)) {
      const [, x, n] = /^(\d+) von (\d+)/.exec(y.war) || [0, 0, 0];
      await this.dienst("todo", "update_item", { entity_id: id, item: y.uid, status: "needs_action", description: [`Bereich: ${y.g}`, "Gilt: jede Reise", ...(y.seit ? [`Angelegt: ${y.seit}`] : []), `Bisher: ${+x + (y.fertig ? 1 : 0)} von ${+n + 1} Reisen abgehakt`].join("\n") });
    }
  }
  formular(neu) {
    this._form = true; this._neu = neu;
    const b = new Date(Date.now() + 7 * TAG), f = (d, h) => { d.setHours(h, 0, 0, 0); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
    const l = new Set(neu ? [] : this.text("laender").split(","));
    const feld = (n, t, v, p) => `<label>${t}<span class="feld"><input name="${n}" value="${esc(v)}" placeholder="${esc(p)}" maxlength="250"><button type="button" data-leer="${n}" aria-label="${t} leeren">✕</button></span></label>`;
    this.teile.form = null;
    this.setze("form", `<form class="karte"><h2>${neu ? "Urlaub planen" : "Reise ändern"}</h2><div class="zwei">
      <label>Abfahrt<input type="datetime-local" name="abfahrt" required value="${neu ? f(b, 10) : fuerFeld(this.z("abfahrt"))}"></label>
      <label>Rückkehr zu Hause<input type="datetime-local" name="rueckkehr" required value="${neu ? f(new Date(+b + 7 * TAG), 16) : fuerFeld(this.z("rueckkehr"))}"></label></div>
      ${feld("ziel", "Wohin fahrt ihr?", neu ? "" : this.text("ziel"), "z. B. Istrien, Kroatien")}
      ${feld("zwischenziele", "Zwischenziele", neu ? "" : this.text("zwischenziele"), "z. B. Gardasee (1 Woche), Ljubljana")}
      <label>Unterwegs mit<select name="fahrzeug">${(this.st(this.e("fahrzeug"))?.attributes.options || []).map((o) => `<option ${o === this.z("fahrzeug") ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>
      <fieldset><legend>Länder, auch zur Durchfahrt</legend>${Object.entries(LAENDER).filter(([x]) => x !== "DE").map(([x, y]) => `<button type="button" data-l="${x}" class="${l.has(x) ? "an" : ""}" aria-pressed="${l.has(x)}">${y[0]} ${y[1]}</button>`).join("")}</fieldset>
      <div class="fehler" role="alert"></div><div class="knoepfe"><button type="submit" class="haupt">${neu ? "Speichern und einschalten" : "Speichern"}</button><button type="button" data-a="abbrechen">Abbrechen</button></div></form>`);
    this.zeichnen();
    PebsPosition.zeigen(this.shadowRoot.querySelector("form.karte"));
  }
  async speichern() {
    const f = this.shadowRoot.querySelector("form.karte"), w = (n) => f.querySelector(`[name="${n}"]`).value.trim(), fehler = f.querySelector(".fehler"), knopf = f.querySelector('[type="submit"]');
    if (!(datum(w("rueckkehr")) > datum(w("abfahrt")))) { fehler.textContent = "Die Rückkehr muss nach der Abfahrt liegen."; return; }
    if (this._neu && datum(w("rueckkehr")) < new Date()) { fehler.textContent = "Die Rückkehr liegt in der Vergangenheit."; return; }
    knopf.disabled = true; knopf.classList.add("laeuft"); knopf.textContent = "wird gespeichert …"; fehler.textContent = "";
    try {
      const l = [...f.querySelectorAll("[data-l].an")].map((x) => x.dataset.l).join(",");
      const zeit = (n) => w(n).replace("T", " ") + ":00";
      await Promise.all([
        this.dienst("input_text", "set_value", { entity_id: this.e("ziel"), value: w("ziel") }),
        this.dienst("input_text", "set_value", { entity_id: this.e("zwischenziele"), value: w("zwischenziele") }),
        this.dienst("input_text", "set_value", { entity_id: this.e("laender"), value: l }),
        this.dienst("input_select", "select_option", { entity_id: this.e("fahrzeug"), option: w("fahrzeug") }),
        this.dienst("input_datetime", "set_datetime", { entity_id: this.e("abfahrt"), datetime: zeit("abfahrt") }),
        this.dienst("input_datetime", "set_datetime", { entity_id: this.e("rueckkehr"), datetime: zeit("rueckkehr") }),
      ]);
      if (this._neu) {
        await this.dienst("input_text", "set_value", { entity_id: this.e("erledigt"), value: "" });
        if (this.e("eingepackt")) await this.dienst("input_text", "set_value", { entity_id: this.e("eingepackt"), value: "" });
        await this.neueReise();
        await this.dienst("input_boolean", "turn_on", { entity_id: this.e("modus") });
      }
      this._form = false; this.setze("form", `<div class="gespeichert">✓ Gespeichert</div>`);
      setTimeout(() => { if (!this._form) this.setze("form", ""); }, 2500);
      this.zeichnen();
    } catch (e) { fehler.textContent = "Speichern hat nicht geklappt: " + (e?.message || e); knopf.disabled = false; knopf.classList.remove("laeuft"); knopf.textContent = "Noch einmal versuchen"; }
  }
}
const CSS = `
:host{display:block;color:var(--primary-text-color);user-select:text;-webkit-user-select:text}
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}button{cursor:pointer}
.alles{display:grid;gap:12px;font-size:15px;line-height:1.45}.alles>div:empty,.spalten>div>div:empty{display:none}
.spalten{display:grid;gap:12px;align-items:start}.spalten>div{display:grid;gap:12px;min-width:0}
@media(min-width:900px){.spalten{grid-template-columns:3fr 2fr}}
.karte{background:var(--ha-card-background,var(--card-background-color));border:1px solid var(--divider-color);border-radius:14px;padding:16px}
h2{font-size:19px;line-height:1.25;margin:0;font-weight:650}h3{font-size:16px;margin:18px 0 4px;display:flex;align-items:center;gap:8px}
summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;min-height:32px}summary::-webkit-details-marker{display:none}
summary::after{content:"";width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin-left:auto;margin-right:4px;opacity:.6;flex:none}details[open]>summary::after{transform:rotate(225deg)}
summary.klein{font-size:14px;color:var(--primary-color);display:inline-flex}
p{margin:6px 0}.leise,.u{color:var(--secondary-text-color);font-size:14px}.gut{color:var(--success-color,#2e7d32)}
.orange{background:#ef6c00;color:#fff;border-radius:99px;min-width:22px;padding:1px 7px;font-size:13px;font-weight:700;text-align:center}.fertig{color:var(--success-color,#2e7d32);font-size:14px}
.leer{display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--secondary-text-color);padding:4px}
.haupt{background:var(--primary-color);color:var(--text-primary-color,#fff);border:0;border-radius:10px;padding:10px 16px;font-weight:600}
.kopf{background:#0b4f6c;color:#fff;border-radius:18px;padding:22px 20px}.kopf.weg{background:#1b5e3b}
.gross{font-size:clamp(27px,7.5vw,44px);line-height:1.1;font-weight:800;letter-spacing:-.01em}
.ziel{font-size:clamp(20px,5.4vw,28px);font-weight:700;line-height:1.25;margin-top:10px}.weg-zeile{font-size:16px;margin-top:4px;opacity:.92}
.daten{display:flex;flex-wrap:wrap;gap:10px 28px;margin-top:16px}.daten div{display:grid}.daten small{font-size:13px;opacity:.85}.daten b{font-size:22px;line-height:1.2}
.knoepfe{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.geist{background:rgba(255,255,255,.16);border:0;color:#fff;border-radius:10px;padding:9px 14px;font-size:15px}
.balken{height:8px;border-radius:9px;background:var(--divider-color);overflow:hidden;margin-top:10px}.balken i{display:block;height:100%;background:var(--success-color,#2e7d32)}
.punkt{display:grid;grid-template-columns:44px 1fr;padding:4px 0}.punkt+.punkt{border-top:1px solid var(--divider-color)}
.punkt>div{padding:9px 0;min-width:0}.punkt>button{background:none;border:0;width:44px;height:44px;padding:0;display:grid;place-items:center start}
.punkt>button i{width:25px;height:25px;border:2px solid var(--secondary-text-color);border-radius:50%;display:block}
.ab>button i{background:var(--success-color,#2e7d32);border-color:var(--success-color,#2e7d32);position:relative}.ab>button i::after{content:"";position:absolute;left:7px;top:3px;width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}
.t{cursor:pointer;font-weight:500}.ab .t{color:var(--secondary-text-color);text-decoration:line-through;font-weight:400}.t em{font-style:normal;font-size:13px;font-weight:400;color:var(--secondary-text-color)}
.live{font-size:14px;padding-left:16px;position:relative}.live::before{content:"";position:absolute;left:0;top:.45em;width:9px;height:9px;border-radius:50%;background:currentColor}
.live.gut{color:var(--success-color,#2e7d32)}.live.rot{color:var(--error-color,#c62828)}.live.gelb{color:var(--warning-color,#b26a00)}
ul{margin:4px 0;padding-left:18px;font-size:14px;color:var(--secondary-text-color)}a{color:var(--primary-color);font-size:14px}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:right;padding:5px 4px;border-bottom:1px solid var(--divider-color)}th:first-child,td:first-child{text-align:left}th{font-weight:500;color:var(--secondary-text-color)}.knapp td{color:var(--error-color,#c62828);font-weight:600}
.regler{display:flex;align-items:center;justify-content:center;gap:22px;margin:12px 0 4px}.regler b{font-size:34px;min-width:120px;text-align:center}.regler button{width:46px;height:46px;border-radius:50%;border:1px solid var(--divider-color);background:var(--secondary-background-color);font-size:24px;line-height:1}.regler button:disabled{opacity:.35}
.spar{text-align:center;font-size:17px}.spar span{color:var(--secondary-text-color);font-size:14px}
.wahl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.wahl button{border:1px solid var(--divider-color);background:none;border-radius:10px;padding:8px 4px;display:grid}.wahl small{color:var(--secondary-text-color)}.wahl .an{border-color:var(--primary-color);box-shadow:inset 0 0 0 1px var(--primary-color);font-weight:700}
.zeit{list-style:none;padding:0;margin:10px 0}.zeit li{display:grid;grid-template-columns:78px 1fr;gap:10px;padding:8px 0;border-top:1px solid var(--divider-color)}.zeit time{font-size:14px;color:var(--secondary-text-color)}.zeit .war time::after{content:" ✓";color:var(--success-color,#2e7d32)}
.schalter{margin-left:auto;width:48px;height:28px;border-radius:99px;border:0;background:var(--disabled-text-color,#9e9e9e);padding:3px;flex:none}.schalter i{display:block;width:22px;height:22px;border-radius:50%;background:#fff}.schalter.an{background:var(--primary-color)}.schalter.an i{margin-left:20px}
form{display:grid;gap:14px}form label{display:grid;gap:5px;font-size:14px;color:var(--secondary-text-color)}form input,form select{width:100%;padding:11px;border-radius:10px;border:1px solid var(--divider-color);background:var(--secondary-background-color);color:var(--primary-text-color);font-size:16px;min-width:0}
.zwei{display:grid;gap:12px}@media(min-width:560px){.zwei{grid-template-columns:1fr 1fr}}.feld{position:relative;display:block}.feld input{padding-right:42px}.feld button{position:absolute;right:0;top:0;height:100%;width:42px;border:0;background:none}
fieldset{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}legend{font-size:14px;color:var(--secondary-text-color);margin-bottom:6px}fieldset button,form .knoepfe button:not(.haupt){border:1px solid var(--divider-color);background:none;border-radius:99px;padding:8px 12px}fieldset .an{background:var(--primary-color);color:var(--text-primary-color,#fff);border-color:transparent}
form .knoepfe{margin:0}.fehler{color:var(--error-color,#c62828)}.fehler:empty{display:none}.laeuft{animation:blink 1s infinite alternate}@keyframes blink{to{opacity:.45}}.gespeichert{color:var(--success-color,#2e7d32);font-weight:600;padding:4px}
.stand{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:12px}.stand button{display:inline-flex;align-items:center;gap:6px;min-height:44px}.stand small{font-size:14px;opacity:.92}.stand ha-icon{--mdc-icon-size:20px}
.stand .pebs-ak-grund{color:#fff;font-size:14px}
.plus{border:1px dashed var(--divider-color);background:none;color:var(--primary-color);border-radius:10px;padding:8px 14px;min-height:44px;margin-top:6px}
.neu{gap:10px;padding:10px;margin-top:6px;border-radius:12px;background:var(--secondary-background-color)}.neu input{background:var(--card-background-color)}.neu .knoepfe button{min-height:44px}
.eigen{grid-template-columns:44px 1fr auto}.punkt>button.weg-knopf{width:auto;min-width:44px;place-items:center;padding:0 8px;color:var(--secondary-text-color)}.punkt>button.weg-knopf.sicher{color:var(--error-color,#c62828);font-weight:600}
.t{overflow-wrap:anywhere}
button:focus-visible,summary:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid var(--primary-color);outline-offset:2px}@media(prefers-reduced-motion:reduce){.laeuft{animation:none}}
`;
if (!customElements.get("pebs-urlaubsmodus")) customElements.define("pebs-urlaubsmodus", PebsUrlaubsmodus);
window.customCards = window.customCards || [];
window.customCards.push({ type: "pebs-urlaubsmodus", name: "peBs Urlaubsmodus", description: "Urlaub planen: Checkliste, Automatik, Heizung mit Ersparnis" });
