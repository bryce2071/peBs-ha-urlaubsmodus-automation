/* peBs Urlaubsmodus – Knopf „Wir fahren jetzt los“: Prüfung vor der Abfahrt.
 * Die Methoden hängt peBs-urlaubsmodus.js an die Karte an (this = Karte). */
export const losTeil = ({ PebsPosition, datum, esc, uhr, wann }) => ({
  /* Knopf „Wir fahren jetzt los“: Was ein Sensor sicher bestätigt, wird abgehakt. Übrig bleibt, was noch zu tun ist.
     rot = Sensor widerspricht (bei „pruef“ auch dann, wenn schon abgehakt), gelb = Sensor weiß es nicht, sonst nur nicht abgehakt. */
  losStand(a, r, ab) {
    const farbe = (p, f) => (p.live || []).some((l) => l.f === f), alle = this.gruppen(a, r).flatMap((x) => x.p).filter((p) => !p.frei);
    const liste = alle.filter((p) => !p.batt), batt = alle.filter((p) => p.batt && !ab(p)); // Batterien nur als Hinweis, sie halten niemanden auf
    const sicher = liste.filter((p) => p.auto && farbe(p, "gut") && !farbe(p, "rot"));
    const rot = liste.filter((p) => farbe(p, "rot") && (p.pruef || !ab(p)));
    const rest = liste.filter((p) => !ab(p) && !rot.includes(p) && !sicher.includes(p));
    const pack = (this.c.packliste ? this.packen(a, r) : []).flatMap((x) => x.p).filter((p) => !p.frei && !ab(p));
    return { sicher, rot, batt, gelb: rest.filter((p) => farbe(p, "gelb")), offen: rest.filter((p) => !farbe(p, "gelb")), pack };
  },
  losHtml(a, r, ab, weg) {
    if (this._los === "fahrt") return `<div class="karte los gut" role="status"><h2>🚗 Gute Fahrt!</h2><p>Der Urlaubsmodus läuft. Was im Haus passiert, steht unten unter „Das passiert automatisch“.</p><div class="knoepfe"><button data-a="los-zu">Schließen</button></div></div>`;
    if (this._los !== "auf") return "";
    const s = this.losStand(a, r, ab), n = s.rot.length + s.gelb.length + s.offen.length + s.pack.length;
    this.losAbhaken(s, ab);
    // Bei schon Abgehaktem, dem der Sensor widerspricht, bleibt der Hinweis stehen
    const rot = (p) => (ab(p) ? `<div class="punkt"><button data-k="${p.k}" role="checkbox" aria-checked="true" aria-label="${esc(p.t)}"><i></i></button><div><div class="t">${esc(p.t)}</div>${p.live.map((l) => `<div class="live ${l.f}">${esc(l.x)}</div>`).join("")}<div class="u">Ist abgehakt, stimmt aber nicht.</div></div></div>` : this.punkt(p, false, true));
    const teil = (titel, l, f = (p) => this.punkt(p, false, true)) => (l.length ? `<h3>${titel} <span class="orange">${l.length}</span></h3>${l.map((p) => f(p)).join("")}` : "");
    const laedt = this.c.kalender && !this.termine;
    return `<div class="karte los ${s.rot.length ? "rot" : n ? "gelb" : "gut"}"><h2>${s.rot.length ? "🛑 Stopp! Geht noch mal zurück" : n ? "✋ Moment, da fehlt noch etwas" : "✅ Alles erledigt, ihr könnt los"}</h2>
      ${n ? `<p>${n === 1 ? "Ein Punkt ist" : `${n} Punkte sind`} noch offen. Hier abhaken, dann verschwinden sie.</p>` : ""}
      ${laedt ? `<div class="live gelb">Kalender noch nicht gelesen, Termine und Mülltonnen können fehlen</div>` : ""}
      ${teil("Das stimmt noch nicht", s.rot, rot)}${teil("Bitte selbst nachsehen", s.gelb)}${teil("Noch nicht abgehakt", s.offen)}
      ${s.pack.length ? `<details data-auf="lospack" ${this.auf.has("lospack") ? "open" : ""}><summary><h3>Noch nicht eingepackt <span class="orange">${s.pack.length}</span></h3></summary>${s.pack.map((p) => this.punkt(p, false, true)).join("")}</details>` : ""}
      ${s.sicher.length ? `<h3>Geprüft und abgehakt</h3>${s.sicher.map((p) => p.live.map((l) => `<div class="live ${l.f}">${l.f === "gut" ? `${esc(p.t)}: ` : ""}${esc(l.x)}</div>`).join("")).join("")}` : ""}
      ${s.batt.length ? `<h3>Nur zur Info: Batterien</h3><p class="leise">Hält euch nicht auf, geht auch nach dem Urlaub.</p>${s.batt.map((p) => `<div class="live gelb">${esc(p.t)}: ${esc(p.live.map((l) => l.x).join(", "))}</div>`).join("")}` : ""}
      ${weg ? "" : `<p class="leise">Geplant ist die Abfahrt ${esc(wann(a, new Date()))} um ${uhr(a)} Uhr. „${n ? "Trotzdem losfahren" : "Losfahren"}“ setzt sie auf jetzt: Heizung und Warmwasser gehen dann gleich herunter. „Schließen“ ändert daran nichts.</p>`}
      ${this._losFehler ? `<div class="fehler" role="alert">${esc(this._losFehler)}</div>` : ""}
      <div class="knoepfe"><button class="${n ? "" : "haupt"}" data-a="los-fahrt">${n ? "Trotzdem losfahren" : "Losfahren"}</button><button data-a="los-zu">Schließen</button></div></div>`;
  },
  /* Häkchen an den Sensorstand angleichen, solange die Prüfung offen ist */
  losAbhaken(s, ab) {
    if (this._hakt) return;
    const dazu = s.sicher.filter((p) => !ab(p)).map((p) => p.k);
    if (dazu.length) this.haken(dazu);
  },
  async haken(dazu, weg = []) {
    this._hakt = true;
    try {
      const s = this.erledigt(); weg.forEach((k) => s.delete(k)); dazu.forEach((k) => s.add(k));
      await this.dienst("input_text", "set_value", { entity_id: this.e("erledigt"), value: this.kuerzen(s) });
      setTimeout(() => { this._hakt = false; this.zeichnen(); }, 800); // erst den neuen Zustand ankommen lassen
      return true;
    } catch (e) { this._losFehler = "Abhaken hat nicht geklappt: " + (e?.message || e); setTimeout(() => { this._hakt = false; }, 5000); return false; }
  },
  /* Der input_text fasst 255 Zeichen: sonst alte Kürzel wegräumen, die es in dieser Liste nicht mehr gibt */
  kuerzen(s) {
    const v = [...s].join(",");
    if (v.length <= 255) return v;
    const da = new Set(["los", ...[...this.shadowRoot.querySelectorAll("button[data-k]")].map((x) => x.dataset.k)]);
    return [...s].filter((x) => da.has(x)).join(",").slice(0, 255);
  },
  async losPruefen() {
    if (this._los === "laeuft") return;
    this._los = "laeuft"; this._losFehler = ""; this.zeichnen();
    // Kalender (Mülltonnen, Termine) frisch lesen, aber niemanden an der Haustür warten lassen
    await Promise.race([Promise.resolve(this.holen()).catch(() => {}), new Promise((ok) => setTimeout(ok, 6000))]);
    const a = datum(this.z("abfahrt")), r = datum(this.z("rueckkehr"));
    if (a && r) { // Häkchen zurücknehmen, denen ein Sensor klar widerspricht (Tür wieder auf)
      const f = this.erledigt(), falsch = this.gruppen(a, r).flatMap((x) => x.p).filter((p) => p.auto && f.has(p.k) && p.live.some((l) => l.f === "rot")).map((p) => p.k);
      if (falsch.length) await this.haken([], falsch);
    }
    this._los = "auf"; this.zeichnen();
    PebsPosition.zeigen(this.shadowRoot.querySelector('[data-t="los"]'), { oben: true });
  },
  async losFahren() {
    const a = datum(this.z("abfahrt")), j = new Date(), z = (n) => String(n).padStart(2, "0");
    this._losFehler = "";
    try {
      if (a > j) await this.dienst("input_datetime", "set_datetime", { entity_id: this.e("abfahrt"), datetime: `${j.getFullYear()}-${z(j.getMonth() + 1)}-${z(j.getDate())} ${z(j.getHours())}:${z(j.getMinutes())}:00` });
      if (await this.haken(["los"])) this._los = "fahrt";
    } catch (e) { this._losFehler = "Losfahren hat nicht geklappt: " + (e?.message || e); }
    this.zeichnen();
  },
});
