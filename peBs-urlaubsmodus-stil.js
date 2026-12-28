/* Stile der Karte peBs Urlaubsmodus */
export const CSS = `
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
.punkt>button.weg-knopf ha-icon{--mdc-icon-size:20px}.punkt .gespeichert{padding:2px 0}section+details{margin-top:16px}
form textarea{width:100%;padding:11px;border-radius:10px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font:inherit;font-size:16px;resize:vertical;field-sizing:content;min-height:64px}
.neu{margin-bottom:8px}.neu .rot-knopf{background:var(--error-color,#c62828)!important;color:#fff;border-color:transparent!important;font-weight:600}
.etappe{display:grid;gap:10px;padding:12px;border:1px solid var(--divider-color);border-radius:12px;margin-bottom:10px}.etappe .kopfzeile{display:flex;align-items:center;gap:4px;font-weight:600}.etappe .kopfzeile span{margin-right:auto}.etappe .kopfzeile button{border:0;background:none;min-width:44px;min-height:44px;color:var(--secondary-text-color)}.etappe .kopfzeile button:disabled{opacity:.3}
.zeiten{display:grid;grid-template-columns:1fr 1fr;gap:10px}form input[type=date]{padding-left:8px;padding-right:6px}
.plan{list-style:none;margin:14px 0 0;padding:0;color:#fff;font-size:15px;display:grid}.plan li{display:grid;grid-template-columns:auto 1fr;gap:0 12px;padding:0 0 10px;position:relative}.plan li::before{content:"";width:11px;height:11px;border-radius:50%;border:2px solid #fff;margin-top:5px;grid-row:1/3}.plan li:not(:last-child)::after{content:"";position:absolute;left:5px;top:19px;bottom:-4px;width:1px;background:rgba(255,255,255,.55)}.plan li.jetzt::before{background:#fff}.plan b{font-weight:650;overflow-wrap:anywhere}.plan span{grid-column:2;font-size:14px;opacity:.9}
.vorschlag{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--divider-color)}.vorschlag span{flex:1;min-width:0;overflow-wrap:anywhere}.vorschlag button{border:1px solid var(--divider-color);background:none;color:var(--primary-color);border-radius:10px;padding:8px 12px;min-height:44px}
.gross-knopf{width:100%;min-height:48px;margin-top:10px}.gross-knopf:disabled{opacity:.6}
.los-knopf{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;max-width:560px;min-height:68px;margin-top:18px;padding:14px 20px;border:0;border-radius:16px;background:#2e7d32;color:#fff;font-size:clamp(20px,5.6vw,26px);font-weight:800;line-height:1.15;box-shadow:0 0 0 2px rgba(255,255,255,.55)}.los-knopf ha-icon{--mdc-icon-size:32px;flex:none}.kopf.weg .los-knopf{background:#fff;color:#1b5e3b}
.los{border-width:3px}.los.rot{border-color:var(--error-color,#c62828)}.los.gelb{border-color:#ef6c00}.los.gut{border-color:var(--success-color,#2e7d32);color:inherit}.los>h2{font-size:24px;font-weight:800}.los.rot>h2{color:var(--error-color,#c62828)}.los summary h3{margin:0}.los>details{margin-top:14px}
.los .knoepfe button{min-height:48px;border-radius:10px;padding:10px 16px}.los .knoepfe button:not(.haupt){border:1px solid var(--divider-color);background:none}
button:focus-visible,summary:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid var(--primary-color);outline-offset:2px}@media(prefers-reduced-motion:reduce){.laeuft{animation:none}}
`;
