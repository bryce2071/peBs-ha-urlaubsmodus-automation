/* peBs Urlaubsmodus – Karte custom:pebs-urlaubsmodus
 * Oben Reise und Zeiten, darunter Checkliste, Automatik-Info, Heizung mit Ersparnis.
 * Alle Entitäten, Kalender und Batterien kommen aus der Kartenkonfiguration (Dashboard) –
 * hier im Quelltext stehen bewusst keine persönlichen Daten.
 * Abgehakt wird in input_texten (Kürzel mit Komma), deshalb gilt es auf allen Geräten.
 * Etappen (Zwischenziele mit Datum) liegen in einer zweiten lokalen To-do-Liste.
 * Eigene Punkte liegen in einer lokalen To-do-Liste und bleiben für die nächste Reise erhalten.
 * Geänderte und gelöschte feste Punkte liegen in einer dritten To-do-Liste (peBs-urlaubsmodus-aendern.js).
 */
import { PebsPosition, PebsAktualisieren, PebsLeeren, pebsStand } from "./peBs-urlaubsmodus-bausteine.js?v=1.2.0";
import { PebsKlappen, PebsLeiste } from "./peBs-urlaubsmodus-leiste.js?v=1.5.0";
import { PebsWeitergeben } from "./peBs-urlaubsmodus-weitergeben.js?v=1.2.0";
import { losTeil } from "./peBs-urlaubsmodus-los.js?v=1.4.0";
import { aendernTeil } from "./peBs-urlaubsmodus-aendern.js?v=1.4.0";
import { CSS } from "./peBs-urlaubsmodus-stil.js?v=1.5.0";
const VERSION = "1.6.0";
const QUELLE = "peBs Urlaubsmodus";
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
const TIPPFELD = new Set(["punkt", "atext", "azusatz"]);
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
const tagText = (s) => { const d = datum((s || "") + " 00:00"); return d ? kurz(d) : ""; };
const fuerFeld = (s) => (s || "").slice(0, 16).replace(" ", "T");

// Ab 1.6.0 schreibt der Karten-Editor die Packliste flach: packbereiche und packpunkte (Punkt → Bereich über den Namen).
// Die Karte rechnet weiter mit packliste (Bereiche mit punkten darin), die alte Schreibweise gilt weiter.
function packAusFeldern(c) {
  if (!Array.isArray(c.packpunkte)) return c;
  const klein = (s) => String(s || "").trim().toLowerCase();
  const liste = (c.packbereiche || []).filter((b) => b?.name).map((b) => ({ ...b, id: b.id || kuerzel("b", b.name), punkte: [] }));
  for (const p of c.packpunkte) {
    if (!p?.t) continue;
    let b = liste.find((x) => klein(x.name) === klein(p.bereich) || x.id === p.bereich);
    if (!b) liste.push((b = { id: kuerzel("b", p.bereich || "Sonstiges"), name: p.bereich || "Sonstiges", punkte: [] }));
    b.punkte.push({ ...p, k: p.k || kuerzel("f", p.t), monate: p.monate?.length ? p.monate.map(Number) : undefined,
      live: p.live_entity ? { entity: p.live_entity, attribut: p.live_attribut, nur: p.live_nur } : p.live });
  }
  return { ...c, packliste: liste };
}

// ------------------------------------------------------------------ Felder im Karten-Editor (gleich in allen peBs-Karten)
// Macht alle Einstellungen einer Karte im Editor von Home Assistant als Felder änderbar, ohne Code. Karten geben
// PebsFelder.form([...]) in getConfigForm() zurück, Zeilen einer Entitäten-Karte PebsFelder.element([...]) in getConfigElement()
// (dort kennt Home Assistant getConfigForm nicht). Lange Listen immer ans Ende, Überschriften und Farben nach oben.
// Keine Listen in Listen: Home Assistant öffnet je Eintrag ein Fenster, ein zweites darin geht nicht zuverlässig.
class PebsFelder {
  static feld(name, label, selector, hilfe = "", mehr = {}) { return { name, label, selector, hilfe, ...mehr }; }
  static text(name, label, hilfe, mehr) { return PebsFelder.feld(name, label, { text: {} }, hilfe, mehr); }
  static langtext(name, label, hilfe) { return PebsFelder.feld(name, label, { text: { multiline: true } }, hilfe); }
  static texte(name, label, hilfe) { return PebsFelder.feld(name, label, { text: { multiple: true } }, hilfe); }
  static zahl(name, label, min, max, einheit, hilfe, step = 1) {
    return PebsFelder.feld(name, label, { number: { min, max, step, mode: "box", ...(einheit ? { unit_of_measurement: einheit } : {}) } }, hilfe);
  }
  static schalter(name, label, hilfe) { return PebsFelder.feld(name, label, { boolean: {} }, hilfe); }
  static symbol(name, label) { return PebsFelder.feld(name, label, { icon: {} }); }
  static entitaet(name, label, domain, hilfe, mehr) {
    return PebsFelder.feld(name, label, { entity: domain ? { filter: { domain } } : {} }, hilfe, mehr);
  }
  static wahl(name, label, werte, hilfe, mehr = {}) {
    return PebsFelder.feld(name, label, { select: { mode: "dropdown", options: werte.map(([value, text]) => ({ value: String(value), label: text })), ...mehr } }, hilfe);
  }
  static liste(name, label, titel, zweite, felder, hilfe) {
    const fields = Object.fromEntries(felder.map((f) => [f.name, { label: f.label, selector: f.selector, ...(f.required ? { required: true } : {}) }]));
    return PebsFelder.feld(name, label, { object: { multiple: true, label_field: titel, ...(zweite ? { description_field: zweite } : {}), fields } }, hilfe);
  }
  // Aufklappbare Gruppe; mit name liegen die Werte darin unter diesem Namen, sonst direkt in der Karte
  static gruppe(name, title, icon, schema, offen = false) {
    return { name: name || title, type: "expandable", title, icon, expanded: offen, schema, ...(name ? {} : { flatten: true }) };
  }
  static form(schema) {
    return { schema, computeLabel: (s) => s.label || s.title || s.name, computeHelper: (s) => s.hilfe || "" };
  }
  // Geleerte Felder kommen als undefined – sie sollen den Standard der Karte nicht überschreiben
  static sauber(c) { return Object.fromEntries(Object.entries(c || {}).filter(([, w]) => w !== undefined && w !== null)); }
  static element(schema) {
    if (!customElements.get("pebs-felder-editor")) customElements.define("pebs-felder-editor", class extends HTMLElement {
      set hass(h) { this._h = h; if (this._f) this._f.hass = h; }
      setConfig(c) {
        this._c = c;
        if (!this._f) {
          const f = (this._f = document.createElement("ha-form"));
          Object.assign(f, this.felder);
          f.addEventListener("value-changed", (ev) => {
            ev.stopPropagation();
            this._c = { ...this._c, ...ev.detail.value };
            for (const k of Object.keys(this._c)) if (this._c[k] === undefined) delete this._c[k];
            f.data = this._c;
            this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._c }, bubbles: true, composed: true }));
          });
          this.appendChild(f);
        }
        this._f.hass = this._h;
        this._f.data = c;
      }
    });
    const e = document.createElement("pebs-felder-editor");
    e.felder = PebsFelder.form(schema);
    return e;
  }
}
// ------------------------------------------------------------------ Ende „Felder im Karten-Editor“

class PebsUrlaubsmodus extends HTMLElement {
  static getConfigForm() {
    const F = PebsFelder;
    return F.form([
      F.gruppe("", "Texte", "mdi:text-box-outline", [
        F.text("meldung_an", "Wer wird benachrichtigt?"),
        F.langtext("meldung_text", "Wann kommt eine Meldung?"),
        F.langtext("licht_text", "Licht-Simulation"),
      ], true),
      F.liste("packbereiche", "Packliste: Bereiche", "name", "", [
        F.text("name", "Name", "", { required: true }),
        F.text("icon", "Symbol (Emoji)"),
      ], "Reihenfolge der Bereiche. Die Punkte stehen ganz unten."),
      F.zahl("batterie_grenze", "Batterie auf die Checkliste ab weniger als", 5, 60, "%", "Leer = 20 %."),
      F.liste("batterien", "Batterien", "name", "entity", [
        F.text("name", "Name", "", { required: true }),
        F.entitaet("entity", "Batterie-Sensor", "sensor", "", { required: true }),
        F.schalter("laden", "Wird geladen statt gewechselt"),
        F.zahl("rate", "Verbrauch je Tag, falls noch nicht gemessen", 0, 20, "%", "", 0.1),
      ]),
      F.liste("fenster", "Fenster und Türen", "name", "entity", [
        F.text("name", "Name", "", { required: true }),
        F.entitaet("entity", "Kontakt", "binary_sensor", "", { required: true }),
      ]),
      F.liste("kalender", "Kalender", "name", "entity", [
        F.text("name", "Name", "", { required: true }),
        F.entitaet("entity", "Kalender", "calendar", "", { required: true }),
      ]),
      F.entitaet("abfallkalender", "Abfallkalender", "calendar"),
      F.texte("kalender_ausblenden", "Diese Termine nicht zeigen", "Je Zeile ein Suchmuster für den Titel, ^ bedeutet „beginnt mit“."),
      F.entitaet("aquarium", "Temperatur im Aquarium", "sensor"),
      F.gruppe("mg", "MG", "mdi:car-electric", [
        F.entitaet("ziel", "Ladeziel im Auto", "number"),
        F.entitaet("dach", "Schiebedach", "binary_sensor"),
      ]),
      F.gruppe("ersparnis", "Ersparnis bei der Heizung", "mdi:piggy-bank-outline", [
        F.entitaet("aussen", "Außentemperatur", "sensor"),
        F.entitaet("strom", "Stromverbrauch der Heizung", "sensor"),
        F.entitaet("preis", "Strompreis", "sensor"),
      ]),
      F.gruppe("entitaeten", "Helfer und Geräte (meist so lassen)", "mdi:cog-outline", [
        // Reise
        F.entitaet("abfahrt", "Reise: Abfahrt", "input_datetime"),
        F.entitaet("rueckkehr", "Reise: Rückkehr", "input_datetime"),
        F.entitaet("ziel", "Reise: Ziel", "input_text"),
        F.entitaet("zwischenziele", "Reise: Zwischenziele", "input_text"),
        F.entitaet("laender", "Reise: Länder", "input_text"),
        F.entitaet("fahrzeug", "Reise: Unterwegs mit", "input_select"),
        F.entitaet("modus", "Reise: Urlaubsmodus an/aus", "input_boolean"),
        F.entitaet("phase", "Reise: Phase der Reise", "sensor"),
        // Listen
        F.entitaet("erledigt", "Listen: Abgehakt in der Checkliste", "input_text"),
        F.entitaet("eingepackt", "Listen: Abgehakt in der Packliste", "input_text"),
        F.entitaet("eigene_punkte", "Listen: Liste für eigene Punkte", "todo"),
        F.entitaet("angepasst", "Listen: Liste für geänderte Punkte", "todo"),
        F.entitaet("etappen", "Listen: Liste für Etappen", "todo"),
        // Heizung und Warmwasser
        F.entitaet("heizung", "Heizung und Warmwasser: Temperatur im Urlaub", "input_number"),
        F.entitaet("heizung_abgesenkt", "Heizung und Warmwasser: Heizung ist abgesenkt", "input_boolean"),
        F.entitaet("heizung_vorlauf", "Heizung und Warmwasser: So lange vorher wieder aufheizen", "input_number"),
        F.entitaet("warmwasser_vorlauf", "Heizung und Warmwasser: Vorlauf Warmwasser", "input_number"),
        F.entitaet("komfort", "Heizung und Warmwasser: Komfort-Temperatur der Wärmepumpe", "number"),
        F.entitaet("eco", "Heizung und Warmwasser: Eco-Temperatur der Wärmepumpe", "number"),
        F.entitaet("komfort_vorher", "Heizung und Warmwasser: Gemerkte Komfort-Temperatur", "input_number"),
        F.entitaet("eco_vorher", "Heizung und Warmwasser: Gemerkte Eco-Temperatur", "input_number"),
        // Haus
        F.entitaet("licht", "Haus: Licht-Simulation", "input_boolean"),
        F.entitaet("schloss", "Haus: Türschloss", "lock"),
        F.entitaet("aufschliessen", "Haus: Haustür aufschließen", "input_boolean"),
        F.entitaet("garagentor", "Haus: Garagentor", "cover"),
      ]),
      F.liste("packpunkte", "Packliste: Punkte", "t", "bereich", [
        F.text("t", "Was einpacken? {tage} wird zur Zahl der Reisetage", "", { required: true }),
        F.text("bereich", "Bereich, genau wie oben geschrieben", "", { required: true }),
        F.langtext("u", "Erklärung darunter"),
        F.schalter("frei", "Freiwillig (zählt nicht mit)"),
        F.wahl("monate", "Nur in diesen Monaten (nichts gewählt = immer)", ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"].map((m, i) => [i + 1, m]), "", { multiple: true }),
        F.zahl("vorlauf", "So viele Tage vorher daran erinnern", 1, 120, "Tage"),
        F.entitaet("live_entity", "Warnungen aus diesem Sensor zeigen", "sensor"),
        F.text("live_attribut", "… aus diesem Attribut"),
        F.text("live_nur", "… nur mit diesen Wörtern (mit | trennen)"),
      ], "Stift = ändern, „Hinzufügen“ = neuer Punkt."),
    ]);
  }

  static getStubConfig() { return {}; }
  setConfig(c) {
    this.c = packAusFeldern(PebsFelder.sauber(c));
    this.auf = new Set(["liste", "pack"]);
    this.teile = {};
    this.stat = null; this.termine = null; this.muell = null;
  }
  getCardSize() { return 20; }
  getGridOptions() { return { columns: "full" }; }
  set hass(h) {
    this._h = this._hass = h; // _hass: so erwartet es der Baustein „Weitergeben“
    if (!this.shadowRoot) this.bauen();
    const s = [this.z("abfahrt"), this.z("rueckkehr")].join();
    if (s !== this._zeiten) { this._zeiten = s; this.holen(); }
    this.abonnieren();
    this.zeichnen();
  }
  /* Eigene Punkte und Etappen: Die To-do-Listen melden Änderungen selbst, auch von anderen Geräten. */
  abonnieren() {
    this._abos ||= {};
    this.abo("eigene_punkte", (l) => { this.eigene = l.map((x) => this.lesen(x)); });
    this.abo("angepasst", (l) => { this.angepasst = l.map((x) => this.anpassungLesen(x)); });
    this.abo("etappen", (l) => { this.stopps = l.map((x) => this.etappeLesen(x)); });
  }
  abo(k, ziel) {
    const id = this.e(k);
    if (this._abos[k] || !this.isConnected || !this._h || !id || !this.st(id)) return;
    const abo = (this._abos[k] = this._h.connection.subscribeMessage((m) => {
      if (this._abos[k] !== abo) return;
      ziel(m.items || []); this.zeichnen();
    }, { type: "todo/item/subscribe", entity_id: id }));
    abo.catch(() => { if (this._abos[k] === abo) setTimeout(() => { if (this._abos[k] === abo) this._abos[k] = null; }, 30000); });
  }
  lesen(x) {
    const f = (n) => new RegExp(`^${n}: *(.*)$`, "m").exec(x.description || "")?.[1].trim() || "";
    return { uid: x.uid, t: x.summary || "", g: f("Bereich"), diesmal: f("Gilt") === "nur diese Reise", seit: f("Angelegt"), war: f("Bisher"), fertig: x.status === "completed" };
  }
  etappeLesen(x) {
    const f = (n) => new RegExp(`^${n}: *(.*)$`, "m").exec(x.description || "")?.[1].trim() || "";
    return { uid: x.uid, ort: x.summary || "", an: (x.due || "").slice(0, 10), ab: f("Weiterfahrt"), notiz: f("Notiz"), haupt: f("Art") === "Reiseziel" };
  }
  /* Reihenfolge wie eingegeben; mit Datum nach Datum. Ohne Datum bleibt ein Ort hinter seinem Vorgänger. */
  plan() {
    let zuletzt = "";
    return (this.stopps || []).filter((x) => !x.haupt || x.an || x.ab).map((x) => { zuletzt = x.an || x.ab || zuletzt; return { ...x, sort: zuletzt }; })
      .sort((x, y) => (x.sort < y.sort ? -1 : x.sort > y.sort ? 1 : 0));
  }
  connectedCallback() { this.abonnieren(); this._t = setInterval(() => this.holen(), 600000); this._m = setInterval(() => this._h && this.zeichnen(), 60000); }
  disconnectedCallback() { clearInterval(this._t); clearInterval(this._m); for (const a of Object.values(this._abos || {})) a?.then((u) => u()).catch(() => {}); this._abos = {}; }

  e(k) { return (this.c.entitaeten || {})[k]; }
  st(id) { return id ? this._h.states[id] : undefined; }
  z(k) { return this.st(this.e(k))?.state; }
  n(id, d = NaN) { const v = parseFloat(this.st(id)?.state); return Number.isFinite(v) ? v : d; }
  text(k) { const v = this.z(k); return !v || v === "unknown" || v === "unavailable" ? "" : v; }
  erledigt(q = "erledigt") { return new Set(this.text(q).split(",").filter(Boolean)); }

  bauen() {
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="alles">
      <div data-t="kopf"></div><div data-t="los"></div><div data-t="form"></div><div data-t="nachher"></div>
      <div class="spalten"><div><div data-t="liste"></div><div data-t="pack"></div><div data-t="auswertung"></div></div>
      <div><div data-t="heizung"></div><div data-t="info"></div></div></div></div>`;
    const r = this.shadowRoot;
    PebsPosition.anbinden(r); PebsAktualisieren.anbinden(r); PebsLeeren.anbinden(r); PebsKlappen.anbinden(r);
    r.addEventListener("input", (ev) => {
      const { et, f } = ev.target.dataset || {};
      if (et !== undefined && this._et?.[et]) this._et[et][f] = ev.target.value; if (ev.target.name === "punkt" && this._np) this._np.text = ev.target.value;
      if (this._ed && ev.target.name === "atext") this._ed.t = ev.target.value;
      if (this._ed && ev.target.name === "azusatz") this._ed.u = ev.target.value;
    });
    // Beim Tippen wird nichts neu gezeichnet, sonst schlösse sich die Tastatur. Danach wird es nachgeholt.
    r.addEventListener("focusout", (ev) => { if (TIPPFELD.has(ev.target.name)) setTimeout(() => this.zeichnen(), 300); });
    r.addEventListener("click", (ev) => this.klick(ev));
    r.addEventListener("submit", (ev) => { ev.preventDefault(); ev.target.dataset.edit ? this.aendernSpeichern() : ev.target.dataset.neu ? this.punktSpeichern(false) : this.speichern(); });
    r.addEventListener("toggle", (ev) => { const k = ev.target.dataset?.auf; if (k) ev.target.open ? this.auf.add(k) : this.auf.delete(k); }, true);
  }
  setze(t, html) {
    if (this.teile[t] === html) return;
    const el = this.shadowRoot.querySelector(`[data-t="${t}"]`), aktiv = this.shadowRoot.activeElement;
    if (!this._zwang && TIPPFELD.has(aktiv?.name) && el.contains(aktiv)) return;
    this.teile[t] = html;
    el.innerHTML = html;
    const f = el.querySelector('[name="punkt"]');
    if (f && this._np) { f.value = this._np.text; if (this._np.fokus) { this._np.fokus = false; f.focus({ preventScroll: true }); } }
    this.aendernFuellen(el);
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
      { k: "fe", pruef: true, auto: true, t: "Alle Fenster und Terrassentür kontrollieren", live: [
        ...offen.map((f) => ({ f: "rot", x: `${f.name} ist offen` })),
        ...(offen.length || stumm.length === fenster.length ? [] : [{ f: "gut", x: stumm.length ? `Alle bis auf ${stumm.length} sind zu` : `${fenster.length} Kontakte melden zu` }]),
        ...(stumm.length ? [{ f: "gelb", x: `Nicht prüfbar: ${stumm.map((f) => f.name).join(", ")} (Sensor antwortet nicht)` }] : [])] },
      { k: "ga", pruef: true, auto: true, t: "Garagentor zumachen", live: tor ? [lampe(tor === "closed", "ist zu", "ist nicht zu")] : [] },
      { k: "tu", pruef: true, auto: true, t: "Haustür abschließen", live: schloss ? [lampe(schloss === "locked", "ist abgeschlossen", "ist gerade nicht abgeschlossen")] : [] },
      { k: "he", t: "Herd, Kaffeemaschine und Ladegeräte aus" },
      { k: "na", t: "Nachbarn Bescheid geben", u: "Briefkasten, Pakete, Handynummer für den Notfall" },
      { k: "wa", frei: true, t: "Wasser-Haupthahn zudrehen", hilfe: "Der Haupthahn sperrt das Trinkwasser fürs ganze Haus ab. Er sitzt meist dort, wo die Leitung ins Haus kommt, kurz vor dem Wasserfilter. Platzt ein Schlauch an Wasch- oder Spülmaschine, während niemand da ist, läuft sonst tagelang Wasser. Pflicht ist das nicht: Ihr könnt auch nur die Hähne an den beiden Maschinen zudrehen oder es lassen. Die Heizung läuft weiter, sie hat ihren eigenen Kreislauf. Nicht zudrehen, wenn während des Urlaubs jemand Wasser braucht, etwa zum Blumengießen oder fürs Aquarium." },
    ] });
    const tonnen = this.tonnen(a);
    g.push({ id: "muell", n: "Müll und Küche", i: "🗑️", p: [
      { k: "im", t: "Biomüll und alle Mülleimer im Haus in die Tonnen leeren", u: tonnen.length ? "Bevor die Tonnen rausgehen" : "" },
      ...tonnen.map((x) => ({ k: x.k, einmal: true, t: `${x.name} rausstellen`, u: x.vorher ? `Abholung ${wann(x.d, new Date())}, ${kurz(x.d)}: am Abend vorher raus` : `Abholung ${kurz(x.d)}, da seid ihr weg: Nachbarn bitten` })),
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
        const at = l === "AT" ? `Die 10-Tages-Vignette gilt beim Online-Kauf sofort, Jahres- und 2-Monats-Vignette erst nach 18 Tagen${bis < 18 ? " – dafür ist es online zu spät" : ""}.${dauer > 10 ? ` Ihr seid ${dauer} Tage weg: Für die Rückfahrt braucht ihr eventuell eine zweite.` : ""} Einige Strecken kosten zusätzlich, zum Beispiel A9 (Bosruck- und Gleinalmtunnel), A10, A11, A13 und S16.` : "";
        reise.push({ k: "v" + l, t: `${f} ${n}: ${art === "v" ? "Vignette kaufen" : art === "s" ? "Maut nach Strecke vorbereiten" : "Maut für Brücken und Tunnel prüfen"}`, u: [art === "v" && auto ? `Für das Kennzeichen vom ${auto}.` : "", at, extra].filter(Boolean).join(" "), link, linkText: l === "AT" ? "Offizieller Shop der ASFINAG" : "Regeln beim ADAC" });
      }
      reise.push({ k: "au", t: `${auto || "Auto"}: ${auto === "MG" ? "laden" : "tanken"}, Reifendruck, Wischwasser${c.packliste ? "" : ", Warnwesten"}` });
    }
    if (!c.packliste) reise.push({ k: "pa", t: "Ausweise, Führerschein, Krankenkarten, Ladekabel" });
    if (c.mg && auto !== "MG") {
      const ziel = this.n(c.mg.ziel), dach = this.st(c.mg.dach)?.state;
      reise.push({ k: "mg", t: "MG: angesteckt lassen, Ladeziel auf 80 %", u: "Nach der letzten Fahrt umstellen", live: [
        ...(Number.isFinite(ziel) ? [{ f: ziel <= 80 ? "gut" : "gelb", x: `Ladeziel steht auf ${zahl(ziel)} %` }] : []),
        ...(dach === "on" ? [{ f: "gelb", x: "Schiebedach wird als offen gemeldet, bitte nachsehen" }] : [])] });
    }
    g.push({ id: "reise", n: "Reise", i: "🧳", p: reise });
    const alle = (c.batterien || []).map((b) => this.prognose(b, r)), knapp = alle.filter((x) => x.weg || x.knapp);
    g.push({ id: "batterien", n: "Batterien", i: "🔋", alle, p: knapp.map((x) => ({ k: kuerzel("a", x.b.entity), batt: true, einmal: true, t: `${x.b.name}: ${x.b.laden ? "aufladen" : "Batterie wechseln"}`, live: [x.weg ? { f: "gelb", x: "meldet sich nicht, vermutlich leer" } : { f: "rot", x: `jetzt ${zahl(x.jetzt)} %, bei der Rückkehr etwa ${zahl(x.dann)} %` }] })) });
    if (c.kalender) g.push({ id: "termine", n: "Termine und Lieferungen", i: "📅", laedt: !this.termine, p: this.kalenderPunkte(a, r).map((p) => ({ ...p, einmal: true })) });
    return this.mitEigenen(this.anpassenGruppen(g));
  }
  mitEigenen(g) {
    for (const x of g) x.p.push(...(this.eigene || []).filter((y) => y.g === x.id).map((y) => this.eigen(y)));
    return g;
  }
  eigen(y) { return { k: "own", uid: y.uid, t: y.t, fertig: y.fertig, diesmal: y.diesmal }; }
  /* Packliste: Bereiche aus der Kartenkonfiguration, dazu eigene Punkte. */
  packen(a, r) {
    const dauer = tage(a, r) + 1, fuell = (s) => String(s || "").replaceAll("{tage}", dauer);
    // Punkte mit „monate“ (z. B. Winterausrüstung) erscheinen nur, wenn die Reise in einen dieser Monate fällt
    const monate = []; for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d <= r && monate.length < 12; d.setMonth(d.getMonth() + 1)) monate.push(d.getMonth() + 1);
    const g = (this.c.packliste || []).map((b) => ({ id: b.id, n: b.name, i: b.icon || "🧳", p: (b.punkte || []).filter((p) => !p.monate || monate.some((m) => p.monate.includes(m))).map((p) => {
      const w = p.live ? this.st(p.live.entity)?.attributes?.[p.live.attribut] : null, nur = p.live?.nur ? new RegExp(p.live.nur, "i") : null;
      return { k: p.k, q: "eingepackt", t: p.t, u: p.u, frei: p.frei, live: [...(p.vorlauf && tage(new Date(), a) >= 0 && tage(new Date(), a) < p.vorlauf ? [{ f: "gelb", x: `Abfahrt ${wann(a, new Date())}, das ist knapp: gleich dort anrufen, falls ihr sie braucht` }] : []), ...[].concat(w || []).filter((x) => !nur || nur.test(x)).map((x) => ({ f: "gelb", x: String(x) }))] };
    }) }));
    const da = new Set([...g.map((x) => x.id), "haus", "muell", "aquarium", "reise", "batterien", "termine", "nachher", "vergessen"]);
    // Erst Änderungen anwenden, dann {tage} einsetzen; rohT/rohU behalten den Platzhalter
    for (const x of this.anpassenGruppen(g)) x.p = x.p.map((p) => ({ ...p, rohT: p.t, rohU: p.u, tage: [p.t, p.u, p.origT, p.origU].some((s) => s?.includes("{tage}")) ? dauer : 0, t: fuell(p.t), u: fuell(p.u) }));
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
      for (const t of ["los", "liste", "pack", "heizung", "info", "auswertung"]) this.setze(t, "");
    } else if (a && r) {
      const da = tage(jetzt, a), weg = jetzt >= a;
      const gross = phase === "zeiten_pruefen" ? "Rückkehr liegt vor der Abfahrt" : !weg ? `Abfahrt ${wann(a, jetzt)}, ${uhr(a)} Uhr` : phase === "rueckkehr" ? "Willkommen zurück?" : "Ihr seid im Urlaub";
      const ziel = this.text("ziel"), zw = this.text("zwischenziele"), l = this.text("laender").split(",").filter((x) => LAENDER[x]);
      this.setze("kopf", `<div class="kopf ${weg ? "weg" : ""}">
        <div class="gross">${esc(gross)}</div>
        <div class="ziel">${ziel ? "📍 " + esc(ziel) : `<button data-a="aendern" class="geist">Reiseziel eintragen</button>`}</div>
        ${!this.plan().length && zw ? `<div class="weg-zeile">über ${esc(zw)}</div>` : ""}
        ${l.length ? `<div class="weg-zeile">${l.map((x) => `${LAENDER[x][0]} ${LAENDER[x][1]}`).join(" · ")}</div>` : ""}
        ${!weg || (jetzt - a < 6 * STD && !fertig.has("los")) ? `<button class="los-knopf ${this._los === "laeuft" ? "laeuft" : ""}" data-a="los" ${this._los === "laeuft" ? "disabled" : ""}><ha-icon icon="mdi:car-arrow-right"></ha-icon> <span>${this._los === "laeuft" ? "wird geprüft …" : "Wir fahren jetzt los"}</span></button>` : ""}
        <div class="daten"><div><small>Abfahrt</small><b>${esc(kurz(a))}</b><span>${uhr(a)} Uhr</span></div><div><small>Rückkehr</small><b>${esc(kurz(r))}</b><span>${uhr(r)} Uhr</span></div><div><small>${weg ? "noch" : "Dauer"}</small><b>${weg ? Math.max(0, tage(jetzt, r)) : tage(a, r)}</b><span>Tage</span></div></div>
        ${this.planHtml(a, r, jetzt)}
        ${da > 2 && !weg ? `<div class="weg-zeile">noch ${da} Tage</div>` : ""}
        <div class="knoepfe"><button data-a="aendern" class="geist">Reise ändern</button><button data-a="beenden" class="geist">${this._frage ? "Wirklich beenden?" : weg ? "Wir sind wieder da" : "Urlaub absagen"}</button></div>
        <div class="stand"><button data-a="aktualisieren" data-pebs-ak class="geist"><ha-icon icon="mdi:refresh"></ha-icon> <span>Aktualisieren</span></button><small>${pebsStand(this._stand)}</small></div></div>`);
      this.setze("los", this.losHtml(a, r, ab, weg));
      this.setze("liste", this.listeHtml("liste", "Checkliste vor der Abfahrt", this.gruppen(a, r), ab, "alles erledigt"));
      this.setze("pack", this.c.packliste ? this.listeHtml("pack", "Packliste für den Urlaub:", this.packen(a, r), ab, "alles eingepackt") : "");
      this.heizungZeichnen(a, r); this.infoZeichnen(a, r, jetzt);
    }
    // Auswerten geht vor, während und noch 60 Tage nach der Reise
    if (a && r && r > a && (an || (jetzt > a && jetzt - r < 60 * TAG))) this.auswertungZeichnen(a, r, this.vorbei(a, r));
    this.setze("nachher", nachher ? `<div class="karte"><h2>Nach der Rückkehr</h2>${this.anpassen([
      { k: "rw", t: "Heißes Wasser an jeder Dusche und jedem Hahn ein paar Minuten laufen lassen", u: "Vor dem ersten Duschen, bei offenem Fenster. Das Wasser stand tagelang in den Leitungen." },
      { k: "rt", t: "Mülltonnen reinstellen" }, { k: "rb", t: "Briefkasten leeren, Pakete bei den Nachbarn holen" }, { k: "ra", t: "Aquarium ansehen" }, ...(this.eigene || []).filter((y) => y.g === "nachher").map((y) => this.eigen(y))]).map((p) => this.punkt(p, ab(p))).join("")}${this.hinzu("nachher")}</div>` : "");
    this.plZeichnen();
  }
  /* Fragezeichen über der Karte (ab 1.5.0, Baustein PebsLeiste): Die Erklärungen stehen nicht mehr unten in der Karte. */
  hilfeZeilen(html, vor) {
    let n = 0;
    return html.replace(/<p><b>([^<]*?):<\/b> ?([\s\S]*?)<\/p>/g, (_, t, x) => { const key = vor + n++; return `<details class="pebs-hilfe" data-auf="${key}" ${this.auf.has(key) ? "open" : ""}><summary>${t}</summary><p>${x}</p></details>`; });
  }
  plZeichnen() {
    PebsLeiste.zeichnen(this, { schonen: true, hilfe: () => [["Zu dieser Karte", this.hilfeZeilen(this.hilfeKarte(), "hk")], ["Allgemein", this.hilfeZeilen(this.hilfeAllgemein(), "ha")]] });
  }
  pebsEinstellungenPlatz() { return PebsLeiste.platz(this); }
  get pebsVersion() { return VERSION; }
  hilfeAllgemein() {
    return `<p><b>Fragezeichen über der Karte (neu in 1.5):</b> Alle Erklärungen stehen hinter dem Fragezeichen rechts über der Karte, grün umrandet. Die Kopfzeile oder die Zeile unten schließt sie wieder. Das Zahnrad daneben zeigt die Schalter „Im Menü mitzählen“. Die Versionsnummer steht rechts in der Kopfzeile.</p>
      <p><b>Auf- und Zuklappen (neu in 1.5):</b> Jede aufklappbare Zeile zeigt rechts einen Doppelpfeil und reagiert auf ganzer Breite. Ist sie offen, steht an ihrem Ende die Zeile „Zuklappen“.</p>`;
  }
  hilfeKarte() {
    return `<p><b>Einstellungen in Feldern (neu in 1.6):</b> Dashboard bearbeiten (Stift oben rechts), dann bei der Karte „Bearbeiten“. Dort änderst du ohne Code Texte, Batterien, Fenster, Kalender, Geräte und die Packliste: oben die Bereiche, ganz unten die Punkte.</p>
      
      <p><b>Planen:</b> Zeiten, Ziel, Zwischenziele und Länder eintragen und speichern. Alles startet von selbst und lässt sich unterwegs ändern. Checkliste, Batterien und Ersparnis werden dann neu gerechnet.</p>
      <p><b>Abhaken:</b> gilt auf allen Geräten. Beim nächsten Urlaub ist alles wieder offen.</p>
      <p><b>Wir fahren jetzt los (neu in 1.3):</b> Der grüne Knopf prüft Fenster, Garagentor und Haustür und hakt ab, was die Sensoren sicher bestätigen. Stimmt etwas nicht, steht dort „Stopp“ und was noch zu tun ist, auch wenn es schon abgehakt war. Antwortet ein Fenstersensor nicht (Batterie leer), zählt der Rest trotzdem: „Alle bis auf …“, mit den Namen der Fenster, die nicht geprüft werden konnten. Schwache Batterien stehen nur als Hinweis da und halten euch nicht auf. Darunter steht alles, was auf Checkliste und Packliste noch offen ist. Die Prüfung läuft weiter mit, solange sie offen ist. „Losfahren“ startet den Urlaubsmodus sofort, falls die Abfahrt erst später geplant war. Zurück geht es über „Reise ändern“.</p>
      <p><b>Aktualisieren (neu in 1.1):</b> ruft die Kalender neu ab und prüft Termine, Mülltonnen, Batterien und Ersparnis noch einmal. Von selbst passiert das alle 10 Minuten, solange die Seite offen ist. Fenster, Tür und Garagentor sind immer aktuell.</p>
      <p><b>Packliste (neu in 1.1):</b> alles zum Mitnehmen, auch die Diabetes-Sachen. Mengenangaben richten sich nach der Reisedauer.</p>
      <p><b>Hinzufügen (neu in 1.1):</b> unter jedem Bereich. „Für jede Reise“ bleibt gespeichert und steht beim nächsten Urlaub wieder da, „Nur diese Reise“ verschwindet dann.</p>
      <p><b>Ändern und Löschen (neu in 1.4):</b> Der Stift rechts an jedem Punkt öffnet Text und Zusatz zum Ändern, darunter steht „Löschen“. Das geht in der Checkliste, der Packliste und nach der Rückkehr und gilt für jede weitere Reise. Bei Mülltonnen, Terminen und Batterien gilt es nur für diese Reise, weil sie jedes Mal neu berechnet werden. Gelöschtes steht am Ende der Liste unter „Gelöschte Punkte“ und lässt sich zurückholen, Geändertes über „Original zurück“. Nur eigene Punkte sind nach dem Löschen endgültig weg. Farbige Hinweise von Sensoren lassen sich nicht ändern. Steht bei einer Menge die Zahl der Reisetage („7 Tage“), rechnet sie beim nächsten Urlaub weiter mit.</p>
      <p><b>Reiseplan (neu in 1.2):</b> unter „Reise ändern“ mit „+ Zwischenziel“ beliebig viele Orte eintragen, je mit Ankunft, Weiterfahrt und Notiz. Mit Datum sortiert sich der Plan oben von selbst. Unterwegs ist der Ort markiert, an dem ihr laut Plan gerade seid.</p>
      <p><b>Auswertung durch Claude (neu in 1.2):</b> Der Knopf übergibt alles an den peBs Assistenten, Claude antwortet nach ein paar Minuten direkt darunter. Vorher sagt er, was noch fehlt, und sieht jedes Mal auch nach Wetter, Maut, Fahrzeiten und später Ankunft im Hotel, nach der Rückkehr, was beim nächsten Urlaub besser geht. Vorschläge für die Packliste übernehmt ihr einzeln mit einem Tipp, von allein wird nichts geändert. Auswerten geht bis 60 Tage nach der Rückkehr, danach oder mit einer neuen Reise sind die Häkchen weg.</p>
      <p><b>Dazulernen:</b> Nach der Rückkehr könnt ihr eintragen, was gefehlt hat. Eure Punkte liegen in der To-do-Liste „peBs Urlaub Eigene Punkte“, dort wird auch gezählt, auf wie vielen Reisen sie abgehakt wurden.</p>
      <p><b>Batterien:</b> Der Verbrauch der letzten drei Wochen wird bis zur Rückkehr weitergerechnet. Unter ${this.c.batterie_grenze || 20} % kommt das Gerät auf die Checkliste.</p>
      <p><b>Termine:</b> aus den Familienkalendern, dazu die Abfuhrtermine. Tägliche Erinnerungen und die Reise selbst bleiben weg.</p>
      <p><b>Länder:</b> Auch Länder antippen, durch die ihr nur durchfahrt. Daraus entstehen die Punkte zu Vignette und Maut.</p>
      <p><b>Ersparnis:</b> geschätzt aus dem Heizstrom und der Außentemperatur der letzten 14 Tage und eurem Strompreis. Wird es viel kälter oder wärmer, stimmt sie nur grob.</p>
      <p><b>Ende:</b> sobald das Handy wieder 5 Minuten zu Hause ist (frühestens 12 Stunden nach der Abfahrt) oder mit „Wir sind wieder da“.</p>
      <p><b>Auswahl „Unterwegs mit“ von A bis Z (neu in 1.4.1):</b> Die Fahrzeuge stehen alphabetisch in der Liste, egal in welcher Reihenfolge sie im Helfer angelegt sind.</p>
`;
  }
  planHtml(a, r, jetzt) {
    const p = this.plan();
    if (!p.length) return "";
    const heute = `${jetzt.getFullYear()}-${String(jetzt.getMonth() + 1).padStart(2, "0")}-${String(jetzt.getDate()).padStart(2, "0")}`;
    const wo = p.findLastIndex((x) => jetzt >= a && jetzt < r && x.an && x.an <= heute && (!x.ab || x.ab >= heute));
    const zeile = (x, i) => {
      const n = x.an && x.ab ? tage(datum(x.an + " 00:00"), datum(x.ab + " 00:00")) : 0;
      const zeit = [x.an && x.an === x.ab ? `${tagText(x.an)}, nur Zwischenstopp` : [x.an && `ab ${tagText(x.an)}`, x.ab && `weiter ${tagText(x.ab)}`].filter(Boolean).join(", ") || "Datum noch offen", n ? `${n} ${n === 1 ? "Nacht" : "Nächte"}` : "", x.notiz].filter(Boolean);
      return `<li class="${i === wo ? "jetzt" : ""}"><b>${esc(x.ort)}${i === wo ? " · hier seid ihr" : ""}</b><span>${esc(zeit.join(" · "))}</span></li>`;
    };
    return `<ol class="plan" aria-label="Reiseplan">${p.map(zeile).join("")}</ol>`;
  }
  listeHtml(id, titel, g, ab, fertigText) {
    const pflicht = g.flatMap((x) => x.p).filter((p) => !p.frei), offen = pflicht.filter((p) => !ab(p)).length;
    return `<details class="karte" data-auf="${id}" ${this.auf.has(id) ? "open" : ""}><summary><h2>${esc(titel)}</h2>${offen ? `<span class="orange">${offen}</span>` : `<span class="fertig">${fertigText}</span>`}</summary>
        <div class="balken"><i style="width:${pflicht.length ? Math.round(100 * (pflicht.length - offen) / pflicht.length) : 0}%"></i></div>
        ${g.map((x) => { const o = x.p.filter((p) => !p.frei && !ab(p)).length; return `<section><h3>${esc(x.i)} ${esc(x.n)}${o ? `<span class="orange">${o}</span>` : ""}</h3>${x.p.map((p) => this.punkt(p, ab(p))).join("")}
          ${x.laedt ? `<p class="leise">Kalender werden gelesen …</p>` : !x.p.some((p) => !p.uid) && !x.geloescht && (x.alle || x.id === "termine") ? `<p class="gut">${x.alle ? "Alle Batterien reichen bis zur Rückkehr." : "Nichts gefunden, was in den Urlaub fällt."}</p>` : ""}
          ${x.alle ? `<details data-auf="batt" ${this.auf.has("batt") ? "open" : ""}><summary class="klein">Alle ${x.alle.length} Batterien bis zur Rückkehr</summary><table><tr><th>Gerät</th><th>jetzt</th><th>dann etwa</th></tr>${x.alle.slice().sort((p, q) => (p.dann ?? -1) - (q.dann ?? -1)).map((p) => `<tr class="${p.weg || p.knapp ? "knapp" : ""}"><td>${esc(p.b.name)}</td><td>${p.weg ? "–" : zahl(p.jetzt) + " %"}</td><td>${p.weg ? "–" : zahl(p.dann) + " %"}</td></tr>`).join("")}</table></details>` : ""}
          ${x.id ? this.hinzu(x.id) : ""}</section>`; }).join("")}${this.geloeschtHtml(id, tage(datum(this.z("abfahrt")), datum(this.z("rueckkehr"))) + 1)}</details>`;
  }
  /* Knopf „Hinzufügen“ und das Feld dazu, direkt unter dem Bereich */
  hinzu(g) {
    if (!this.st(this.e("eigene_punkte"))) return "";
    const n = this._np?.g === g ? this._np : null;
    if (!n) return `<button class="plus" data-a="hinzu" data-g="${esc(g)}">+ Hinzufügen</button>`;
    return `<form class="neu" data-neu="1"><span class="feld"><input name="punkt" data-pebs-x="aus" maxlength="200" placeholder="Was soll auf die Liste?" aria-label="Neuer Punkt" autocomplete="off" enterkeyhint="done"><button type="button" data-leer="punkt" aria-label="Feld leeren">✕</button></span>
      <div class="knoepfe"><button type="submit" class="haupt ${n.laeuft ? "laeuft" : ""}" ${n.laeuft ? "disabled" : ""}>${n.laeuft ? "wird gespeichert …" : "Für jede Reise"}</button><button type="button" data-a="diesmal" ${n.laeuft ? "disabled" : ""}>Nur diese Reise</button><button type="button" data-a="hinzu-zu">Fertig</button></div>
      ${n.fehler ? `<div class="fehler" role="alert">${esc(n.fehler)}</div>` : n.ok ? `<div class="gespeichert" role="status">✓ „${esc(n.ok)}“ gespeichert</div>` : ""}</form>`;
  }
  /* fest = ohne Stift (Prüfung vor der Abfahrt, dort stünde derselbe Punkt doppelt) */
  punkt(p, x, fest) {
    const id = this.punktId(p), stift = fest ? "" : this.stift(p), ok = !fest && this._edOk === id ? `<div class="gespeichert" role="status">✓ Gespeichert</div>` : "";
    if (!fest && this._ed?.id === id) return this.aendernHtml(this._ed.p);
    if (p.uid) {
      return `<div class="punkt ${x ? "ab" : ""} eigen"><button data-k="own" data-uid="${esc(p.uid)}" role="checkbox" aria-checked="${x}" aria-label="${esc(p.t)}"><i></i></button><div><div class="t" data-k="own" data-uid="${esc(p.uid)}">${esc(p.t)}${p.diesmal ? ` <em>nur diese Reise</em>` : ""}</div>${ok}</div>${stift}</div>`;
    }
    const q = p.q ? ` data-q="${p.q}"` : "";
    return `<div class="punkt ${x ? "ab" : ""} ${stift ? "eigen" : ""}"><button data-k="${p.k}"${q} role="checkbox" aria-checked="${x}" aria-label="${esc(p.t)}"><i></i></button><div><div class="t" data-k="${p.k}"${q}>${esc(p.t)}${p.frei ? ` <em>freiwillig</em>` : ""}</div>${ok}
      ${x ? "" : `${(p.live || []).map((l) => `<div class="live ${l.f}">${esc(l.x)}</div>`).join("")}${p.u ? `<div class="u">${esc(p.u)}</div>` : ""}${p.liste ? `<ul>${p.liste.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${p.link ? `<a href="${p.link}" target="_blank" rel="noopener">${esc(p.linkText)}</a>` : ""}
      ${p.hilfe ? `<details data-auf="h${p.k}" ${this.auf.has("h" + p.k) ? "open" : ""}><summary class="klein">Was ist das und wozu?</summary><div class="u">${esc(p.hilfe)}</div></details>` : ""}`}</div>${stift}</div>`;
  }
  /* ---------- Auswerten durch Claude (Dienst frage des peBs Assistenten) ---------- */
  eintrag() { return { id: "auswertung", quelle: QUELLE, titel: `Reise ${this.text("ziel") || ""}`.trim() }; }
  auftraege() {
    const k = PebsWeitergeben.schluessel(this.eintrag());
    return (PebsWeitergeben.fragenCache.get(QUELLE)?.liste || []).find((x) => x.schluessel === k)?.auftraege || [];
  }
  vorschlaege() {
    const x = this.auftraege().filter((q) => q.status === "beantwortet" && q.antwort).at(-1);
    if (!x) return [];
    return [...x.antwort.matchAll(/^[\s*•–-]*(NEU|WEG)(?: *[[(]([^\])]*)[\])])? *: *(.+)$/gm)].map(([, art, bereich, t]) => ({ art, bereich: (bereich || "").trim(), t: t.replace(/[*_]+/g, "").trim() })).slice(0, 12);
  }
  auswertungZeichnen(a, r, vorbei) {
    const da = this._h.services?.pebs_assistent?.frage, e = { ...this.eintrag(), text: this.kontext(a, r) };
    const laeuft = this._sendet || this.auftraege().some((x) => PebsWeitergeben.OFFEN.includes(x.status));
    const v = this.vorschlaege(), eigene = this.eigene || [];
    const zeile = (x, i) => { const p = eigene.find((y) => y.t.toLowerCase() === x.t.toLowerCase()), fertig = x.art === "NEU" ? p : !p; return `<div class="vorschlag"><span>${x.art === "NEU" ? "Aufnehmen" : "Löschen"}: <b>${esc(x.t)}</b></span>${fertig ? `<em class="fertig">✓ übernommen</em>` : `<button data-a="vorschlag" data-g="${i}">Übernehmen</button>`}</div>`; };
    this.setze("auswertung", `<div class="karte"><h2>Auswertung durch Claude ${PebsWeitergeben.claudeZahl(this, PebsWeitergeben.claudeOffen(this, this.eintrag()))}</h2>
      ${vorbei && this.c.packliste ? `<h3>💡 Hat beim Packen etwas gefehlt?</h3><p class="leise">Erst eintragen, dann auswerten. Es steht beim nächsten Urlaub auf der Packliste.</p>${this.hinzu("vergessen")}` : ""}
      ${da ? `<p class="leise">${vorbei ? "Claude sieht sich die ganze Reise an: Listen, eigene Punkte, Reiseplan, Heizung, Batterien und was im Haus passiert ist." : "Claude prüft Listen, Reiseplan, Heizung und Batterien und sagt, was noch fehlt. Nach der Rückkehr noch einmal drücken, dann geht es um den nächsten Urlaub."}</p>
      <button class="haupt gross-knopf ${laeuft ? "laeuft" : ""}" data-a="auswerten" ${laeuft ? "disabled" : ""}>${this._sendet ? "wird übergeben …" : laeuft ? "Claude wertet aus …" : "Alles von Claude auswerten"}</button>
      ${this._sendeFehler ? `<div class="fehler" role="alert">${esc(this._sendeFehler)}</div>` : ""}
      ${PebsWeitergeben.knoepfe(this, e)}
      ${v.length ? `<h3>Vorschläge für die Packliste</h3>${v.map(zeile).join("")}` : ""}` : `<p class="leise">Dafür wird der peBs Assistent gebraucht.</p>`}</div>`);
  }
  vorbei(a, r) { const j = new Date(); return j >= r || this.z("phase") === "rueckkehr" || (this.z("modus") !== "on" && j > a); }
  /* Alles, was Claude über die Reise wissen muss, in höchstens 3800 Zeichen (der Assistent nimmt 4000) */
  kontext(a, r, ablauf = "") {
    const fertig = this.erledigt(), gepackt = this.erledigt("eingepackt"), k = (s, n = 60) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
    const ab = (p) => (p.uid ? p.fertig : (p.q ? gepackt : fertig).has(p.k)), z = (d) => `${kurz(d)} ${uhr(d)}`;
    const listen = (g) => g.map((x) => { const o = x.p.filter((p) => !ab(p) && !p.uid && !p.frei), n = x.p.filter((p) => ab(p) && !p.uid).length; return `- ${x.n}: ${n} abgehakt${o.length ? `, offen: ${o.map((p) => k(p.t, 45)).join("; ")}` : ""}`; });
    const pl = this.plan().map((x) => `${x.ort}${x.haupt ? " (Reiseziel)" : ""} ${x.an || "?"} bis ${x.ab || "?"}${x.notiz ? ` (${k(x.notiz, 50)})` : ""}`);
    const g = this.n(this.e("heizung"), 18), s = this.sparen(g), c = this.c.ersparnis || {}, strom = (this.heiz?.[c.strom] || []).filter((x) => x.change != null).map((x) => `${kurz(new Date(x.start))} ${zahl(x.change, 1)}`);
    const bat = (this.c.batterien || []).map((b) => this.prognose(b, r)).filter((x) => x.weg || x.knapp).map((x) => `${x.b.name} ${x.weg ? "meldet sich nicht" : zahl(x.jetzt) + " %"}`);
    const eigene = (this.eigene || []).map((y) => `${k(y.t)} [${y.g === "vergessen" ? "hat gefehlt" : y.g}, ${y.diesmal ? "nur diese Reise" : "jede Reise"}, ${y.fertig ? "abgehakt" : "offen"}${y.war ? ", bisher " + y.war : ""}]`);
    const weg = (this.angepasst || []).filter((x) => x.weg && !x.einmal).map((x) => k(x.t, 45));
    const teile = [
      `Stand: ${z(new Date())}. Abfahrt ${z(a)}, Rückkehr ${z(r)}. Ziel: ${this.text("ziel") || "offen"}. Länder: ${this.text("laender") || "keine"}. Fahrzeug: ${this.text("fahrzeug") || "offen"}.`,
      pl.length ? `Reiseplan: ${pl.join("; ")}` : "",
      `Eigene Punkte: ${eigene.join("; ") || "keine"}`,
      weg.length ? k(`Bewusst gelöscht, nicht wieder vorschlagen: ${weg.join("; ")}`, 400) : "",
      ablauf ? `Im Haus passiert: ${ablauf}` : "",
      `Heizung: Raum-Soll im Urlaub ${zahl(g, 1)} °C${s ? `, geschätzte Ersparnis ${zahl(s.euro)} €` : ""}. Heizstrom je Tag in kWh: ${strom.join(", ") || "unbekannt"}`,
      `Batterien knapp: ${bat.join("; ") || "keine"}`,
      `Checkliste vor der Abfahrt:\n${listen(this.gruppen(a, r)).join("\n")}`,
      `Packliste:\n${listen(this.packen(a, r)).join("\n")}`];
    return k(teile.filter(Boolean).join("\n"), 3800);
  }
  /* Was im Haus während der Reise geschaltet hat – aus dem Verlauf von Home Assistant */
  async ablauf(a, r) {
    if (new Date() < a) return "";
    const ids = [["heizung_abgesenkt", "Absenkung"], ["aufschliessen", "Aufschließen-Schalter"], ["schloss", "Haustür"], ["garagentor", "Garagentor"]].map(([k, n]) => [this.e(k), n]).concat((this.c.fenster || []).map((f) => [f.entity, `Fenster ${f.name}`])).filter(([id]) => this.st(id));
    try {
      const v = await this._h.callWS({ type: "history/history_during_period", start_time: a.toISOString(), end_time: new Date(Math.min(Date.now(), +r + 6 * STD)).toISOString(), entity_ids: ids.map(([id]) => id), minimal_response: true, no_attributes: true });
      return ids.map(([id, n]) => { const w = (v[id] || []).slice(1).filter((x) => !["unknown", "unavailable"].includes(x.s)); return w.length ? `${n} ${w.slice(0, 5).map((x) => { const d = new Date(1000 * (x.lc || x.lu)); return `${x.s} ${kurz(d)} ${uhr(d)}`; }).join(", ")}${w.length > 5 ? ` und ${w.length - 5} weitere` : ""}` : ""; }).filter(Boolean).join("; ").slice(0, 900) || "keine Änderungen";
    } catch (e) { return "Verlauf nicht lesbar"; }
  }
  async auswerten() {
    if (this._sendet) return;
    const a = datum(this.z("abfahrt")), r = datum(this.z("rueckkehr")), vorbei = this.vorbei(a, r);
    this._sendet = true; this._sendeFehler = ""; this.zeichnen();
    try {
      const e = this.eintrag(), format = "Schreib Vorschläge für die Packliste danach je in eine eigene Zeile, genau so: „NEU (Bereich): Punkt“ oder „WEG: Punkt“. WEG nur für eigene Punkte, wörtlich wie im Text. Höchstens 8 solche Zeilen, keine, wenn nichts nötig ist.";
      const text = vorbei ? `Werte unsere ganze Reise für den nächsten Urlaub aus: Was hat gefehlt, was war überflüssig, hat im Haus alles geklappt (Heizung, Haustür, Fenster, Batterien) und was sollten wir beim nächsten Mal anders planen? ${format}`
        : `Prüfe unsere Reiseplanung vor der Abfahrt: Was fehlt noch auf den Listen, passt der Reiseplan zeitlich, was ist am dringendsten? Sieh dir dazu immer an: aktuelles Wetter an allen Orten und was wir deshalb brauchen (auch am Auto), Maut und Vignetten samt Tunneln, Fahrzeiten und ob wir einem Hotel eine späte Ankunft melden müssen. ${format}`;
      const x = await this._h.callWS({ type: "call_service", domain: "pebs_assistent", service: "frage", return_response: true, service_data: { herkunft: QUELLE, schluessel: PebsWeitergeben.schluessel(e), titel: e.titel, kontext: this.kontext(a, r, await this.ablauf(a, r)), text, wann: "sofort", pfad: window.location.pathname.slice(0, 300) } });
      if (!x?.response?.ok) throw new Error(x?.response?.fehler || "Keine Antwort vom peBs Assistenten.");
      await PebsWeitergeben.fragenLaden(this, QUELLE, true);
    } catch (e) { this._sendeFehler = "Übergeben hat nicht geklappt: " + (e?.message || e); }
    this._sendet = false; this.zeichnen();
  }
  vorschlagUebernehmen(i) {
    const x = this.vorschlaege()[i], id = this.e("eigene_punkte");
    if (!x) return null;
    const p = (this.eigene || []).find((y) => y.t.toLowerCase() === x.t.toLowerCase());
    if (x.art === "WEG") return p && this.dienst("todo", "remove_item", { entity_id: id, item: [p.uid] });
    if (p) return null;
    const name = x.bereich.toLowerCase(), b = (this.c.packliste || []).find((y) => y.name.toLowerCase() === name || y.id === name);
    return this.dienst("todo", "add_item", { entity_id: id, item: x.t, description: `Bereich: ${b?.id || "eigene"}\nGilt: jede Reise\nAngelegt: ${new Date().toLocaleDateString("de-DE")}, Vorschlag von Claude` });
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
      return this.dienst("input_text", "set_value", { entity_id: this.e(feld), value: this.kuerzen(s) });
    }
    if (grad) return this.dienst("input_number", "set_value", { entity_id: this.e("heizung"), value: +grad });
    if (a === "kaelter" || a === "waermer") return this.dienst("input_number", "set_value", { entity_id: this.e("heizung"), value: Math.min(21, Math.max(15, this.n(this.e("heizung"), 18) + (a === "waermer" ? 0.5 : -0.5))) });
    if (a === "licht") return this.dienst("input_boolean", "toggle", { entity_id: this.e("licht") });
    if (a === "los") return this.losPruefen();
    if (a === "los-fahrt") return this.losFahren();
    if (a === "los-zu") { this._los = ""; return this.zeichnen(); }
    if (a === "aktualisieren") return this.aktualisieren(el);
    if (a === "hinzu") { this._ed = null; this._np = { g: el.dataset.g, text: "", fokus: true }; return this.neuZeichnen(); }
    if (a === "hinzu-zu") { this._np = null; return this.neuZeichnen(); }
    if (a === "etappe-neu") { this._et.push({ ort: "", an: "", ab: "", notiz: "" }); return this.etappenZeichnen(this._et.length - 1); }
    if (a === "etappe-weg") { this._et.splice(+el.dataset.g, 1); return this.etappenZeichnen(); }
    if (a === "etappe-hoch") { const i = +el.dataset.g; this._et.splice(i - 1, 0, ...this._et.splice(i, 1)); return this.etappenZeichnen(); }
    if (a === "auswerten") return this.auswerten();
    if (a === "vorschlag") return this.vorschlagUebernehmen(+el.dataset.g);
    if (a === "diesmal") return this.punktSpeichern(true);
    if (a && this.aendernKlick(a, el.dataset.g)) return;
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
    // Änderungen an Mülltonnen, Terminen und Batterien galten nur für die alte Reise
    const alt = (this.angepasst || []).filter((x) => x.einmal).map((x) => x.uid);
    if (alt.length) await this.dienst("todo", "remove_item", { entity_id: this.e("angepasst"), item: alt });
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
    const haupt = (!neu && (this.stopps || []).find((x) => x.haupt)) || {};
    this._et = neu ? [] : (this.stopps || []).filter((x) => !x.haupt).map(({ ort, an, ab, notiz }) => ({ ort, an, ab, notiz }));
    // Früher standen die Zwischenziele als ein Text im Feld: beim ersten Ändern in einzelne Orte zerlegen
    if (!neu && !this.stopps?.length) this._et = this.text("zwischenziele").split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean).map((ort) => ({ ort, an: "", ab: "", notiz: "" }));
    const feld = (n, t, v, p) => `<label>${t}<span class="feld"><input name="${n}" data-pebs-x="aus" value="${esc(v)}" placeholder="${esc(p)}" maxlength="250"><button type="button" data-leer="${n}" aria-label="${t} leeren">✕</button></span></label>`;
    this.teile.form = null;
    this.setze("form", `<form class="karte"><h2>${neu ? "Urlaub planen" : "Reise ändern"}</h2><div class="zwei">
      <label>Abfahrt<input type="datetime-local" name="abfahrt" required value="${neu ? f(b, 10) : fuerFeld(this.z("abfahrt"))}"></label>
      <label>Rückkehr zu Hause<input type="datetime-local" name="rueckkehr" required value="${neu ? f(new Date(+b + 7 * TAG), 16) : fuerFeld(this.z("rueckkehr"))}"></label></div>
      ${feld("ziel", "Wohin fahrt ihr?", neu ? "" : this.text("ziel"), "z. B. Istrien, Kroatien")}
      <div class="zeiten"><label>Ankunft am Ziel<input type="date" name="ziel_an" value="${haupt.an || ""}"></label><label>Weiterfahrt<input type="date" name="ziel_ab" value="${haupt.ab || ""}"></label></div>
      <div><legend>Zwischenziele, auch auf der Rückfahrt</legend><div class="etappen"></div><button type="button" class="plus" data-a="etappe-neu">+ Zwischenziel</button></div>
      <label>Unterwegs mit<select name="fahrzeug">${(this.st(this.e("fahrzeug"))?.attributes.options || []).slice().sort((x, y) => String(x).localeCompare(String(y), "de", { sensitivity: "base", numeric: true })).map((o) => `<option ${o === this.z("fahrzeug") ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>
      <fieldset><legend>Länder, auch zur Durchfahrt</legend>${Object.entries(LAENDER).filter(([x]) => x !== "DE").map(([x, y]) => `<button type="button" data-l="${x}" class="${l.has(x) ? "an" : ""}" aria-pressed="${l.has(x)}">${y[0]} ${y[1]}</button>`).join("")}</fieldset>
      <div class="fehler" role="alert"></div><div class="knoepfe"><button type="submit" class="haupt">${neu ? "Speichern und einschalten" : "Speichern"}</button><button type="button" data-a="abbrechen">Abbrechen</button></div></form>`);
    this.etappenZeichnen();
    this.zeichnen();
    PebsPosition.zeigen(this.shadowRoot.querySelector("form.karte"));
  }
  etappenZeichnen(fokus) {
    const el = this.shadowRoot.querySelector(".etappen"), e = (i, f, typ, v, p) => `<input type="${typ}" data-et="${i}" data-f="${f}" value="${esc(v)}" ${p ? `placeholder="${esc(p)}" maxlength="120"` : ""}>`;
    el.innerHTML = this._et.map((x, i) => `<div class="etappe"><div class="kopfzeile"><span>${i + 1}. Zwischenziel</span>
      <button type="button" data-a="etappe-hoch" data-g="${i}" aria-label="Nach oben" ${i ? "" : "disabled"}>↑</button><button type="button" data-a="etappe-weg" data-g="${i}" aria-label="Zwischenziel entfernen">✕</button></div>
      <label>Ort${e(i, "ort", "text", x.ort, "z. B. Wien")}</label>
      <div class="zeiten"><label>Ankunft${e(i, "an", "date", x.an)}</label><label>Weiterfahrt${e(i, "ab", "date", x.ab)}</label></div>
      <label>Notiz${e(i, "notiz", "text", x.notiz, "z. B. Hotel, Adresse, was ihr vorhabt")}</label></div>`).join("");
    if (fokus !== undefined) el.querySelector(`[data-et="${fokus}"]`)?.focus();
  }
  /* Prüft die Etappen; gibt den Fehlertext zurück oder "" */
  etappenPruefen(liste, von, bis) {
    for (const x of liste) {
      const n = x.ort || "Das Reiseziel";
      if (x.an && x.ab && x.ab < x.an) return `${n}: Die Weiterfahrt liegt vor der Ankunft.`;
      for (const d of [x.an, x.ab]) if (d && (d < von || d > bis)) return `${n}: ${tagText(d)} liegt außerhalb der Reise.`;
    }
    return "";
  }
  async etappenSpeichern(liste) {
    const id = this.e("etappen");
    if (!this.st(id)) return;
    const alt = (await this._h.callWS({ type: "todo/item/list", entity_id: id })).items || [];
    // Erst die neuen anlegen, dann die alten löschen: Bricht es ab, geht nichts verloren
    for (const x of liste) {
      const d = [x.haupt && "Art: Reiseziel", x.ab && `Weiterfahrt: ${x.ab}`, x.notiz && `Notiz: ${x.notiz}`].filter(Boolean).join("\n");
      await this.dienst("todo", "add_item", { entity_id: id, item: x.ort, ...(x.an ? { due_date: x.an } : {}), ...(d ? { description: d } : {}) });
    }
    if (alt.length) await this.dienst("todo", "remove_item", { entity_id: id, item: alt.map((x) => x.uid) });
  }
  async speichern() {
    const f = this.shadowRoot.querySelector("form.karte"), w = (n) => f.querySelector(`[name="${n}"]`).value.trim(), fehler = f.querySelector(".fehler"), knopf = f.querySelector('[type="submit"]');
    if (!(datum(w("rueckkehr")) > datum(w("abfahrt")))) { fehler.textContent = "Die Rückkehr muss nach der Abfahrt liegen."; return; }
    if (this._neu && datum(w("rueckkehr")) < new Date()) { fehler.textContent = "Die Rückkehr liegt in der Vergangenheit."; return; }
    const etappen = this._et.map((x) => ({ ort: x.ort.trim(), an: x.an, ab: x.ab, notiz: x.notiz.trim() })).filter((x) => x.ort || x.an || x.ab || x.notiz);
    if (etappen.some((x) => !x.ort)) { fehler.textContent = "Bei einem Zwischenziel fehlt der Ort."; return; }
    const haupt = { ort: w("ziel"), an: w("ziel_an"), ab: w("ziel_ab"), notiz: "", haupt: true };
    if (!haupt.ort && (haupt.an || haupt.ab)) { fehler.textContent = "Zum Datum fehlt das Reiseziel."; return; }
    fehler.textContent = this.etappenPruefen([haupt, ...etappen], w("abfahrt").slice(0, 10), w("rueckkehr").slice(0, 10));
    if (fehler.textContent) return;
    knopf.disabled = true; knopf.classList.add("laeuft"); knopf.textContent = "wird gespeichert …"; fehler.textContent = "";
    try {
      const l = [...f.querySelectorAll("[data-l].an")].map((x) => x.dataset.l).join(",");
      const zeit = (n) => w(n).replace("T", " ") + ":00";
      await Promise.all([
        this.dienst("input_text", "set_value", { entity_id: this.e("ziel"), value: w("ziel") }),
        this.dienst("input_text", "set_value", { entity_id: this.e("zwischenziele"), value: etappen.map((x) => x.ort).join(", ").slice(0, 250) }),
        this.etappenSpeichern(haupt.an || haupt.ab ? [haupt, ...etappen] : etappen),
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
Object.assign(PebsUrlaubsmodus.prototype, losTeil({ PebsPosition, datum, esc, uhr, wann }), aendernTeil({ esc }));
if (!customElements.get("pebs-urlaubsmodus")) customElements.define("pebs-urlaubsmodus", PebsUrlaubsmodus);
window.customCards = window.customCards || [];
window.customCards.push({ type: "pebs-urlaubsmodus", name: "peBs Urlaubsmodus", description: "Urlaub planen: Checkliste, Automatik, Heizung mit Ersparnis" });
