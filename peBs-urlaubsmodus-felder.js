/* peBs Urlaubsmodus – Felder im Karten-Editor und Umrechnen der flachen Packliste (ab 1.6.1 eigene Datei) */
// Ab 1.6.0 schreibt der Karten-Editor die Packliste flach: packbereiche und packpunkte (Punkt → Bereich über den Namen).
// Die Karte rechnet weiter mit packliste (Bereiche mit punkten darin), die alte Schreibweise gilt weiter.
export function packAusFeldern(c, kuerzel) {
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
export class PebsFelder {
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

export function urlaubFelder() {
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
