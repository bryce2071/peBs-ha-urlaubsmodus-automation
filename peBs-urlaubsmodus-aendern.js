/* peBs Urlaubsmodus – Punkte ändern, löschen und zurückholen.
 * Die Methoden hängt peBs-urlaubsmodus.js an die Karte an (this = Karte).
 * Eigene Punkte werden direkt in ihrer To-do-Liste geändert. Für feste Punkte (Karte, Kartenkonfiguration, Kalender) liegt je
 * geändertem oder gelöschtem Punkt ein Eintrag in der To-do-Liste „angepasst“; das Original bleibt unberührt. */
const glatt = (s) => String(s || "").replace(/\s+/g, " ").trim();
export const aendernTeil = ({ esc }) => ({
  anpassungLesen(x) {
    const f = (n) => new RegExp(`^${n}:[ \\t]*(.*)$`, "m").exec(x.description || "")?.[1].trim();
    return { uid: x.uid, id: f("Kürzel") || "", t: x.summary || "", weg: f("Art") === "gelöscht", nurZusatz: f("Text") === "wie Original", u: f("Zusatz"), einmal: f("Gilt") === "nur diese Reise" };
  },
  punktId(p) { return p.uid ? "own/" + p.uid : (p.q ? "pack/" : "liste/") + p.k; },
  /* Änderungen auf eine Liste von Punkten anwenden, gelöschte fallen weg */
  anpassen(liste) {
    return liste.map((p) => {
      const o = p.uid ? null : (this.angepasst || []).find((x) => x.id === this.punktId(p));
      if (!o) return p;
      return o.weg ? null : { ...p, t: o.nurZusatz ? p.t : o.t, u: o.u ?? p.u, origT: p.t, origU: p.u, geaendert: true };
    }).filter(Boolean);
  },
  anpassenGruppen(g) {
    for (const x of g) { const n = x.p.length; x.p = this.anpassen(x.p); x.geloescht = n - x.p.length; }
    return g;
  },
  /* Stift rechts am Punkt; ohne To-do-Liste für Änderungen nur an eigenen Punkten */
  stift(p) {
    if (!p.uid && !this.angepasst) return "";
    const id = this.punktId(p);
    (this._punkte ||= new Map()).set(id, p);
    return `<button class="weg-knopf" data-a="bearbeiten" data-g="${esc(id)}" aria-label="${esc(p.t)} ändern oder löschen"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>`;
  },
  aendernHtml(p) {
    const n = this._ed, zu = n.laeuft ? "disabled" : "";
    const folge = p.uid ? "Dein eigener Punkt wird endgültig gelöscht." : `${p.einmal ? "Gilt nur für diese Reise." : "Gilt ab jetzt für jede Reise."} Zurückholen geht unten in der Liste unter „Gelöschte Punkte“.${p.pruef ? " „Wir fahren jetzt los“ prüft das dann auch nicht mehr." : ""}`;
    return `<form class="neu" data-edit="1"><label>Text<textarea name="atext" rows="2" maxlength="300"></textarea></label>
      ${p.uid ? "" : `<label>Zusatz darunter<textarea name="azusatz" rows="2" maxlength="600" placeholder="kein Zusatz"></textarea></label>`}
      ${n.frage ? `<div role="alert"><b>Wirklich löschen?</b> ${folge}</div>
      <div class="knoepfe"><button type="button" class="rot-knopf ${n.laeuft ? "laeuft" : ""}" data-a="punkt-weg" ${zu}>${n.laeuft ? "wird gelöscht …" : "Ja, löschen"}</button><button type="button" data-a="punkt-behalten" ${zu}>Nein, behalten</button></div>`
      : `<div class="knoepfe"><button type="submit" class="haupt ${n.laeuft ? "laeuft" : ""}" ${zu}>${n.laeuft ? "wird gespeichert …" : "Speichern"}</button><button type="button" data-a="punkt-loeschen" ${zu}>Löschen</button>${p.geaendert ? `<button type="button" data-a="punkt-original" ${zu}>Original zurück</button>` : ""}<button type="button" data-a="punkt-zu" ${zu}>Abbrechen</button></div>`}
      ${n.fehler ? `<div class="fehler" role="alert">${esc(n.fehler)}</div>` : ""}</form>`;
  },
  /* Eingetipptes nach dem Zeichnen wieder einsetzen */
  aendernFuellen(el) {
    if (!this._ed) return;
    for (const [n, k] of [["atext", "t"], ["azusatz", "u"]]) { const f = el.querySelector(`[name="${n}"]`); if (f) f.value = this._ed[k]; }
  },
  geloeschtHtml(art, dauer) {
    const l = (this.angepasst || []).filter((x) => x.weg && x.id.startsWith(art + "/"));
    if (!l.length) return "";
    const auf = "weg-" + art;
    return `<details data-auf="${auf}" ${this.auf.has(auf) ? "open" : ""}><summary class="klein">Gelöschte Punkte (${l.length})</summary>${this._holFehler ? `<div class="fehler" role="alert">${esc(this._holFehler)}</div>` : ""}
      ${l.map((x) => `<div class="vorschlag"><span>${esc(x.t.replaceAll("{tage}", dauer))}${x.einmal ? ` <em class="leise">nur diese Reise</em>` : ""}</span><button data-a="zurueckholen" data-g="${esc(x.uid)}">Zurückholen</button></div>`).join("")}</details>`;
  },
  /* true = Knopf gehörte hierher */
  aendernKlick(a, g) {
    const n = this._ed;
    if (a === "bearbeiten") { const p = this._punkte?.get(g); if (p) { this._np = null; this._ed = { id: g, p, t: p.t, u: p.u || "" }; } }
    else if (a === "punkt-zu") this._ed = null;
    else if (a === "punkt-loeschen") n.frage = true;
    else if (a === "punkt-behalten") n.frage = false;
    else if (a === "punkt-weg") { this.aendernLauf(() => this.punktLoeschen(n)); return true; }
    else if (a === "punkt-original") { this.aendernLauf(() => this.anpassungWeg(n.id)); return true; }
    else if (a === "zurueckholen") { this.zurueckholen(g); return true; }
    else return false;
    this.neuZeichnen();
    return true;
  },
  async aendernLauf(tun, ok) {
    const n = this._ed;
    if (!n || n.laeuft) return;
    n.laeuft = true; n.fehler = ""; this.neuZeichnen();
    try {
      await tun();
      if (this._ed === n) this._ed = null;
      if (ok) { this._edOk = n.id; setTimeout(() => { if (this._edOk === n.id) { this._edOk = null; this.zeichnen(); } }, 3000); }
    } catch (e) { n.fehler = "Hat nicht geklappt: " + (e?.message || e); }
    n.laeuft = false; this.neuZeichnen();
  },
  aendernSpeichern() {
    const n = this._ed, p = n?.p;
    if (!n || n.laeuft) return null;
    // Aus „7 Tage“ wird wieder der Platzhalter, damit die Menge bei der nächsten Reise stimmt
    const roh = (s) => (p.tage ? glatt(s).replace(new RegExp(`(^|[^\\d.,])${p.tage}(?= Tag)`, "g"), "$1{tage}") : glatt(s));
    const t = roh(n.t), u = roh(n.u);
    if (!t) { n.fehler = "Der Text darf nicht leer sein. Zum Entfernen „Löschen“ nehmen."; return this.neuZeichnen(); }
    return this.aendernLauf(() => {
      if (p.uid) return this.dienst("todo", "update_item", { entity_id: this.e("eigene_punkte"), item: p.uid, rename: t });
      const origT = glatt(p.geaendert ? p.origT : p.rohT ?? p.t), origU = glatt(p.geaendert ? p.origU : p.rohU ?? p.u);
      if (t === origT && u === origU) return this.anpassungWeg(n.id);
      return this.anpassungSetzen(n.id, t, [`Kürzel: ${n.id}`, "Art: geändert", ...(t === origT ? ["Text: wie Original"] : []), ...(u !== origU ? [`Zusatz: ${u}`] : [])], p.einmal);
    }, true);
  },
  punktLoeschen(n) {
    if (n.p.uid) return this.dienst("todo", "remove_item", { entity_id: this.e("eigene_punkte"), item: [n.p.uid] });
    return this.anpassungSetzen(n.id, glatt(n.p.rohT ?? n.p.t), [`Kürzel: ${n.id}`, "Art: gelöscht"], n.p.einmal);
  },
  anpassungSetzen(id, t, zeilen, einmal) {
    const da = (this.angepasst || []).find((x) => x.id === id), entity_id = this.e("angepasst");
    const description = [...zeilen, `Gilt: ${einmal ? "nur diese Reise" : "jede Reise"}`].join("\n");
    return da ? this.dienst("todo", "update_item", { entity_id, item: da.uid, rename: t, description }) : this.dienst("todo", "add_item", { entity_id, item: t, description });
  },
  async anpassungWeg(id) {
    const l = (this.angepasst || []).filter((x) => x.id === id).map((x) => x.uid);
    if (l.length) await this.dienst("todo", "remove_item", { entity_id: this.e("angepasst"), item: l });
  },
  async zurueckholen(uid) {
    this._holFehler = "";
    try { await this.dienst("todo", "remove_item", { entity_id: this.e("angepasst"), item: [uid] }); } catch (e) { this._holFehler = "Zurückholen hat nicht geklappt: " + (e?.message || e); }
    this.zeichnen();
  },
});
