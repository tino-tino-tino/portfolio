/* Helimea - moteur commun des sections (ciel, moment de la journee, meteo, animations)
   Chaque section porte data-hm-section="nom" ; ce fichier les initialise, y compris
   quand l'editeur Shopify recharge une section. */
(function () {
  if (window.HM && window.HM.ready) return;

  /* ---------- outils ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ridge(seed, rough) {
    const r = rng(seed), N = 256, a = new Array(N + 1); a[0] = r(); a[N] = r();
    let step = N, d = 1;
    while (step > 1) { const h = step / 2; for (let i = h; i < N; i += step) a[i] = (a[i - h] + a[i + h]) / 2 + (r() - .5) * d; d *= rough; step = h; }
    const mn = Math.min(...a), mx = Math.max(...a); return a.map(v => (v - mn) / (mx - mn));
  }
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DESIGN = !!(window.Shopify && window.Shopify.designMode);

  /* Vraie ligne de crete : massif du Mont-Blanc vu depuis le Brevent [azimut, elevation en degres] */
  const RIDGE = [[63,2.2],[68,3.6],[73,5.57],[76,4.6],[79.3,5.44],[84,5.0],[87.5,7.2],[89.6,8.76],[90.8,7.45],[93,5.6],[97,4.2],[103,3.2],[108,4.8],[113.7,6.64],[116,6.0],[118.8,6.98],[121.7,6.91],[124.3,7.5],[128,7.0],[131.9,7.07],[133.2,8.87],[138,8.0],[142,8.6],[147.8,10.21],[151,8.9],[155.6,10.26],[159,9.9],[162.5,10.84],[165.5,10.4],[169.1,11.19],[173,10.6],[178,9.78],[181,8.9],[183.9,8.14],[185.5,7.7],[187.4,7.87],[193,5.8],[200,3.6],[208,2.4]];
  const DENSE = (() => {
    const r = rng(42), out = [];
    for (let i = 0; i < RIDGE.length - 1; i++) {
      const [a0, e0] = RIDGE[i], [a1, e1] = RIDGE[i + 1], L = a1 - a0;
      const mid = (a0 + a1) / 2, jag = mid > 110 && mid < 136 ? 1.7 : mid > 158 && mid < 182 ? .45 : 1;
      const n = Math.max(2, Math.round(L * 4));
      let step = 1; while (step < n) step *= 2; const tmp = new Array(step + 1).fill(0); let d = Math.min(.55, L * .07) * jag, st = step;
      while (st > 1) { const h = st / 2; for (let k = h; k < step; k += st) tmp[k] = (tmp[k - h] + tmp[k + h]) / 2 + (r() - .5) * d; d *= .55; st = h; }
      for (let k = 0; k < n; k++) { const t = k / n; out.push([a0 + L * t, e0 + (e1 - e0) * t + tmp[Math.round(t * step)]]); }
    }
    out.push(RIDGE[RIDGE.length - 1]); return out;
  })();
  /* Silhouettes Helimea (fichiers montagnes_pour_le_site 01 a 05, du fond vers l avant), repere 1290 x 400 */
  /* calage vertical de chaque plan (comme sur la maquette) : le Mont-Blanc (1) et la chaine (3) sont remontes ; le dessin va de -65 a 400 */
  const SCENE_DY = [-102, 0, -75, 0, 0], SCENE_TOP = -65;
  const SCENE = ['0,194.3,15.7,187.8,30.1,169.6,49.4,171.5,55.6,185.4,79.3,185.1,86.6,191.6,104.6,188.9,113.5,189.4,129.6,183.5,154.8,192.4,177.7,176.1,194.8,157.9,200.5,159.1,208.1,153.6,214.3,156.9,218.7,155,227.4,162.3,238.3,164.5,256.2,159.9,278.8,174,294.2,177,311.9,166.4,323.1,164.8,335.3,155,345.8,152.3,368.5,137,374.5,143.5,389.8,138.6,399.3,139.5,409.5,131.2,420.1,136.3,445.1,98,463.8,82.7,467,85.5,504.1,56.9,516.2,56.9,534,48.1,546.3,47.1,550.7,49.4,586.8,47.1,606.1,40.9,651.5,67.4,655.7,67.6,658.1,70,666.7,74.1,681.8,75.2,684.5,78.6,701.4,80.6,722,94.3,731.6,89.4,733.3,91.1,760.5,88.3,770,93.5,778.5,85.4,782.3,85.2,789.5,78.3,795.2,80.9,808.8,91.8,820.3,92,825.8,96.5,833.3,97.7,836.2,103.4,851.5,119.2,862.3,125.9,866.1,119.3,868.4,119.2,882.4,112.6,889.2,102,895.1,102.7,900.3,102.3,908,107,917.3,107.8,928.6,93.7,945.4,92.9,952.1,97.8,958.3,106.6,968.8,125.2,988.5,145.8,1040.4,160.7,1077.6,156.6,1099.6,167.5,1137.7,161.5,1142.8,168.8,1163.8,163.1,1168.3,169.7,1197.1,161,1211,151.5,1216.7,153.9,1225.2,154.3,1233.9,163.1,1240,163.7,1245.3,179.3,1258.7,180.2,1260.3,183.8,1278.3,183.4,1289.9,194.3',
    '0,231,15,221.7,36.1,223.9,60.2,226.4,73.6,220.3,100.2,220.3,163.4,204.4,267.5,160.1,283.7,149.4,283.7,144.2,289.4,142.8,290.3,136.1,302.7,136.1,304.2,132.2,309.1,128.4,309.1,123.9,310.9,117.5,320.1,117.5,321.4,112.4,323.8,111.7,325.3,108.1,339.6,111.7,341.9,109.8,350.1,110.4,353.1,107.5,359.6,108.3,361.8,104,367.5,105.2,372.3,106,376.3,105.2,376.8,104,382.3,104,386.5,106.8,392.6,107,393,107.5,398,105.5,406.7,108.4,412,109.9,418.9,109.7,420.9,111.3,426.7,110.9,461.8,122,476.8,129.6,498.4,130.2,514,124.9,525.5,129.8,529.7,119.4,533,119.3,534.8,111.8,539.5,111.2,541.8,99.9,546.5,99.4,554.6,95.6,561.9,87,565.6,84.9,593.1,61,608.5,59.1,646.9,61.5,676.5,59.1,686,56.4,711.1,56.4,716.7,46.3,720,43.6,721,40.9,732,34.1,755.6,29.2,773.8,27.6,802.2,25.6,811.9,20.9,822.7,20.1,829.5,16.8,849.7,11.8,872.1,4.8,888.3,4.3,898,1,908.1,1,908.1,2.2,927.3,1,929.7,8.9,938.6,9.5,942.6,14.1,945,49.3,945.7,50.1,947.1,65.5,964.8,75.3,965.7,78.2,978.5,94.1,985.5,97.8,993.8,106.2,998.1,115,1003.9,115.3,1007.1,121.9,1012.8,123.9,1023.4,124.1,1029.2,130.6,1047.5,135.1,1061.2,135.1,1076.6,140.3,1081.3,142.8,1089.8,145.1,1107,146.7,1119,152.2,1138.5,155.1,1144.6,158.4,1154.6,159.4,1157.4,160.6,1162.2,161.1,1171.1,166.8,1190.4,168.8,1289.9,172.7,1289.9,231',
    '0,259.2,20.8,240.7,40.4,231.4,61,210.8,67.8,209,77.7,203,94.6,205.1,127.5,192.9,143,192.9,185.4,177.1,202.1,177.8,245.1,166.8,296.2,192.1,332.8,214.2,376.1,222,398.9,222.5,419.4,213,429.2,213,450.8,208.2,457.7,209.4,492.4,202,495.6,205.8,517.6,207,522.1,202.7,558.7,201,564.7,205.5,570.9,206.3,601.3,236.1,612.7,234.7,624.4,240.9,643.8,250.5,667.7,256.7,676.5,257.5,686.6,258.7,695.2,262.7,707.1,268.4,721.9,273.6,740.3,271,752.8,274,768.5,280.4,786.6,290.6,804.4,299.7,819.1,301.7,847.8,311.5,890.9,307.3,926.6,305.8,956,296.4,996.6,281.4,1035.1,268.4,1059.2,262.2,1069.1,260.3,1072.8,258.7,1076,258.9,1079.9,258.6,1099.3,250.2,1103.6,250.2,1139.7,235.1,1144.3,235,1154.9,240.7,1159.9,241.5,1164.9,241.5,1169.6,245.2,1173.5,247.6,1187.5,249.1,1193.5,250.1,1198.5,249.9,1200.4,249.1,1204.7,248.8,1206.1,251.4,1220.2,255.3,1227.9,257.8,1233.4,259.2,1235,259.2,1240.2,259.3,1242.9,257.7,1244.2,254.1,1249.3,251.7,1261.5,248.4,1264.9,247.6,1267,246,1272,243.9,1277.2,241.2,1284.8,239.7,1289.9,239.9',
    '0,343.8,0,292.5,125.6,281.1,239.4,275.4,366.4,275.4,496.3,275.4,541.1,275.4,541.1,248.2,552,243,567.4,244.6,571.9,246.8,571.9,224,573.8,202.9,582.5,179.5,584.5,170.7,582.5,168.3,584.5,162.8,584.5,158.8,587.8,158.8,587.8,162.8,590,165.5,590,170.4,589,172.8,589,175.2,590,179.7,596.1,194.9,596.1,174.7,603.5,174.9,605.8,174.5,605.8,138.2,603.3,138.2,603.3,133.2,608.1,133.2,608.1,130.5,611.3,130.5,611.3,133.6,615.4,133.6,615.4,138.1,611.4,138.1,611.4,174.4,614.6,175.5,624.9,175.5,624.9,188.5,622.9,188.5,622.9,210,636.4,208.4,642.1,205,644.3,197.4,649.7,197.4,649.7,156.2,660.5,156.2,662.7,156.2,662.7,112.2,660.1,112.2,660.1,110,662.7,110,662.7,107.6,665.2,107.6,665.2,110,667.2,110,667.2,112.2,664.9,112.2,664.9,155.9,678.8,155.9,678.8,179.8,684,179.8,686.1,179.8,686.1,140.4,683.8,140.4,683.8,138,686.1,138,686.1,135.7,688.4,135.7,688.4,138,690.8,138,690.8,140.3,688.5,140.3,688.5,179.8,702.8,179.8,702.8,190.1,707.1,188.4,707.5,185.1,712.1,185.1,712.1,172.2,712.1,169.8,710.4,168.4,708,166.3,707.4,162.8,707.7,160.9,710.1,161,710.9,161.9,712.1,162.5,711.7,160.4,712.4,159.4,713.7,159.3,714.6,159.6,714.6,160.8,714,161.9,714,163.1,714,164.6,714.6,166.8,714.6,169.2,714.6,170.2,714.6,172.1,714.6,185.1,719.2,185.1,731.4,197.5,731.4,173.1,729.2,170.9,729.2,162.8,732.8,159.2,742.6,159.2,742.6,145.6,743.9,144.3,743.9,116.5,741.1,116.5,741.1,113.7,743.9,113.7,743.9,110.5,746.8,110.5,746.8,113.7,749,113.7,749,116.8,746.7,116.8,746.7,144.5,748,145.8,748,159.4,762,159.4,763.5,166.2,762.4,171.5,762.2,186.9,759,186.9,759,273.5,767.7,264.9,784,267.5,800.9,283.4,811.8,306.9,892.1,311.6,940.5,311.6,1142.4,311.6,1208.8,311.6,1238.2,329.6,1283.7,343.8,1289.9,343.8',
    '0,332.8,34.8,334.7,74.6,334.7,92.2,336.6,136.8,339.4,175.3,339.4,184.3,339.4,197.4,343.2,228.2,341.8,241.8,338,291.4,336.8,301.4,334.2,339.6,332.8,359.8,332.8,386.8,333.9,399.9,334.4,415.1,332.8,425.5,336.8,433.6,332.8,455.4,331.6,458.5,333.2,475.8,331.6,526.9,334.2,532.1,336.3,553,335.6,566.5,337.4,628.5,341.1,667.2,340.1,680,340.8,710.6,343.2,735.1,335.1,745.8,333.9,756,337.4,775.9,334.7,838.3,331.6,842.4,328.7,906.2,328.7,914.8,330.4,925.7,328.7,931.4,331.6,971.8,332.8,977.7,331.1,1008.1,331.1,1024.7,332.5,1059.8,333,1072.7,328.7,1113.5,327.5,1133.4,325.4,1166,323.5,1178.8,325.2,1217.5,328.2,1263.8,331.1,1289.9,331.3'].map((s, l) => { const n = s.split(',').map(Number), p = [], dy = SCENE_DY[l]; for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1] + dy]); return p; });


  /* ---------- heure, soleil, moment de la journee ---------- */
  const Q = new URLSearchParams(location.search);
  const forcedMin = (h => { if (!h) return null; const [a, b] = h.split(':').map(Number); return isNaN(a) ? null : a * 60 + (b || 0); })(Q.get('heure'));
  function date() { const d = new Date(); if (forcedMin !== null) { d.setHours(0, 0, 0, 0); d.setMinutes(forcedMin); } return d; }
  function sunPos(dt, lat, lon) {
    const r = Math.PI / 180, doy = (dt - Date.UTC(dt.getUTCFullYear(), 0, 0)) / 864e5;
    const decl = 23.44 * Math.sin(r * (360 / 365) * (doy - 81));
    const utcH = dt.getUTCHours() + dt.getUTCMinutes() / 60 + dt.getUTCSeconds() / 3600;
    const ha = (utcH + lon / 15 - 12) * 15;
    const elv = Math.asin(Math.sin(lat * r) * Math.sin(decl * r) + Math.cos(lat * r) * Math.cos(decl * r) * Math.cos(ha * r)) / r;
    return { el: elv, ha };
  }
  let LOC = { lat: 45.924, lon: 6.869 };
  function readConfig() {
    const c = document.querySelector('[data-hm-lat]');
    if (c) { const la = parseFloat(c.dataset.hmLat), lo = parseFloat(c.dataset.hmLon); if (!isNaN(la) && !isNaN(lo)) LOC = { lat: la, lon: lo }; }
  }
  /* ---------- cycle visuel du soleil ----------
     Le soleil sort de derriere les montagnes a gauche au vrai lever, traverse toute la page et se couche a droite au vrai coucher.
     hr = hauteur du disque : 0 = le haut du disque touche la crete, 1 = disque entierement visible (debut du jour).
     Aube / soir = pendant que le disque sort ou rentre ; jour = disque entier visible ; nuit = disque cache. */
  const RISE_MIN = 40, SUNCACHE = {};
  function sunTimes(day) {
    const key = day.getFullYear() + '-' + day.getMonth() + '-' + day.getDate() + '|' + LOC.lat + ',' + LOC.lon; if (SUNCACHE[key]) return SUNCACHE[key];
    const d0 = new Date(day); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime(); let rise = null, set = null, prev = sunPos(new Date(t0), LOC.lat, LOC.lon).el + .83;
    for (let m = 5; m <= 1440; m += 5) {
      const cur = sunPos(new Date(t0 + m * 6e4), LOC.lat, LOC.lon).el + .83;
      if (prev < 0 && cur >= 0 && rise === null) rise = t0 + (m - 5 + 5 * (-prev / (cur - prev))) * 6e4;
      if (prev >= 0 && cur < 0) set = t0 + (m - 5 + 5 * (prev / (prev - cur))) * 6e4;
      prev = cur;
    }
    if (rise === null || set === null || set <= rise) { rise = t0 + 7 * 36e5; set = t0 + 19 * 36e5; }
    return (SUNCACHE[key] = { rise, set });
  }
  function skyState(d) {
    d = d || date(); const t = d.getTime(), day = new Date(d), today = sunTimes(day);
    const DAY = 864e5, D = today.set - today.rise, pf = Math.min(.2, RISE_MIN * 6e4 / D), spf = Math.sin(Math.PI * pf);
    let p, hr, am, e;
    if (t >= today.rise && t <= today.set) {
      p = (t - today.rise) / D; am = p < .5; const sp = Math.sin(Math.PI * p); hr = sp / spf;
      e = hr <= 1 ? -2.5 + 7.5 * hr : 5 + 40 * (sp - spf) / (1 - spf);
    } else {
      const prevSet = t > today.set ? today.set : sunTimes(new Date(t - DAY)).set, nextRise = t < today.rise ? today.rise : sunTimes(new Date(t + DAY)).rise;
      const x = t - prevSet, y = nextRise - t; am = y < x; p = am ? -y / D : 1 + x / D;
      hr = -Math.sin(Math.PI * Math.min(.5, Math.min(x, y) / D)) / spf; e = Math.max(-40, -2.5 + 7.5 * hr);
    }
    const ph = hr <= 0 ? 'nuit' : hr >= 1 ? 'jour' : (am ? 'aube' : 'soir');
    return { p, hr, am, e, pf, phase: ph };
  }
  function phase() { return skyState().phase; }
  let curPhase = null;
  function applyPhase() {
    const p = phase(); document.documentElement.dataset.phase = p;
    if (p !== curPhase) { curPhase = p; emit('hm:phase', p); }
  }

  /* ---------- meteo reelle (Open-Meteo, gratuit, sans cle) ---------- */
  const PRESETS = {
    clear: { cond: 'clear', label: 'Grand beau', temp: 14, wind: 8, cover: .04, p: 0 },
    partly: { cond: 'partly', label: 'Éclaircies', temp: 11, wind: 14, cover: .45, p: 0 },
    cloudy: { cond: 'cloudy', label: 'Couvert', temp: 8, wind: 18, cover: .95, p: 0 },
    fog: { cond: 'fog', label: 'Brouillard', temp: 3, wind: 4, cover: .75, p: 0 },
    rain: { cond: 'rain', label: 'Pluie', temp: 7, wind: 24, cover: .97, p: .7 },
    snow: { cond: 'snow', label: 'Neige', temp: -4, wind: 18, cover: .97, p: .75 },
    storm: { cond: 'storm', label: 'Orage', temp: 19, wind: 42, cover: 1, p: 1 }
  };
  function mapCode(c) {
    if (c === 0) return { cond: 'clear', label: 'Grand beau', p: 0 };
    if (c <= 2) return { cond: 'partly', label: 'Éclaircies', p: 0 };
    if (c === 3) return { cond: 'cloudy', label: 'Couvert', p: 0 };
    if (c === 45 || c === 48) return { cond: 'fog', label: 'Brouillard', p: 0 };
    if (c >= 51 && c <= 57) return { cond: 'rain', label: 'Bruine', p: .3 };
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) { const h = c === 65 || c === 82; return { cond: 'rain', label: h ? 'Forte pluie' : 'Pluie', p: h ? 1 : .65 }; }
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) { const h = c === 75 || c === 86; return { cond: 'snow', label: h ? 'Forte neige' : 'Neige', p: h ? 1 : .6 }; }
    if (c >= 95) return { cond: 'storm', label: 'Orage', p: 1 };
    return { cond: 'partly', label: 'Variable', p: 0 };
  }
  const wxMode = PRESETS[Q.get('meteo')] ? Q.get('meteo') : 'live';
  let real = null;
  const weather = () => wxMode === 'live' ? real : PRESETS[wxMode];
  async function loadWeather() {
    if (wxMode !== 'live') { emit('hm:weather', weather()); return; }
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${LOC.lat}&longitude=${LOC.lon}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m&timezone=Europe%2FParis`;
      const r = await fetch(u); if (!r.ok) throw new Error(); const c = (await r.json()).current;
      const m = mapCode(c.weather_code), apiCover = (c.cloud_cover ?? 50) / 100;
      const cover = ['clear', 'partly', 'cloudy'].includes(m.cond) ? clamp(apiCover, .03, 1) : Math.max(apiCover, PRESETS[m.cond].cover);
      real = { ...m, temp: c.temperature_2m, wind: c.wind_speed_10m, cover };
    } catch (e) { /* pas de meteo : le ciel reste par defaut */ }
    emit('hm:weather', weather());
  }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail })); }

  /* ---------- registre des sections ---------- */
  const defs = {}, inst = new Map();
  function mount(node) {
    if (inst.has(node)) return; const fn = defs[node.dataset.hmSection]; if (!fn) return;
    try { const d = fn(node, HM); inst.set(node, typeof d === 'function' ? d : null); } catch (e) { console.error('[Helimea]', e); }
  }
  function scan(root) { (root || document).querySelectorAll('[data-hm-section]').forEach(mount); }
  function unmountIn(root) { inst.forEach((d, node) => { if (root.contains(node)) { if (d) d(); inst.delete(node); } }); }
  function define(name, fn) { defs[name] = fn; scan(); }

  /* ---------- apparition au defilement ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  function reveals(root) { (root || document).querySelectorAll('.hm-reveal:not(.is-in)').forEach(e => { if (RM || DESIGN) e.classList.add('is-in'); else io.observe(e); }); }

  /* ---------- altimetre (toute la page est une ascension) ---------- */
  const ZONES = [[800, 'Vallée'], [1500, 'Forêt'], [2200, 'Alpage'], [3000, 'Crête'], [4000, 'Glacier'], [4808, 'Sommet']];
  let alt = null;
  function setupAltimeter() {
    const want = document.querySelector('[data-hm-altimeter="true"]');
    if (!want) { if (alt) { alt.box.remove(); alt = null; } return; }
    if (alt) return;
    const box = document.createElement('div'); box.className = 'hm-altimeter'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="hm-alt-read"><b>800 m</b><span>Vallée</span></div><div class="hm-alt-track"><div class="hm-alt-fill"></div><div class="hm-alt-pin"></div></div>';
    const track = box.querySelector('.hm-alt-track');
    ZONES.forEach(([a]) => { const t = document.createElement('div'); t.className = 'hm-alt-tick'; t.style.bottom = ((a - 800) / (4808 - 800) * 100) + '%'; track.appendChild(t); });
    document.body.appendChild(box);
    alt = { box, v: box.querySelector('b'), n: box.querySelector('span'), fill: box.querySelector('.hm-alt-fill'), pin: box.querySelector('.hm-alt-pin') };
  }
  function onScrollAlt() {
    if (!alt) return;
    const secs = document.querySelectorAll('.hm'); if (!secs.length) return;
    const top = secs[0].getBoundingClientRect().top + scrollY, bot = secs[secs.length - 1].getBoundingClientRect().bottom + scrollY;
    const span = Math.max(1, bot - top - innerHeight), p = clamp((scrollY - top) / span, 0, 1);
    const a = Math.round((800 + p * (4808 - 800)) / 10) * 10;
    alt.v.textContent = fmt(a) + ' m';
    let name = ZONES[0][1]; for (const [z, n] of ZONES) if (a >= z) name = n; alt.n.textContent = name;
    alt.fill.style.height = (p * 100) + '%'; alt.pin.style.bottom = (p * 100) + '%';
    const hero = document.querySelector('.hm-ciel'), heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
    alt.box.classList.toggle('is-on', heroBottom < innerHeight * .4 && secs[secs.length - 1].getBoundingClientRect().bottom > innerHeight * .3);
  }

  /* ---------- pluie ou neige sur toute la page ---------- */
  let fx = null; const fcur = { precip: 0, wind: 10 }; let fxSnow = false, FXC = '200,215,230';
  function setupFx() {
    const want = document.querySelector('[data-hm-rain="true"]');
    if (!want || RM) { if (fx) { fx.cv.remove(); fx = null; } return; }
    if (fx) return;
    const cv = document.createElement('canvas'); cv.className = 'hm-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    fx = { cv, c: cv.getContext('2d'), drops: [], W: 0, H: 0, last: performance.now() };
    fxResize(); requestAnimationFrame(fxLoop);
  }
  function fxResize() { if (!fx) return; const dpr = Math.min(devicePixelRatio || 1, 2); fx.W = innerWidth; fx.H = innerHeight; fx.cv.width = fx.W * dpr; fx.cv.height = fx.H * dpr; fx.c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function nd(d, init) { d.x = Math.random() * (fx.W + 200) - 200; d.y = init ? Math.random() * fx.H : -20; d.z = Math.random(); d.ph = Math.random() * 6; return d; }
  function fxLoop(now) {
    if (!fx) return;
    const dt = Math.min(.05, (now - fx.last) / 1000); fx.last = now; const c = fx.c; c.clearRect(0, 0, fx.W, fx.H);
    const s = weather(), k = 1 - Math.pow(.3, dt);
    fcur.precip = lerp(fcur.precip, s ? s.p : 0, k); fcur.wind = lerp(fcur.wind, s ? s.wind : 10, k); fxSnow = !!(s && s.cond === 'snow');
    const hero = document.querySelector('.hm-ciel'), heroVisible = hero && hero.getBoundingClientRect().bottom > innerHeight * .3;
    const inside = [...document.querySelectorAll('.hm')].some(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    const want = !heroVisible && inside ? Math.round(fcur.precip * (fxSnow ? 90 : 110)) : 0;
    while (fx.drops.length < want) fx.drops.push(nd({}, true)); if (fx.drops.length > want) fx.drops.length = want;
    c.lineCap = 'round';
    fx.drops.forEach(d => {
      if (fxSnow) { d.y += (30 + d.z * 50) * dt; d.x += (fcur.wind * 1.4 + Math.sin(now / 800 + d.ph) * 14) * dt; c.fillStyle = `rgba(${FXC},${.25 + .35 * d.z})`; c.beginPath(); c.arc(d.x, d.y, 1 + d.z * 1.8, 0, 7); c.fill(); }
      else { const v = 600 + d.z * 400; d.y += v * dt; d.x += fcur.wind * 6 * dt; c.strokeStyle = `rgba(${FXC},${.1 + .18 * d.z})`; c.lineWidth = .6 + d.z; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - fcur.wind * .18, d.y - v * .025); c.stroke(); }
      if (d.y > fx.H + 20 || d.x > fx.W + 40) nd(d);
    });
    requestAnimationFrame(fxLoop);
  }

  /* ---------- Firebase (lecture publique via l'API REST Firestore) ---------- */
  function fsVal(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return +v.integerValue; if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue; if ('timestampValue' in v) return v.timestampValue; if ('nullValue' in v) return null;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal);
    if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; for (const k in f) o[k] = fsVal(f[k]); return o; }
    return null;
  }
  const fsCache = {};
  function fsQuery(key, pid, coll, field, value, fields) {
    const id = [pid, coll, field, value].join('|'); if (fsCache[id]) return fsCache[id];
    const q = { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: typeof value === 'boolean' ? { booleanValue: value } : { stringValue: value } } }, limit: 300 };
    if (fields) q.select = { fields: fields.map(f => ({ fieldPath: f })) };
    fsCache[id] = fetch(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(pid)}/databases/(default)/documents:runQuery?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: q }) })
      .then(r => { if (!r.ok) throw new Error('Firestore ' + r.status + ' (regles de lecture ?)'); return r.json(); })
      .then(j => j.filter(x => x.document).map(x => { const o = { id: x.document.name.split('/').pop() }, f = x.document.fields || {}; for (const k in f) o[k] = fsVal(f[k]); return o; }));
    fsCache[id].catch(() => { delete fsCache[id]; });
    return fsCache[id];
  }
  const fbOf = el => [el.dataset.hmFbKey, el.dataset.hmFbPid];
  /* vitrine publique des ascensions partagees : nom, altitude, date (jamais l'auteur, le GPS ni les photos) */
  const reperes = el => {
    const [k, p] = fbOf(el); if (!(k && p)) return Promise.reject(new Error('Firebase non configure'));
    const id = p + '|vitrine'; if (fsCache[id]) return fsCache[id];
    const q = { from: [{ collectionId: 'ascensions_publiques' }], orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }], limit: 12 };
    return (fsCache[id] = fetch(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(p)}/databases/(default)/documents:runQuery?key=${encodeURIComponent(k)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: q }) })
      .then(r => { if (!r.ok) throw new Error('Firestore ' + r.status); return r.json(); })
      .then(j => j.filter(x => x.document).map(x => { const o = { id: x.document.name.split('/').pop(), shared: true }, f = x.document.fields || {}; for (const key in f) o[key] = fsVal(f[key]); return o; })));
  };
  const sorties = el => { const [k, p] = fbOf(el); return (k && p) ? fsQuery(k, p, 'sorties', 'statut', 'approved', ['titre', 'massif', 'date', 'places', 'participants', 'diff', 'statut']) : Promise.reject(new Error('Firebase non configure')); };
  const byRecent = (a, b) => ((b.date || b.createdAt || '') > (a.date || a.createdAt || '') ? 1 : -1);
  const frDate = d => { const p = String(d).slice(0, 10).split('-'); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d; };

  /* ---------- API ---------- */
  const HM = window.HM = {
    ready: true, u: { hex, mix, rgb, clamp, lerp, rng, ridge, el, fmt }, RM, DESIGN, RIDGE, DENSE, PRESETS,
    date, sunPos, sky: skyState, phase: () => curPhase || phase(), loc: () => LOC, weather, live: () => wxMode === 'live' && !!real, reperes, sorties,
    on: (n, f) => { document.addEventListener(n, f); return () => document.removeEventListener(n, f); }
  };

  function refresh() {
    readConfig(); setupAltimeter(); setupFx(); reveals(); onScrollAlt();
    FXC = getComputedStyle(document.documentElement).getPropertyValue('--fx').trim() || FXC;
  }
  document.addEventListener('hm:phase', () => { FXC = getComputedStyle(document.documentElement).getPropertyValue('--fx').trim() || FXC; });
  document.addEventListener('shopify:section:load', e => { scan(e.target); reveals(e.target); refresh(); applyPhase(); emit('hm:weather', weather()); });
  document.addEventListener('shopify:section:unload', e => { unmountIn(e.target); setTimeout(refresh, 0); });
  document.addEventListener('scroll', onScrollAlt, { passive: true, capture: true });
  addEventListener('resize', () => { fxResize(); onScrollAlt(); });

  function boot() {
    readConfig(); applyPhase(); setInterval(applyPhase, 60000);
    /* pas de fondu au chargement : les transitions jour/nuit ne s'activent qu'apres la premiere mise en couleur */
    setTimeout(() => { document.documentElement.dataset.hmAnim = '1'; }, 400);
    const q = window.HMQ || []; window.HMQ = { push: ([n, f]) => define(n, f) }; q.forEach(([n, f]) => { defs[n] = f; });
    scan(); refresh(); loadWeather(); setInterval(loadWeather, 600000);
  }

  /* ======================================================================
     SECTIONS
     ====================================================================== */

  /* ---------- Ciel des Alpes ---------- */
  defs.ciel = function (root) {
    const cv = root.querySelector('.hm-sky'); if (!cv) return;
    const ctx = cv.getContext('2d'), $ = s => root.querySelector(s);
    const SKY = [[-30,'#03060d','#070d19'],[-18,'#050a16','#0c1426'],[-12,'#0a1430','#1d2546'],[-8,'#15204a','#3a3462'],[-5,'#22305f','#7a4f74'],[-2.5,'#2e4176','#c66a6a'],[0,'#3a5389','#ee8a5a'],[2.5,'#4767a0','#f5a46a'],[5,'#5079b4','#f6c08e'],[9,'#4c80c2','#e6d8c0'],[15,'#427ec6','#c4dcef'],[45,'#2b6bb6','#a8d0ef']].map(k => [k[0], hex(k[1]), hex(k[2])]);
    const sstep = x => x * x * (3 - 2 * x);
    const skyAt = e => { if (e <= SKY[0][0]) return [SKY[0][1], SKY[0][2]]; for (let i = 1; i < SKY.length; i++) { if (e <= SKY[i][0]) { const a = SKY[i - 1], b = SKY[i], t = sstep((e - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; } } const l = SKY[SKY.length - 1]; return [l[1], l[2]]; };
    /* neige : au-dessus de cette hauteur (repere du dessin) sur les deux plans du fond */
    const LAYERS = SCENE.map((pts, i) => ({ pts, snow: 0 }));
    function cloudSprite(seed, color) {
      const c = document.createElement('canvas'); c.width = 520; c.height = 240; const g = c.getContext('2d'), r = rng(seed);
      for (let i = 0; i < 17; i++) { const x = 90 + r() * 340, y = 125 + (r() - .5) * 50 - Math.sin((x - 90) / 340 * Math.PI) * 42, rad = 38 + r() * 62; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, rgb(color, .5)); gr.addColorStop(1, rgb(color, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
      return c;
    }
    const SEEDS = [5, 9, 14], SPR = { white: SEEDS.map(s => cloudSprite(s, [255, 255, 255])), dark: SEEDS.map(s => cloudSprite(s, [66, 74, 88])), warm: SEEDS.map(s => cloudSprite(s, [255, 148, 92])) };
    let W = 0, H = 0, stars = [], flash = 0, raf = 0, visible = true, last = performance.now(), lastClock = '';
    const R0 = rng(77);
    const clouds = Array.from({ length: 18 }, (_, i) => ({ x: 0, xf: R0(), yf: .06 + R0() * .42, sc: .55 + R0() * 1.05, v: i % 3, d: .4 + R0() * .8, a: 0 }));
    const fogs = Array.from({ length: 7 }, () => ({ xf: R0(), yf: .58 + R0() * .34, w: .5 + R0() * .6, sp: 4 + R0() * 10 }));
    const PMAX = RM ? 150 : 650, P = [];
    const tgt = { cover: .4, precip: 0, ptype: 'rain', fog: 0, storm: 0, wind: 10 }, cur = { cover: .4, precip: 0, fog: 0, storm: 0, wind: 10, el: 20, ha: 0, L: 1 };
    const showBadge = root.dataset.hmBadge === 'true';
    /* vie du paysage : rayons de soleil, brume de vallee, oiseaux, etoiles filantes */
    const R1 = rng(41);
    const RAYS = Array.from({ length: 13 }, (_, i) => ({ a: i / 13 * Math.PI * 2 + R1() * .3, w: .018 + R1() * .045, sp: .15 + R1() * .35, ph: R1() * 6, l: .65 + R1() * .5 }));
    const MIST = [1, 2, 3].map(li => ({ li, b: Array.from({ length: 4 }, () => ({ xf: R1(), w: .45 + R1() * .5, h: .05 + R1() * .05, dy: .25 + R1() * .35, sp: 3 + R1() * 7 })) }));
    let flocks = [], nextFlock = 2 + Math.random() * 4, meteors = [], nextMeteor = 8 + Math.random() * 20;
    /* ovni : une fois par heure de nuit, a une seconde tiree au hasard (la meme pour tous les visiteurs) ; ?ovni=1 pour le voir tout de suite */
    let ufo = null, ufoDone = '', ufoForce = Q.get('ovni') === '1';
    /* fusee : une fois toutes les 2 heures, de jour seulement, elle decolle de derriere la colline de la basilique, a une seconde tiree au hasard ; ?fusee=1 pour la voir tout de suite */
    let rocket = null, rocketDone = '', rocketForce = Q.get('fusee') === '1';
    let geo = null, ridgeTop = null;
    const ridgeAt = x => { if (!ridgeTop) return H * .55; const N = ridgeTop.length - 1, w = Math.max(2, Math.round(N * .05)), c = Math.round(clamp(x / W, 0, 1) * N); let sum = 0, n = 0; for (let j = c - w; j <= c + w; j++) { if (j >= 0 && j <= N) { sum += ridgeTop[j]; n++; } } return sum / n; }; const ROCKET = new Image(); ROCKET.decoding = 'async'; ROCKET.src = 'data:image/svg+xml;base64,PHN2ZyBpZD0iRlVTRUUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgdmlld0JveD0iMCAwIDI0LjUxIDMwLjI4Ij4gPGRlZnM+IDxzdHlsZT4gLmNscy0xIHsgZmlsbDogI2ZmZjsgfSAuY2xzLTIgeyBmaWxsOiAjZjhiNTA2OyB9IC5jbHMtMyB7IGZpbGw6ICNiMmIyYjI7IH0gLmNscy00IHsgZmlsbDogIzNkMTEzMzsgfSAuY2xzLTUgeyBmaWxsOiAjMDAwZDU5OyB9IC5jbHMtNiB7IGZpbGw6ICNkNjAwMDA7IH0gLmNscy03IHsgZmlsbDogIzFkMWYxYzsgfSA8L3N0eWxlPiA8L2RlZnM+IDxnPiA8cGF0aCBjbGFzcz0iY2xzLTMiIGQ9Ik0xMC41Nyw3LjQ0Yy4wNC0uMzYuMTQtLjg1LjM4LTEuMzcuMzktLjg4Ljk1LTEuNDQsMS4zMS0xLjczLjM4LjMzLjk5Ljk1LDEuMzgsMS45MS4xOC40NS4yNy44Ni4zMSwxLjIiLz4gPHBhdGggY2xhc3M9ImNscy03IiBkPSJNMTMuOSw3LjQ1Yy0uMDUtLjQxLS4xNi0uODEtLjMxLTEuMTktLjI4LS43LS43NS0xLjM1LTEuMzQtMS44Ni0uNTQuNDYtLjk4LDEuMDUtMS4yNiwxLjY5LS4xOS40My0uMzIuODktLjM3LDEuMzZoLS4xYy4wNi0uNDkuMTgtLjk2LjM4LTEuNC4zLS42Ny43NS0xLjI3LDEuMzItMS43NWwuMDMtLjAzLjAzLjAzYy42Mi41MywxLjEsMS4yLDEuNCwxLjkzLjE2LjM4LjI2Ljc5LjMyLDEuMjFoLS4xWiIvPiA8L2c+IDxnPiA8cGF0aCBjbGFzcz0iY2xzLTUiIGQ9Ik0xMC41NiwxNXY5LjM3aC0zLjFjLjA2LS4zLjE1LS43Ny4zMS0xLjM0LjYxLTIuMDksMS4zOC0yLjk5LDIuMDEtNC41NS4zMS0uNzcuNjYtMS45My43OC0zLjQ4WiIvPiA8cGF0aCBjbGFzcz0iY2xzLTciIGQ9Ik0xMC42MSwyNC40MmgtMy4yMWwuMDItLjExYy4wNi0uMy4xNS0uNzUuMy0xLjMuMzgtMS4yOS44Mi0yLjE0LDEuMjUtMi45NS4yNy0uNTIuNTMtMS4wMS43Ny0xLjYuNDItMS4wNC42OC0yLjIxLjc4LTMuNDZoLjF2OS40MlpNNy41MiwyNC4zMmgyLjk5di04LjQxYy0uMTMuOTMtLjM2LDEuNzktLjY4LDIuNTktLjI0LjYtLjUsMS4wOS0uNzcsMS42MS0uNDIuODEtLjg2LDEuNjUtMS4yNCwyLjkzLS4xNS41My0uMjQuOTgtLjMsMS4yOFoiLz4gPC9nPiA8Zz4gPHBhdGggY2xhc3M9ImNscy02IiBkPSJNMTcuMDUsMjQuMzdoLTMuMDl2LTkuMjFjLjEyLDEuNDcuNDcsMi41OC43NiwzLjMyLjYzLDEuNTYsMS40MSwyLjQ2LDIuMDEsNC41NS4xNy41Ny4yNywxLjA0LjMyLDEuMzRaIi8+IDxwYXRoIGNsYXNzPSJjbHMtNyIgZD0iTTE3LjExLDI0LjQyaC0zLjJ2LTkuMjZoLjFjLjEsMS4xNy4zNCwyLjI1Ljc2LDMuMy4yNC41OS41LDEuMDguNzcsMS42LjQzLjgyLjg3LDEuNjYsMS4yNSwyLjk2LjE5LjY0LjI4LDEuMTIuMzIsMS4zNXYuMDZaTTE0LjAxLDI0LjMyaDIuOThjLS4wNC0uMjUtLjEzLS42OS0uMzEtMS4yOC0uMzctMS4yOS0uODEtMi4xMy0xLjI0LTIuOTQtLjI2LS41LS41My0xLjAxLS43Ny0xLjYxLS4zMS0uOC0uNTMtMS42Mi0uNjYtMi40N3Y4LjNaIi8+IDwvZz4gPGc+IDxwYXRoIGNsYXNzPSJjbHMtMSIgZD0iTTEzLjk2LDcuNzZ2MTYuNjFoLTMuNFY3Ljc2YzAtLjEuMDEtLjIyLjAxLS4zMmgzLjM4Yy4wMS4xLjAxLjIyLjAxLjMyWiIvPiA8cGF0aCBjbGFzcz0iY2xzLTciIGQ9Ik0xNC4wMSwyNC40MmgtMy41VjcuNzZjMC0uMDUsMC0uMTEsMC0uMTYsMC0uMDUsMC0uMTEsMC0uMTZ2LS4wNWgzLjQ3di4wNGMuMDEuMS4wMS4yMy4wMS4zMnYxNi42NlpNMTAuNjEsMjQuMzJoMy4zVjcuNzZjMC0uMDgsMC0uMTgsMC0uMjdoLTMuMjlzMCwuMDcsMCwuMTFjMCwuMDUsMCwuMTEsMCwuMTZ2MTYuNTZaIi8+IDwvZz4gPGc+IDxjaXJjbGUgY2xhc3M9ImNscy0xIiBjeD0iMTIuMjYiIGN5PSIxMC43MiIgcj0iLjQzIi8+IDxwYXRoIGNsYXNzPSJjbHMtNyIgZD0iTTEyLjI2LDExLjJjLS4yNiwwLS40OC0uMjEtLjQ4LS40OHMuMjEtLjQ4LjQ4LS40OC40OC4yMS40OC40OC0uMjEuNDgtLjQ4LjQ4Wk0xMi4yNiwxMC4zNGMtLjIxLDAtLjM4LjE3LS4zOC4zOHMuMTcuMzguMzguMzguMzgtLjE3LjM4LS4zOC0uMTctLjM4LS4zOC0uMzhaIi8+IDwvZz4gPGc+IDxwYXRoIGQ9Ik0xMS43OSwyMi43NXYtLjIxaC4wNHYuMTlsLS4wNC4wMlpNMTEuNzksMjIuN2guOTF2LjA0aC0uOTF2LS4wNFpNMTEuNzksMjIuOTF2LS4yMWguMDR2LjIxaC0uMDRaTTExLjc5LDIzLjN2LS4yMWguMDR2LjE5aC0uMDRaTTEyLjY5LDIzLjNoLS45MXYtLjA0aC45MXYuMDRaTTExLjc5LDIzLjQ3di0uMjFsLjA0LjAydi4xOWgtLjA0Wk0xMi4yNiwyMi43M3YuNTZoLS4wNHYtLjU2aC4wNFpNMTIuNjUsMjIuNzN2LS4xOWguMDR2LjIxbC0uMDQtLjAyWk0xMi42NSwyMi45MXYtLjE5aC4wNHMwLC4xOSwwLC4xOWgtLjA0Wk0xMi42NSwyMy4yOXYtLjE5aC4wNHYuMjFoLS4wNFpNMTIuNjUsMjMuNDd2LS4xOWwuMDQtLjAydi4yMWgtLjA0WiIvPiA8cGF0aCBkPSJNMTEuNzksMjIuMjd2LS42aC4wNHYuNTVoLjM5di0uMjloLjA0di4yOWguMzl2LS41NWguMDR2LjZoLS45MVpNMTIuMDcsMjEuNjh2LjA0aC0uMjdsLS4wMi0uMDRoLjI5Wk0xMS43OSwyMi40M3YtLjJoLjA0di4yaC0uMDRaTTEyLjY3LDIxLjcyaC0uMjd2LS4wNGguMjlsLS4wMi4wNFpNMTIuNjUsMjIuNDN2LS4xOGguMDRzMCwuMTgsMCwuMThoLS4wNFoiLz4gPHBhdGggZD0iTTExLjc5LDIxLjIzdi0uMDRoLjg5bC0uMDIuMDJ2LS41NWwuMDIuMDJoLS4zNHYtLjA0aC4zNnYuNTloLS45MVpNMTEuNzksMjEuMjN2LS4xOWguMDR2LjE4aC0uMDRaTTExLjc5LDIxLjM5di0uMTloLjA0di4xOWgtLjA0Wk0xMi42NSwyMS4zOXYtLjE4aC4wNHMwLC4xOCwwLC4xOGgtLjA0WiIvPiA8cGF0aCBkPSJNMTEuNzksMjAuMDJ2LS4zMmguMDR2LjNsLS4wNC4wMlpNMTEuNzksMjAuMDJ2LS4wNGguOTF2LjA0aC0uOTFaTTExLjc5LDIwLjI5di0uMzJsLjA0LjAydi4zaC0uMDRaTTEyLjY1LDIwdi0uM2guMDR2LjMybC0uMDQtLjAyWk0xMi42NSwyMC4yOXYtLjNsLjA0LS4wMnYuMzJoLS4wNFoiLz4gPHBhdGggZD0iTTExLjc5LDE4Ljc1di0uMmguMDR2LjE5aC0uMDRaTTExLjc5LDE5LjI5di0uMDZsLjU0LS4yNXYuMDJsLS41NC0uMjV2LS4wNmguOTF2LjA0aC0uODZzLjUxLjIzLjUxLjIzdi4wNWwtLjUxLjI0aDBzLjg2LDAsLjg2LDB2LjA0aC0uOTFaTTExLjc5LDE5LjQ0di0uMmguMDR2LjJoLS4wNFpNMTIuNjUsMTguNzJ2LS4xN2guMDR2LjE5aC0uMDRaTTEyLjY1LDE4Ljg4di0uMThoLjA0czAsLjE4LDAsLjE4aC0uMDRaTTEyLjY1LDE5LjI4di0uMThoLjA0di4xOWgtLjA0Wk0xMi42NSwxOS40NHYtLjE3aC4wNHMwLC4xNywwLC4xN2gtLjA0WiIvPiA8cGF0aCBkPSJNMTEuNzksMTguMjZ2LS42aC4wNHYuNTVoLjM5di0uMjloLjA0di4yOWguMzl2LS41NWguMDR2LjZoLS45MVpNMTIuMDcsMTcuNjd2LjA0aC0uMjdsLS4wMi0uMDRoLjI5Wk0xMS43OSwxOC40MXYtLjJoLjA0di4yaC0uMDRaTTEyLjY3LDE3LjcxaC0uMjd2LS4wNGguMjlsLS4wMi4wNFpNMTIuNjUsMTguNDF2LS4xOGguMDRzMCwuMTgsMCwuMThoLS4wNFoiLz4gPHBhdGggZD0iTTExLjc5LDE3LjAydi0uMDZsLjkxLS4zNXYuMDVsLS45LjM1di0uMDJsLjkuMzV2LjA1bC0uOTEtLjM1Wk0xMi4zNCwxNy4yMnYtLjQ2aC4wNHYuNDZoLS4wNFpNMTIuNjUsMTYuNjR2LS4xNGguMDR2LjE1aC0uMDRaTTEyLjY1LDE2Ljg2di0uMjRsLjA0LS4wMnYuMjZoLS4wNFpNMTIuNjUsMTcuMzV2LS4yNGguMDR2LjI2bC0uMDQtLjAyWk0xMi42NSwxNy40OHYtLjE0aC4wNHMwLC4xNCwwLC4xNGgtLjA0WiIvPiA8cGF0aCBkPSJNMTEuNzksMTQuODd2LS4wNGguOTF2LjA0aC0uOTFaTTEyLjQ1LDE1LjMybC0uNjctLjQ1di0uMDJsLjAzLS4wMi42OC40NnYuMDJoLS4wNFpNMTIuNDQsMTUuMjh2LS42M2guMDR2LjY4bC0uMDQtLjA1WiIvPiA8cGF0aCBkPSJNMTEuNzksMTMuOTV2LS4wNGguOTF2LjA0aC0uOTFaTTEyLjAyLDE0LjI0di0uMDJjMC0uMTUtLjEtLjI3LS4yNC0uMjd2LS4wNGMuMTcsMCwuMjguMTQuMjguMzF2LjAyaC0uMDRaTTEyLjY1LDEzLjkzdi0uMjloLjA0di4zMWwtLjA0LS4wMlpNMTIuNjUsMTQuMjF2LS4yOGwuMDQtLjAydi4zMWgtLjA0WiIvPiA8cGF0aCBkPSJNMTEuNzksMTIuOTR2LS4wNGguOTF2LjA0aC0uOTFaTTEyLjAyLDEzLjIzdi0uMDJjMC0uMTUtLjEtLjI3LS4yNC0uMjd2LS4wNGMuMTcsMCwuMjguMTQuMjguMzF2LjAyaC0uMDRaTTEyLjY1LDEyLjkydi0uMjloLjA0di4zMWwtLjA0LS4wMlpNMTIuNjUsMTMuMjF2LS4yOGwuMDQtLjAydi4zMWgtLjA0WiIvPiA8L2c+IDxyZWN0IGNsYXNzPSJjbHMtNyIgeD0iMTAuNTYiIHk9IjcuMzkiIHdpZHRoPSIuMDIiIGhlaWdodD0iLjEiLz4gPGc+IDxwb2x5bGluZSBjbGFzcz0iY2xzLTEiIHBvaW50cz0iMTAuNTkgMjQuMzcgOS4zMyAyNi42NyAxMi4yNiAyNi42NyIvPiA8cG9seWdvbiBjbGFzcz0iY2xzLTciIHBvaW50cz0iMTIuMjYgMjYuNzIgOS4yNCAyNi43MiA5LjI5IDI2LjY0IDEwLjU0IDI0LjM1IDEwLjYzIDI0LjQgOS40MSAyNi42MiAxMi4yNiAyNi42MiAxMi4yNiAyNi43MiIvPiA8L2c+IDxnPiA8cG9seWxpbmUgY2xhc3M9ImNscy0xIiBwb2ludHM9IjEzLjkyIDI0LjM3IDE1LjE4IDI2LjY3IDEyLjI2IDI2LjY3Ii8+IDxwb2x5Z29uIGNsYXNzPSJjbHMtNyIgcG9pbnRzPSIxNS4yNyAyNi43MiAxMi4yNiAyNi43MiAxMi4yNiAyNi42MiAxNS4xIDI2LjYyIDEzLjg4IDI0LjQgMTMuOTcgMjQuMzUgMTUuMjcgMjYuNzIiLz4gPC9nPiA8Zz4gPHBhdGggY2xhc3M9ImNscy00IiBkPSJNMTIuMjYsNi43NXMtLjE2LS42LS4zMy0uNTdjLS4xMi4wMi0uMi4xLS4yNC4xMy0uMDMuMDMtLjA5LjA5LS4xNC4yMy0uMDguMi0uMDkuMzctLjA5LjQ2LDAsLjIzLjA4LjQ2LjE1LjY4LjAzLjA5LjA2LjE3LjEuMjUuMDcuMTQuMTYuMjcuMjQuNC4wOC4xMy4xNS4yOC4xNi40My4wMS4xNS0uMTMuMzMtLjI2LjQzLjA0LS4xOS4wMy0uMjQsMC0uMzYtLjIzLS43Ny0uNjQtLjg5LS44Ny0xLjM5LS4xMy0uMjgtLjE2LS42LS4xLS45LjA1LS4yMi4xNS0uNDMuMzMtLjU4LjAxLS4wMS4wMy0uMDIuMDQtLjAzLjAyLS4wMS4wNC0uMDMuMDYtLjA0LjAyLS4wMS4wNC0uMDIuMDYtLjAzLjA3LS4wMy4xNC0uMDUuMjEtLjA2LjA5LS4wMS4xOCwwLC4yNi4wMi4wMiwwLC4wNC4wMS4wNi4wMS4wMywwLC4wNSwwLC4wNywwLC4wMSwwLC4wNiwwLC4xLS4wMiwwLDAsLjAyLS4wMS4wMi0uMDIuMDUtLjA1LjEzLS43MS4xNS0uNzIuMDEuMDEuMDkuNjcuMTUuNzIsMCwwLC4wMS4wMS4wMi4wMi4wNC4wMi4wOC4wMi4xLjAyLjAyLDAsLjA0LDAsLjA3LDAsLjAyLDAsLjA0LDAsLjA2LS4wMS4wOS0uMDIuMTgtLjAzLjI2LS4wMi4wNy4wMS4xNS4wMy4yMS4wNi4wMiwwLC4wNC4wMi4wNi4wMy4wMi4wMS4wNS4wMy4wNi4wNC4wMS4wMS4wMy4wMi4wNC4wMy4xNy4xNS4yOC4zNi4zMy41OC4wNi4zLjAzLjYyLS4xLjktLjIzLjUtLjY0LjYyLS44NywxLjM5LS4wMy4xMS0uMDUuMTYsMCwuMzYtLjEzLS4wOS0uMjctLjI3LS4yNi0uNDMuMDEtLjE1LjA4LS4zLjE2LS40My4wOC0uMTMuMTgtLjI2LjI0LS40LjA0LS4wOC4wNy0uMTcuMS0uMjUuMDgtLjIyLjE1LS40NS4xNS0uNjgsMC0uMjMtLjA2LS4zOS0uMDktLjQ2LS4wNS0uMTMtLjExLS4xOS0uMTQtLjIxLS4wNC0uMDQtLjEyLS4xMi0uMjUtLjE1LS4xNi0uMDMtLjMuNTUtLjMzLjU3WiIvPiA8cG9seWdvbiBjbGFzcz0iY2xzLTIiIHBvaW50cz0iMTIuMjYgNS40MiAxMi4zNyA2Ljc0IDEzLjY4IDYuODUgMTIuMzcgNi45NyAxMi4yNiA4LjI4IDEyLjE0IDYuOTcgMTAuODMgNi44NSAxMi4xNCA2Ljc0IDEyLjI2IDUuNDIiLz4gPC9nPiA8L3N2Zz4=';
    const hourSlot = key => { let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 3540; };

    function respawn(p) { p.type = tgt.ptype; p.z = Math.random(); p.y = -20 - Math.random() * H * .3; p.x = Math.random() * (W + 300) - 300; p.v = p.type === 'snow' ? 30 + p.z * 70 : 650 + p.z * 450; p.r = .8 + p.z * 2.4; p.ph = Math.random() * 6; }
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pxd = Math.max(W / 145, W < 700 ? 9 : 6.5), span = W / pxd, c = clamp(158, 63 + span / 2, 208 - span / 2), kV = H * .30 / 11.2;
      /* le dessin couvre le bas du ciel (Mont-Blanc a ~44 % de la hauteur), recadre au centre comme une image "cover" */
      const k = Math.max(W / 1290, H * .56 / (400 - SCENE_TOP)), ox = (W - 1290 * k) / 2, oy = H - 400 * k, X = x => ox + x * k, Y = y => oy + y * k; geo = { X, Y, k };
      /* crete la plus haute en chaque point (pour faire sortir le soleil de derriere les montagnes) */
      const N = 96; ridgeTop = new Float32Array(N + 1);
      for (let j = 0; j <= N; j++) { const dx = (j / N * W - ox) / k; let best = Infinity; LAYERS.forEach(l => { const pts = l.pts; for (let q = 1; q < pts.length; q++) { if (pts[q][0] >= dx) { const a = pts[q - 1], b = pts[q], u = (dx - a[0]) / ((b[0] - a[0]) || 1); best = Math.min(best, Y(a[1] + (b[1] - a[1]) * clamp(u, 0, 1))); break; } } }); ridgeTop[j] = best === Infinity ? H * .6 : best; }
      LAYERS.forEach(l => {
        const p = new Path2D(); let top = H; p.moveTo(X(l.pts[0][0]) - 2, H);
        l.pts.forEach(([x, y]) => { const py = Y(y); if (py < top) top = py; p.lineTo(X(x), py); });
        p.lineTo(X(l.pts[l.pts.length - 1][0]) + 2, H); p.lineTo(W + 2, H); p.lineTo(-2, H); p.closePath(); l.path = p; l.top = top;
        if (l.snow) {
          const sp = new Path2D(); l.pts.forEach(([x, y], j) => j ? sp.lineTo(X(x), Y(y)) : sp.moveTo(X(x), Y(y)));
          for (let j = l.pts.length - 1; j >= 0; j--) { const [x, y] = l.pts[j], n = .55 + .25 * Math.sin(j * .7) + .15 * Math.sin(j * 1.9 + 1); sp.lineTo(X(x), Y(y + Math.max(0, l.snow - y) * n)); }
          sp.closePath(); l.snowPath = sp; l.snowline = Y(l.snow);
        }
      });
      const r = rng(3); stars = Array.from({ length: Math.round(W * H / 5000) }, () => ({ x: r() * W, y: r() * H * .62, r: r() < .92 ? 1 : 1.8, b: .4 + r() * .6, f: .5 + r() * 2, ph: r() * 6 }));
      clouds.forEach(c => { if (!c.x) c.x = c.xf * W; });
      if (!P.length) for (let i = 0; i < PMAX; i++) { const p = {}; respawn(p); p.y = Math.random() * H; P.push(p); }
    }
    function applyState(s) {
      s = s || { ...PRESETS.partly, temp: 9, wind: 12 };
      tgt.cover = s.cover; tgt.precip = s.p; tgt.ptype = s.cond === 'snow' ? 'snow' : 'rain';
      tgt.fog = s.cond === 'fog' ? 1 : s.cond === 'snow' ? .35 : s.cond === 'cloudy' ? .2 : 0;
      tgt.storm = s.cond === 'storm' ? 1 : 0; tgt.wind = s.wind;
      const b = $('.hm-badge'); if (!b) return;
      const w = weather();
      if (!w || !showBadge) { b.classList.add('is-hidden'); return; }
      $('.hm-bt').textContent = Math.round(w.temp) + '°';
      $('.hm-bl').textContent = w.label + ' · vent ' + Math.round(w.wind) + ' km/h';
      b.classList.remove('is-hidden'); lastClock = '';
    }
    /* soleil et lune Helimea (images du theme) ; l'etoile centrale est posee sur la vraie position de l'astre */
    const img = u => { if (!u) return null; const i = new Image(); i.decoding = 'async'; i.src = u; return i; };
    const SUN = img(root.dataset.hmSun), MOON = img(root.dataset.hmMoon), SUNK = (parseFloat(root.dataset.hmSunSize) || 100) / 100, MOONK = (parseFloat(root.dataset.hmMoonSize) || 100) / 100;
    function sprite(im, x, y, a, k) {
      if (!im || !im.complete || !im.naturalWidth) return false;
      const h = Math.min(W, H) * (W < 700 ? .19 : .16) * k, w = h * im.naturalWidth / im.naturalHeight;
      ctx.globalAlpha = clamp(a * 1.8, 0, 1); ctx.drawImage(im, x - w / 2, y - h * .43, w, h); ctx.globalAlpha = 1; return true;
    }
    function drawFog(mult) {
      const a = (cur.fog * .6 + cur.precip * (tgt.ptype === 'snow' ? .22 : .1)) * mult; if (a < .01) return;
      const fc = mix(hex('#1a212b'), hex('#e2e6ea'), cur.L);
      fogs.forEach(f => { const x = ((f.xf * W + performance.now() / 1000 * f.sp * (1 + cur.wind / 20)) % (W * 1.6)) - W * .3, y = f.yf * H, w = W * f.w; ctx.save(); ctx.translate(x, y); ctx.scale(w / 120, 1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120); g.addColorStop(0, rgb(fc, a * .7)); g.addColorStop(1, rgb(fc, 0)); ctx.fillStyle = g; ctx.fillRect(-120, -120, 240, 240); ctx.restore(); });
    }
    function drawRays(sx, sy, sv, sc, e, t) {
      const ra = sv * (.35 + .65 * (1 - clamp(e / 35, 0, 1))) * (1 - cur.fog * .7) * clamp(1.15 - cur.cover, 0, 1) * (1 - cur.precip * .8);
      if (ra < .02) return;
      const len = Math.hypot(W, H) * 1.1, rot = t * .006;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(sx, sy);
      RAYS.forEach(r => {
        const a = r.a + rot + Math.sin(t * .05 + r.ph) * .04, fl = .55 + .45 * Math.sin(t * r.sp + r.ph), L2 = len * r.l;
        const ca = Math.cos(a), sa2 = Math.sin(a), g = ctx.createLinearGradient(0, 0, ca * L2, sa2 * L2);
        g.addColorStop(0, rgb(sc, .16 * ra * fl)); g.addColorStop(.45, rgb(sc, .06 * ra * fl)); g.addColorStop(1, rgb(sc, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - r.w) * L2, Math.sin(a - r.w) * L2); ctx.lineTo(Math.cos(a + r.w) * L2, Math.sin(a + r.w) * L2); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
    }
    function drawMist(li, e, hz, t) {
      const m = MIST.find(x => x.li === li); if (!m) return;
      const l = LAYERS[li]; if (!l || !l.top) return;
      const low = clamp(1 - Math.abs(e - 2) / 14, 0, 1), ma = (.10 + .17 * low) * (1 - cur.fog * .4) * (li === 3 ? .6 : 1);
      const fc = mix(mix(hex('#1c2533'), hex('#f1f4f7'), cur.L), hz, .35), base = l.top + (H - l.top) * .22;
      m.b.forEach(b => {
        const w = W * b.w, x = ((b.xf * W + t * b.sp * (1 + cur.wind / 25)) % (W + w * 2)) - w, y = base + (H - base) * b.dy * .5, h = H * b.h;
        ctx.save(); ctx.translate(x, y); ctx.scale(w / 100, h / 100);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, rgb(fc, ma)); g.addColorStop(.6, rgb(fc, ma * .45)); g.addColorStop(1, rgb(fc, 0));
        ctx.fillStyle = g; ctx.fillRect(-100, -100, 200, 200); ctx.restore();
      });
    }
    function drawBirds(t, dt, near, hz) {
      if (RM) return;
      if (t > nextFlock) {
        nextFlock = t + 9 + Math.random() * 16;
        if (cur.L > .25 && cur.precip < .4 && cur.storm < .5 && flocks.length < 2) {
          const dir = Math.random() < .5 ? 1 : -1, sc = clamp(W / 1400, .6, 1.3), n = 3 + Math.floor(Math.random() * 6), sp = (28 + Math.random() * 26) * sc, y0 = H * (.16 + Math.random() * .26);
          const birds = Array.from({ length: n }, (_, i) => { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1; return { ox: -dir * row * 16 * sc + (Math.random() - .5) * 6, oy: side * row * 9 * sc + (Math.random() - .5) * 5, s: (4.2 + Math.random() * 2.2) * sc, ph: Math.random() * 6, f: 6 + Math.random() * 3 }; });
          flocks.push({ x: dir > 0 ? -60 : W + 60, y: y0, dir, sp, birds, drift: (Math.random() - .5) * 8 });
        }
      }
      if (!flocks.length) return;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = rgb(mix(near, hz, .25), .78);
      flocks = flocks.filter(fk => {
        fk.x += fk.dir * fk.sp * dt; fk.y += fk.drift * dt;
        fk.birds.forEach(b => {
          const x = fk.x + b.ox, y = fk.y + b.oy + Math.sin(t * .9 + b.ph) * 3, s = b.s, f = Math.sin(t * b.f + b.ph);
          ctx.lineWidth = Math.max(1, s * .28); ctx.beginPath();
          ctx.moveTo(x - s, y - f * s * .55); ctx.quadraticCurveTo(x - s * .45, y - s * .3 - f * s * .15, x, y);
          ctx.quadraticCurveTo(x + s * .45, y - s * .3 - f * s * .15, x + s, y - f * s * .55); ctx.stroke();
        });
        return fk.dir > 0 ? fk.x < W + 120 : fk.x > -120;
      });
      ctx.restore();
    }
    function drawUfo(night, t, dt) {
      if (RM) return;
      if (!ufo && night) {
        const d = new Date(), key = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '-' + d.getHours(), sec = d.getMinutes() * 60 + d.getSeconds(), slot = hourSlot(key);
        if (ufoForce || (ufoDone !== key && sec >= slot && sec < slot + 20)) {
          ufoDone = key; ufoForce = false;
          const dir = Math.random() < .5 ? 1 : -1, sz = clamp(W / 1400, .7, 1.2);
          ufo = { x: dir > 0 ? -80 : W + 80, y: H * (.12 + Math.random() * .2), dir, v: W / (1.9 + Math.random() * .6), sz, t0: t, ph: Math.random() * 6 };
        }
      }
      if (!ufo) return;
      const u = ufo, age = t - u.t0;
      u.x += u.dir * u.v * dt * (age > .7 && age < .95 ? .15 : 1);
      const y = u.y + Math.sin(age * 6 + u.ph) * 6 * u.sz + (age > .95 ? -(age - .95) * 40 : 0), s = 26 * u.sz;
      ctx.save(); ctx.translate(u.x, y); ctx.rotate(Math.sin(age * 5) * .08 * u.dir);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.6); glow.addColorStop(0, 'rgba(150,255,210,.28)'); glow.addColorStop(1, 'rgba(150,255,210,0)');
      ctx.fillStyle = glow; ctx.fillRect(-s * 2.6, -s * 2.6, s * 5.2, s * 5.2);
      ctx.fillStyle = 'rgba(170,240,255,.75)'; ctx.beginPath(); ctx.ellipse(0, -s * .22, s * .42, s * .36, 0, Math.PI, 0); ctx.fill();
      const body = ctx.createLinearGradient(0, -s * .25, 0, s * .25); body.addColorStop(0, '#c9d1da'); body.addColorStop(1, '#4a525c');
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, s, s * .26, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 5; i++) { const on = Math.sin(t * 14 + i * 1.3) > 0; ctx.fillStyle = on ? 'rgba(160,255,200,1)' : 'rgba(255,210,120,.7)'; ctx.beginPath(); ctx.arc((i - 2) * s * .36, s * .06, s * .07, 0, 7); ctx.fill(); }
      ctx.restore();
      if (u.dir > 0 ? u.x > W + 120 : u.x < -120) ufo = null;
    }
    function drawRocket(t, dt, near, hz) {
      if (RM) return;
      if (!rocket && cur.el > 1) {
        const d = new Date(), blk = Math.floor(d.getHours() / 2), key = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '-f' + blk, sec = (d.getHours() - blk * 2) * 3600 + d.getMinutes() * 60 + d.getSeconds(), slot = hourSlot(key) * 2;
        if (rocketForce || (rocketDone !== key && sec >= slot && sec < slot + 20)) {
          rocketDone = key; rocketForce = false;
          const sz = clamp(W / 1400, .7, 1.2), hx = 555 + Math.random() * 220;
          rocket = { x: geo ? geo.X(hx) : W / 2, y: geo ? geo.Y(305) : H * .8, vy: 0, sz, t0: t, drift: (Math.random() - .5) * .12, puffs: [] };
        }
      }
      if (!rocket) return;
      const r = rocket, age = t - r.t0, s = 4.5 * r.sz;
      r.vy = Math.min(H * .45, 16 + age * H * .05); r.y -= r.vy * dt; r.x += r.drift * r.vy * dt * .5;
      if (Math.random() < dt * 30) r.puffs.push({ x: r.x + (Math.random() - .5) * 3, y: r.y + s * .4, r: s * .45, a: .5 });
      const smoke = mix(mix(hex('#3a4250'), hex('#eef1f4'), cur.L), hz, .3);
      r.puffs = r.puffs.filter(pf => { pf.r += dt * s * 1.1; pf.a -= dt * .12; pf.x += cur.wind * .4 * dt; if (pf.a <= 0) return false; ctx.fillStyle = rgb(smoke, pf.a * .55); ctx.beginPath(); ctx.arc(pf.x, pf.y, pf.r, 0, 7); ctx.fill(); return true; });
      if (r.y > -s * 8) {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.drift * .9);
        const fl = s * (1.5 + Math.random() * .9), fg = ctx.createLinearGradient(0, 0, 0, fl);
        fg.addColorStop(0, 'rgba(255,240,180,1)'); fg.addColorStop(.4, 'rgba(255,150,60,.9)'); fg.addColorStop(1, 'rgba(255,90,30,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-s * .3, -s * .05); ctx.quadraticCurveTo(0, fl * 1.25, s * .3, -s * .05); ctx.fill();
        const gl = ctx.createRadialGradient(0, s * .3, 0, 0, s * .3, s * 3); gl.addColorStop(0, 'rgba(255,170,80,.35)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = gl; ctx.fillRect(-s * 3, -s * 2.7, s * 6, s * 6);
        if (ROCKET.complete && ROCKET.naturalWidth) { const hgt = s * 5.4, sc = hgt / 30.28; ctx.drawImage(ROCKET, -12.26 * sc, -26.7 * sc, 24.51 * sc, 30.28 * sc); }
        ctx.restore();
      }
      if (r.y < -s * 8 && !r.puffs.length) rocket = null;
    }
    function drawMeteors(sa, dt) {
      if (RM || sa < .35) { meteors.length = 0; return; }
      nextMeteor -= dt;
      if (nextMeteor <= 0) { nextMeteor = 25 + Math.random() * 45; meteors.push({ x: W * (.15 + Math.random() * .8), y: H * (.04 + Math.random() * .25), vx: -(260 + Math.random() * 220), vy: 120 + Math.random() * 90, life: 1 }); }
      meteors = meteors.filter(m => {
        m.x += m.vx * dt; m.y += m.vy * dt; m.life -= dt * 1.4; if (m.life <= 0) return false;
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * .18, m.y - m.vy * .18);
        g.addColorStop(0, `rgba(255,255,255,${.85 * sa * m.life})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * .18, m.y - m.vy * .18); ctx.stroke(); return true;
      });
    }
    function draw(t, dt) {
      const e = cur.el, L = clamp((e + 6) / 20, 0, 1); cur.L = L;
      let [top, hz] = skyAt(e);
      const oc = clamp(clamp((cur.cover - .45) / .55, 0, 1) * .85 + cur.fog * .35, 0, 1);
      top = mix(top, mix(hex('#0b0f15'), hex('#8e99a5'), L), oc); hz = mix(hz, mix(hex('#141a22'), hex('#c5ccd3'), L), oc);
      let g = ctx.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(hz)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const sa = clamp(1 - L * 2.2, 0, 1) * clamp(1 - cur.cover * 1.3, 0, 1);
      if (sa > .01) { ctx.fillStyle = '#fff'; for (const s of stars) { ctx.globalAlpha = sa * s.b * (.6 + .4 * Math.sin(t * s.f + s.ph)); ctx.fillRect(s.x, s.y, s.r, s.r); } ctx.globalAlpha = 1; drawMeteors(sa, dt); }
      /* soleil : sort de derriere la crete a gauche au lever, traverse toute la page, se couche derriere la crete a droite */
      const st = cur.st || skyState(), hS = Math.min(W, H) * (W < 700 ? .19 : .16) * SUNK, useImg = SUN && SUN.complete && SUN.naturalWidth, R = useImg ? hS * .5 : Math.min(W, H) * .028 * SUNK;
      const pp = clamp(st.p, 0, 1), sx = W * .06 + W * .88 * pp, base = ridgeAt(sx), topY = H * .1 + R, spf = Math.sin(Math.PI * st.pf);
      const lift = st.hr <= 1 ? 2 * R * st.hr : 2 * R + Math.max(0, base - R - topY) * clamp((Math.sin(Math.PI * pp) - spf) / (1 - spf), 0, 1);
      const sy = base + R - lift, sv = clamp((e + 9) / 10, 0, 1) * (1 - cur.cover * .85), sd = (st.hr > -.3 ? 1 : 0) * (1 - cur.cover * .7);
      if (sv > .01 || sd > .01) { const sc = mix(hex('#ff9a55'), hex('#fff3d6'), clamp((e - 2) / 16, 0, 1)); const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * .7); gr.addColorStop(0, rgb(sc, .55 * sv)); gr.addColorStop(.25, rgb(sc, .15 * sv)); gr.addColorStop(1, rgb(sc, 0)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); if (st.hr > 0) drawRays(sx, sy, sv * clamp(st.hr, 0, 1), sc, e, t); if (sd > .01 && !sprite(SUN, sx, sy - hS * .07, sd / 1.8, SUNK)) { ctx.fillStyle = rgb(mix(sc, [255, 255, 255], .5), sd); ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill(); } }
      const mv = clamp((-e - 3) / 7, 0, 1) * (1 - cur.cover * .85);
      if (mv > .01) { let mh = cur.ha + 180; if (mh > 180) mh -= 360; const mx = W * .5 + clamp(mh / 115, -1.3, 1.3) * W * .46, my = H * .18 + Math.min(1, Math.abs(mh) / 115) * H * .25, mr = Math.min(W, H) * .024 * MOONK; const gr = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 8); gr.addColorStop(0, `rgba(220,230,255,${.22 * mv})`); gr.addColorStop(1, 'rgba(220,230,255,0)'); ctx.fillStyle = gr; ctx.fillRect(mx - mr * 8, my - mr * 8, mr * 16, mr * 16); if (!sprite(MOON, mx, my, mv, MOONK)) { ctx.fillStyle = `rgba(244,240,228,${mv})`; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill(); ctx.fillStyle = rgb(top, mv * .92); ctx.beginPath(); ctx.arc(mx + mr * .45, my - mr * .22, mr * .9, 0, 7); ctx.fill(); } }
      const cb = clamp(L * (1 - oc * .5) + .06, .06, 1), warm = clamp(1 - Math.abs(e - 1.5) / 7, 0, 1) * (1 - oc), k = W / 2000 + .3, nC = Math.round(cur.cover * clouds.length);
      clouds.forEach((c, i) => { const want = i < nC ? 1 : 0; c.a += (want - c.a) * Math.min(1, dt * .6); const w = 520 * c.sc * k, h = 240 * c.sc * k; c.x += (6 + cur.wind * 1.1) * c.d * dt; if (c.x > W + 20) c.x = -w; if (c.a < .01) return; const y = c.yf * H - h / 2; ctx.globalAlpha = c.a * (.55 + .45 * cur.cover); ctx.drawImage(SPR.white[c.v], c.x, y, w, h); ctx.globalAlpha = c.a * (1 - cb) * .95; ctx.drawImage(SPR.dark[c.v], c.x, y, w, h); if (warm > .02) { ctx.globalAlpha = c.a * warm * .6; ctx.drawImage(SPR.warm[c.v], c.x, y, w, h); } }); ctx.globalAlpha = 1; drawUfo(e < -6, t, dt);
      const near = mix(hex('#04080e'), hex('#1d2e3a'), L), snowC = mix(hex('#2c3850'), mix(hex('#eef2f7'), hz, .28), clamp(L * 1.3, 0, 1)), haze = [.66, .5, .34, .18, .04];
      LAYERS.forEach((l, i) => { const hzT = clamp(haze[i] + cur.fog * .3 * (1 - i / 4), 0, .92); ctx.fillStyle = rgb(mix(mix(near, hz, hzT), hex('#3b4c68'), (1 - L) * [.34, .24, .15, .07, 0][i])); ctx.fill(l.path); if (l.snowPath) { const s2 = mix(snowC, hz, hzT * .55), sg = ctx.createLinearGradient(0, l.top, 0, l.snowline + H * .02); sg.addColorStop(0, rgb(s2, .95)); sg.addColorStop(1, rgb(s2, .55)); ctx.fillStyle = sg; ctx.fill(l.snowPath); } if (i === 0) drawBirds(t, dt, near, hz); if (i === 2) drawRocket(t, dt, near, hz); if (i === 2) drawFog(.8); if (i >= 1 && i <= 3) drawMist(i, e, hz, t); });
      drawFog(.55);
      if (cur.fog > .02) { const fc = mix(hex('#1a212b'), hex('#e2e6ea'), L); g = ctx.createLinearGradient(0, H * .35, 0, H); g.addColorStop(0, rgb(fc, 0)); g.addColorStop(1, rgb(fc, cur.fog * .55)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      const n = Math.round(cur.precip * PMAX); ctx.lineCap = 'round';
      for (let i = 0; i < PMAX; i++) { const p = P[i]; if (p.type === 'snow') { p.y += p.v * dt; p.x += (cur.wind * 1.6 + Math.sin(t * 1.3 + p.ph) * 18) * dt; } else { p.y += p.v * dt; p.x += cur.wind * 7 * dt; } if (p.y > H + 20 || p.x > W + 60) { respawn(p); continue; } if (i >= n) continue; if (p.type === 'snow') { ctx.fillStyle = `rgba(255,255,255,${.45 + .45 * p.z})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } else { ctx.strokeStyle = `rgba(210,222,235,${.16 + .26 * p.z})`; ctx.lineWidth = p.z * 1.2 + .4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - cur.wind * .21, p.y - p.v * .03); ctx.stroke(); } }
      if (cur.storm > .5 && !RM && Math.random() < dt * .22) flash = Math.random() < .5 ? 1 : .7;
      if (flash > .01) { ctx.fillStyle = `rgba(225,232,255,${flash * .55})`; ctx.fillRect(0, 0, W, H); flash *= Math.pow(.004, dt); if (flash < .3 && flash > .25 && Math.random() < .4) flash = .8; }
    }
    function frame(now) {
      raf = 0; if (!visible || document.hidden) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now; const k = 1 - Math.pow(.3, dt);
      for (const key of ['cover', 'precip', 'fog', 'storm', 'wind']) cur[key] = lerp(cur[key], tgt[key], k);
      const d = date(), L = HM.loc(), s = sunPos(d, L.lat, L.lon), st = skyState(d); cur.ha = s.ha; cur.st = st; cur.el = cur.el === undefined || Math.abs(cur.el - st.e) > 6 ? st.e : lerp(cur.el, st.e, Math.min(1, dt * .5));
      if (!W) resize(); if (W) draw(now / 1000, dt);
      const bs = $('.hm-bs');
      if (bs) { const clock = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); if (clock !== lastClock) { lastClock = clock; bs.textContent = (HM.live() ? 'En direct · ' : '') + 'Alpes · ' + clock; } }
      raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const vio = new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }); vio.observe(root);
    const onVis = () => start(); document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => resize()); ro.observe(cv);
    const offW = HM.on('hm:weather', e => applyState(e.detail));
    const btn = $('.hm-scroll');
    const onBtn = () => { const host = root.closest('.shopify-section') || root, next = host.nextElementSibling; if (next) next.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); else scrollBy({ top: root.offsetHeight, behavior: 'smooth' }); };
    if (btn) btn.addEventListener('click', onBtn);
    resize(); applyState(weather()); start();
    return () => { vio.disconnect(); ro.disconnect(); offW(); document.removeEventListener('visibilitychange', onVis); if (btn) btn.removeEventListener('click', onBtn); if (raf) cancelAnimationFrame(raf); raf = 0; visible = false; };
  };

  /* ---------- Collections par altitude : cartes qui suivent le moment ---------- */
  defs.altitudes = function (root) {
    const SKIES = {
      jour: [['#f3dcb4','#a9cde6'],['#9fd0ef','#e3f1f9'],['#5277a6','#c1d4e5'],['#3f6ea6','#b3cde3']],
      aube: [['#3a4a7c','#f4b79a'],['#34427a','#f2a98a'],['#2d3a72','#ee9a7c'],['#28326a','#e98c70']],
      soir: [['#2b2a5a','#f6b071'],['#29275a','#f19a5c'],['#251f50','#ec8752'],['#1f1a45','#e3744b']],
      nuit: [['#050a16','#16233d'],['#050a16','#1a2846'],['#04081a','#1f2d50'],['#03071a','#24315a']]
    };
    const LAYS = { jour: ['#8ba6b8','#5f7f93','#3b5565'], aube: ['#7a6385','#4f4060','#2c2539'], soir: ['#8a5a5a','#5a3a42','#2e1f26'], nuit: ['#34445e','#222f44','#141d2c'] };
    const SNOWC = { jour: '#ffffff', aube: '#f9d3c4', soir: '#f8c9a6', nuit: '#a9b8d2' };
    const CARD = [{ amp: [.10, .08, .06], snow: 0 }, { amp: [.16, .11, .07], snow: 0 }, { amp: [.24, .15, .08], snow: 1 }, { amp: [.32, .16, .08], snow: 1 }];
    const uid = 'a' + Math.random().toString(36).slice(2, 7);
    function draw(ph) {
      root.querySelectorAll('svg.hm-art').forEach(svg => {
        const n = +svg.dataset.art % 4, C = CARD[n]; svg.innerHTML = '';
        const sky = SKIES[ph][n], defsEl = el('defs', {}), id = uid + 'g' + n, g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
        g.appendChild(el('stop', { offset: '0', 'stop-color': sky[0] })); g.appendChild(el('stop', { offset: '1', 'stop-color': sky[1] })); defsEl.appendChild(g); svg.appendChild(defsEl);
        svg.appendChild(el('rect', { x: 0, y: 0, width: 300, height: 430, fill: `url(#${id})` }));
        if (ph === 'nuit') { const r = rng(100 + n); for (let k = 0; k < 45; k++) svg.appendChild(el('circle', { cx: r() * 300, cy: r() * 220, r: .5 + r() * 1.1, fill: '#fff', opacity: .3 + r() * .6 })); svg.appendChild(el('circle', { cx: 215, cy: 78, r: 15, fill: '#f4f0e4' })); svg.appendChild(el('circle', { cx: 222, cy: 73, r: 13.5, fill: sky[0] })); }
        else if (ph === 'jour') svg.appendChild(el('circle', { cx: [220, 80, 230, 90][n], cy: [120, 90, 80, 70][n], r: 22, fill: '#fff6dc', opacity: .95 }));
        else { const x = [150, 110, 190, 140][n]; svg.appendChild(el('circle', { cx: x, cy: 232, r: 70, fill: '#ffd9b5', opacity: .18 })); svg.appendChild(el('circle', { cx: x, cy: 232, r: 26, fill: '#ffe3c4', opacity: .95 })); }
        const L = (ph === 'jour' && n === 0) ? ['#7e9c86', '#56765f', '#32493b'] : LAYS[ph];
        [0, 1, 2].forEach(i => {
          const pts = ridge(7 + i * 13 + n * 31, .58), base = [250, 300, 345][i], amp = 430 * C.amp[i];
          let d = 'M0 430 '; pts.forEach((v, k) => { d += `L${(k / (pts.length - 1) * 300).toFixed(1)} ${(base - v * amp).toFixed(1)} `; }); d += 'L300 430 Z';
          const col = i === 0 ? rgb(mix(hex(L[0]), C.snow ? hex(SNOWC[ph]) : hex(sky[1]), C.snow ? .35 : .12 + n * .05)) : L[i];
          svg.appendChild(el('path', { d, fill: col, class: 'l' + (i + 1) }));
          if (i === 0 && C.snow) {
            const top = Math.min(...pts.map(v => base - v * amp)), cg = uid + 's' + n, lg = el('linearGradient', { id: cg, x1: 0, y1: 0, x2: 0, y2: 1 });
            lg.appendChild(el('stop', { offset: '0', 'stop-color': SNOWC[ph], 'stop-opacity': .95 })); lg.appendChild(el('stop', { offset: '1', 'stop-color': SNOWC[ph], 'stop-opacity': 0 })); defsEl.appendChild(lg);
            const cp = uid + 'c' + n, clip = el('clipPath', { id: cp }); clip.appendChild(el('path', { d })); defsEl.appendChild(clip);
            svg.appendChild(el('rect', { x: 0, y: top, width: 300, height: amp * .55, fill: `url(#${cg})`, 'clip-path': `url(#${cp})`, class: 'l1' }));
          }
        });
      });
    }
    draw(HM.phase());
    return HM.on('hm:phase', e => draw(e.detail));
  };

  /* ---------- Piece maitresse : decor meteo autour du produit ---------- */
  defs.vedette = function (root) {
    const stage = root.querySelector('.hm-stage'); if (!stage) return;
    const beads = stage.querySelector('.hm-beads'), tag = stage.querySelector('.hm-stage-tag');
    if (beads && !beads.children.length) for (let i = 0; i < 14; i++) { const s = document.createElement('span'); s.style.left = (34 + Math.random() * 32) + '%'; s.style.top = (30 + Math.random() * 30) + '%'; s.style.animationDelay = (Math.random() * 3.2) + 's'; s.style.animationDuration = (2.6 + Math.random() * 1.6) + 's'; beads.appendChild(s); }
    function apply(w) {
      const c = w ? w.cond : 'partly';
      stage.classList.toggle('is-rain', c === 'rain' || c === 'storm'); stage.classList.toggle('is-snow', c === 'snow'); stage.classList.toggle('is-wind', !!w && w.wind > 25);
      if (tag) { if (w) { tag.textContent = w.label + ' · ' + Math.round(w.temp) + ' °C · vent ' + Math.round(w.wind) + ' km/h'; tag.hidden = false; } else tag.hidden = true; }
    }
    apply(weather());
    return HM.on('hm:weather', e => apply(e.detail));
  };

  /* ---------- Sortie du mois : vrai relief + trace qui se dessine en un geste ---------- */
  defs.sortie = function (root) {
    const topo = root.querySelector('.hm-topo'), mapBox = root.querySelector('.hm-map'); if (!topo || !mapBox) return;
    const $ = s => root.querySelector(s), VBW = 600, VBH = 470, ds = root.dataset;
    let S = [parseFloat(ds.hmSlon), parseFloat(ds.hmSlat)], E = [parseFloat(ds.hmElon), parseFloat(ds.hmElat)];
    let startName = ds.hmSname || '', endName = ds.hmEname || '', caption = ds.hmCaption || '';
    const lockOn = ds.hmLock === 'true', osmName = (ds.hmOsmName || '').trim(), osmId = (ds.hmOsmId || '').replace(/\D/g, ''), useOsm = ds.hmSource === 'osm' && !!(osmName || osmId), gpxUrl = (ds.hmGpx || '').trim(), useGpx = ds.hmSource === 'gpx' && !!gpxUrl;
    let played = false, locked = false, T = null, dead = false, REC = null;

    function bbox(radiusM) {
      if (radiusM) {
        const cosL = Math.cos(E[1] * Math.PI / 180), asp = VBW / VBH, spanLat = Math.max(radiusM * 2.3 / 111320, .03), spanLon = spanLat * asp / cosL;
        const z = clamp(Math.floor(Math.log2((760 / 256) * 360 / spanLon)), 9, 14);
        return { z, lon: [E[0] - spanLon / 2, E[0] + spanLon / 2], lat: [E[1] - spanLat / 2, E[1] + spanLat / 2], midLat: E[1] };
      }
      const midLat = (S[1] + E[1]) / 2, midLon = (S[0] + E[0]) / 2, cosL = Math.cos(midLat * Math.PI / 180), asp = VBW / VBH;
      let spanLat = Math.max(Math.abs(S[1] - E[1]) * 1.6, .025), spanLon = spanLat * asp / cosL;
      if (spanLon < Math.abs(S[0] - E[0]) * 1.6) { spanLon = Math.abs(S[0] - E[0]) * 1.6; spanLat = spanLon * cosL / asp; }
      const z = clamp(Math.floor(Math.log2((760 / 256) * 360 / spanLon)), 9, 14);
      return { z, lon: [midLon - spanLon / 2, midLon + spanLon / 2], lat: [midLat - spanLat / 2, midLat + spanLat / 2], midLat };
    }
    function project(lon, lat, z) { const n = Math.pow(2, z) * 256, s = Math.sin(lat * Math.PI / 180); return [(lon + 180) / 360 * n, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; }
    function loadImg(u) { return new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ko; i.src = u; }); }
    async function loadDEM(B) {
      const z = B.z, [x0, y0] = project(B.lon[0], B.lat[1], z), [x1, y1] = project(B.lon[1], B.lat[0], z);
      const tx0 = Math.floor(x0 / 256), tx1 = Math.floor(x1 / 256), ty0 = Math.floor(y0 / 256), ty1 = Math.floor(y1 / 256);
      const c2 = document.createElement('canvas'); c2.width = (tx1 - tx0 + 1) * 256; c2.height = (ty1 - ty0 + 1) * 256; const c = c2.getContext('2d', { willReadFrequently: true });
      const jobs = []; for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) jobs.push(loadImg(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`).then(im => c.drawImage(im, (tx - tx0) * 256, (ty - ty0) * 256)));
      await Promise.all(jobs);
      const ox = Math.round(x0 - tx0 * 256), oy = Math.round(y0 - ty0 * 256), w = Math.round(x1 - x0), h = Math.round(y1 - y0);
      const d = c.getImageData(ox, oy, w, h).data, Ev = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) Ev[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
      const px = 40075016 * Math.cos(B.midLat * Math.PI / 180) / (Math.pow(2, z) * 256);
      const toPix = (lon, lat) => { const [x, y] = project(lon, lat, z); return [Math.round(x - x0), Math.round(y - y0)]; };
      return { E: Ev, w, h, px, toPix };
    }
    function findLake(D) {
      const { E: Ev, w, h, toPix } = D, [sx, sy] = toPix(...S);
      const flat = (x, y) => { const e = Ev[y * w + x]; return Math.abs(Ev[y * w + x + 1] - e) < .35 && Math.abs(Ev[y * w + x - 1] - e) < .35 && Math.abs(Ev[(y + 1) * w + x] - e) < .35 && Math.abs(Ev[(y - 1) * w + x] - e) < .35; };
      let best = null, bd = 1e9;
      for (let y = Math.max(1, sy - 60); y < Math.min(h - 1, sy + 60); y++) for (let x = Math.max(1, sx - 60); x < Math.min(w - 1, sx + 60); x++) { if (!flat(x, y)) continue; const dd = (x - sx) ** 2 + (y - sy) ** 2; if (dd < bd) { bd = dd; best = [x, y]; } }
      if (!best || bd > 50 * 50) return null;
      const m = Ev[best[1] * w + best[0]], mask = new Uint8Array(w * h), q = [best]; mask[best[1] * w + best[0]] = 1; let n = 0;
      while (q.length && n < 40000) { const [x, y] = q.pop(); n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const i = Y * w + X; if (!mask[i] && Math.abs(Ev[i] - m) < .6) { mask[i] = 1; q.push([X, Y]); } } }
      return n > 250 && n < 30000 ? { mask, n } : null;
    }
    function hillshade(D, lake) {
      const { E: Ev, w, h, px } = D, c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const c = c2.getContext('2d'), img = c.createImageData(w, h), o = img.data, alt = 40 * Math.PI / 180;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, X0 = Math.max(0, x - 1), X1 = Math.min(w - 1, x + 1), Y0 = Math.max(0, y - 1), Y1 = Math.min(h - 1, y + 1);
        const dzdx = (Ev[y * w + X1] - Ev[y * w + X0]) / ((X1 - X0) * px), dzdy = (Ev[Y1 * w + x] - Ev[Y0 * w + x]) / ((Y1 - Y0) * px);
        const slope = Math.atan(Math.hypot(dzdx, dzdy)), aspect = Math.atan2(dzdy, -dzdx);
        let s = Math.sin(alt) * Math.cos(slope) + Math.cos(alt) * Math.sin(slope) * Math.cos(2.356 - aspect); s = Math.max(0, s);
        const k = i * 4; if (lake && lake.mask[i]) { o[k] = 47; o[k + 1] = 94; o[k + 2] = 124; o[k + 3] = 235; continue; }
        const v = s * s; o[k] = 16 + v * 70; o[k + 1] = 28 + v * 92; o[k + 2] = 38 + v * 110; o[k + 3] = 255;
      }
      c.putImageData(img, 0, 0); return c2.toDataURL();
    }
    function contours(G, gw, gh, step) {
      let mn = 1e9, mx = -1e9; for (const v of G) { if (v < mn) mn = v; if (v > mx) mx = v; }
      const sx = VBW / (gw - 1), sy = VBH / (gh - 1), minor = [], major = [];
      for (let lv = Math.ceil(mn / step) * step; lv <= mx; lv += step) {
        const out = lv % 250 === 0 ? major : minor;
        for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
          const a = G[y * gw + x], b = G[y * gw + x + 1], c = G[(y + 1) * gw + x + 1], d = G[(y + 1) * gw + x];
          const code = (a >= lv ? 8 : 0) | (b >= lv ? 4 : 0) | (c >= lv ? 2 : 0) | (d >= lv ? 1 : 0); if (code === 0 || code === 15) continue;
          const t = (p, q) => (lv - p) / (q - p), T_ = [x + t(a, b), y], R = [x + 1, y + t(b, c)], B = [x + t(d, c), y + 1], L = [x, y + t(a, d)];
          const segs = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T_, R]], 5: [[L, T_], [B, R]], 6: [[T_, B]], 7: [[L, T_]], 8: [[L, T_]], 9: [[T_, B]], 10: [[T_, R], [L, B]], 11: [[T_, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]] }[code];
          for (const [p, q] of segs) out.push(`M${(p[0] * sx).toFixed(1)} ${(p[1] * sy).toFixed(1)}L${(q[0] * sx).toFixed(1)} ${(q[1] * sy).toFixed(1)}`);
        }
      }
      return { minor: minor.join(''), major: major.join('') };
    }
    function astar(G, gw, gh, cell, s, g) {
      const N = gw * gh, cost = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
      const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
      const Si = s[1] * gw + s[0], Gi = g[1] * gw + g[0], hx = i => Math.hypot(i % gw - g[0], ((i / gw) | 0) - g[1]) * cell;
      cost[Si] = 0; push(Si, hx(Si)); const nb = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]];
      while (heap.length) { const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === Gi) break; const x = i % gw, y = (i / gw) | 0;
        for (const [dx, dy] of nb) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const j = Y * gw + X, dist = Math.hypot(dx, dy) * cell, sl = Math.abs(G[j] - G[i]) / dist; const c = cost[i] + dist * (1 + 30 * sl * sl) + (sl > .85 ? dist * 400 : 0); if (c < cost[j]) { cost[j] = c; prev[j] = i; push(j, c + hx(j)); } } }
      const path = []; for (let i = Gi; i !== -1; i = prev[i]) path.push([i % gw, (i / gw) | 0]); return path.reverse();
    }
    function buildTrack(pts, elevAt) {
      const raw = pts.map((_, i) => elevAt(i)), R = 4, elev = raw.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - R); k <= Math.min(raw.length - 1, i + R); k++) { s += raw[k]; n++; } return s / n; });
      elev[0] = raw[0]; elev[elev.length - 1] = raw[raw.length - 1]; const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].m);
      return { d: 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), cum, elev, dist: cum[cum.length - 1] };
    }
    function drawMap(base, lines, track, labels) {
      topo.innerHTML = '';
      if (base) topo.appendChild(el('image', { href: base, x: 0, y: 0, width: VBW, height: VBH, preserveAspectRatio: 'none', opacity: .95 }));
      const g = el('g', { fill: 'none', stroke: '#9cc7e4', 'stroke-linecap': 'round' });
      g.appendChild(el('path', { d: lines.minor, opacity: .22, 'stroke-width': .8 })); g.appendChild(el('path', { d: lines.major, opacity: .6, 'stroke-width': 1.3 })); topo.appendChild(g);
      topo.appendChild(el('path', { d: track.d, fill: 'none', stroke: 'rgba(232,116,59,.2)', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      const trail = el('path', { d: track.d, fill: 'none', stroke: '#e8743b', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); topo.appendChild(trail);
      const [sx, sy] = track.start, [ex, ey] = track.end;
      topo.appendChild(el('circle', { cx: sx, cy: sy, r: 6, fill: '#eef2f6' }));
      const sum = el('g', { opacity: 0 }); sum.appendChild(el('path', { d: `M${ex} ${ey}L${ex} ${ey - 30}`, stroke: '#eef2f6', 'stroke-width': 2 })); sum.appendChild(el('path', { d: `M${ex} ${ey - 30}L${ex + 22} ${ey - 23}L${ex} ${ey - 16}Z`, fill: '#e8743b' })); topo.appendChild(sum);
      const hk = el('circle', { r: 7, fill: '#e8743b', stroke: '#eef2f6', 'stroke-width': 2.5, cx: sx, cy: sy }); topo.appendChild(hk);
      labels.forEach(([t, x, y, anchor]) => { if (!t) return; const e = el('text', { x, y, fill: '#dce6ee', 'font-size': 12, 'font-family': 'Inter,sans-serif', 'letter-spacing': '1.2', 'text-anchor': anchor || 'start', stroke: 'rgba(14,24,33,.75)', 'stroke-width': 3, 'paint-order': 'stroke' }); e.textContent = t.toUpperCase(); topo.appendChild(e); });
      const L = trail.getTotalLength(); trail.style.strokeDasharray = L;
      T = { ...track, trail, hk, sum, L }; setProgress(played ? 1 : 0);
    }
    function setProgress(p) {
      if (!T) return; T.trail.style.strokeDashoffset = T.L * (1 - p);
      const pt = T.trail.getPointAtLength(T.L * p); T.hk.setAttribute('cx', pt.x); T.hk.setAttribute('cy', pt.y); T.sum.setAttribute('opacity', p > .985 ? 1 : 0);
      const target = p * T.dist; let i = 1; while (i < T.cum.length - 1 && T.cum[i] < target) i++;
      const f = T.cum[i] > T.cum[i - 1] ? (target - T.cum[i - 1]) / (T.cum[i] - T.cum[i - 1]) : 0, a = T.elev[i - 1] + (T.elev[i] - T.elev[i - 1]) * clamp(f, 0, 1);
      let dp = 0; for (let k = 1; k < i; k++) { const dz = T.elev[k] - T.elev[k - 1]; if (dz > 0) dp += dz; } if (a - T.elev[i - 1] > 0) dp += a - T.elev[i - 1];
      $('.hm-tkm').textContent = (target / 1000).toFixed(1).replace('.', ',') + ' km';
      $('.hm-tdp').textContent = fmt(Math.round(dp / 10) * 10) + ' m';
      $('.hm-tal').textContent = fmt(Math.round(a / 10) * 10) + ' m';
    }

    function setProgress(p) {
      if (!T) return; T.trail.style.strokeDashoffset = T.L * (1 - p);
      const pt = T.trail.getPointAtLength(T.L * p); T.hk.setAttribute('cx', pt.x); T.hk.setAttribute('cy', pt.y); T.sum.setAttribute('opacity', p > .985 ? 1 : 0);
      const target = p * T.dist; let i = 1; while (i < T.cum.length - 1 && T.cum[i] < target) i++;
      const f = T.cum[i] > T.cum[i - 1] ? (target - T.cum[i - 1]) / (T.cum[i] - T.cum[i - 1]) : 0, a = T.elev[i - 1] + (T.elev[i] - T.elev[i - 1]) * clamp(f, 0, 1);
      let dp = 0; for (let k = 1; k < i; k++) { const dz = T.elev[k] - T.elev[k - 1]; if (dz > 0) dp += dz; } if (a - T.elev[i - 1] > 0) dp += a - T.elev[i - 1];
      const km = REC && REC.dist ? p * REC.dist : target / 1000, dplus = REC && REC.dplus ? p * REC.dplus : dp;
      $('.hm-tkm').textContent = km.toFixed(1).replace('.', ',') + ' km';
      $('.hm-tdp').textContent = fmt(Math.round(dplus / 10) * 10) + ' m';
      $('.hm-tal').textContent = fmt(p > .985 && REC && REC.alt ? REC.alt : Math.round(a / 10) * 10) + ' m';
    }
    function fallbackMap() {
      const r = rng(9), gw = 120, gh = 94, G = new Float32Array(gw * gh), hills = [[78, 34, 1050, 22], [34, 66, 620, 18], [104, 80, 450, 14]];
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let e = 1500; for (const [hx, hy, hh, s] of hills) e += hh * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * s * s)); e += 18 * Math.sin(x * .21 + r()) + 14 * Math.cos(y * .17); G[y * gw + x] = e; }
      const lines = contours(G, gw, gh, 50), gp = astar(G, gw, gh, 40, [6, 88], [78, 34]), sx = VBW / (gw - 1), sy = VBH / (gh - 1);
      const pts = gp.map(([x, y], i) => { const p = [x * sx, y * sy]; p.m = i ? Math.hypot(x - gp[i - 1][0], y - gp[i - 1][1]) * 40 : 0; return p; });
      const end = pts[pts.length - 1];
      drawMap(null, lines, { ...buildTrack(pts, i => G[gp[i][1] * gw + gp[i][0]]), start: pts[0], end }, [['Sommet', end[0] + 14, end[1] + 20]]);
      $('.hm-mapex').textContent = 'Exemple de tracé';
    }

    async function realMap() {
      const radius = REC ? clamp((REC.dist ? REC.dist * 1000 / 2 : 3000), 1500, 9000) : 0;
      const B = bbox(radius), D = await loadDEM(B); if (dead) return;
      const f = 2, gw = Math.floor(D.w / f), gh = Math.floor(D.h / f), G = new Float32Array(gw * gh);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += D.E[(y * f + j) * D.w + x * f + i]; G[y * gw + x] = s / (f * f); }
      const cell = D.px * f, toG = ([x, y]) => [clamp(Math.round(x / f), 0, gw - 1), clamp(Math.round(y / f), 0, gh - 1)];
      const [ax, ay] = toG(D.toPix(...E)); let best = [ax, ay], be = -1; const rad = Math.round(300 / cell);
      for (let y = Math.max(0, ay - rad); y < Math.min(gh, ay + rad); y++) for (let x = Math.max(0, ax - rad); x < Math.min(gw, ax + rad); x++) if (G[y * gw + x] > be) { be = G[y * gw + x]; best = [x, y]; }
      let start, lake = null;
      if (REC) {
        /* depart estime : point a l'altitude "sommet - denivele", a la bonne distance du sommet */
        const top = REC.alt || be, want = REC.dplus ? top - REC.dplus : null, rWant = (REC.dist ? REC.dist * 1000 / 2 : 2500) / cell;
        let bs = 1e18;
        for (let y = 2; y < gh - 2; y += 2) for (let x = 2; x < gw - 2; x += 2) {
          const r = Math.hypot(x - best[0], y - best[1]); if (r < rWant * .45 || r > rWant * 1.4) continue;
          const e = G[y * gw + x], score = (want !== null ? Math.abs(e - want) : e * .2) + Math.abs(r - rWant) * cell * .05;
          if (score < bs) { bs = score; start = [x, y]; }
        }
        if (!start) start = [clamp(best[0] + Math.round(rWant), 0, gw - 1), best[1]];
      } else {
        lake = findLake(D); start = toG(D.toPix(...S));
        if (lake) { let bd = 1e9; for (let y = 1; y < D.h - 1; y++) for (let x = 1; x < D.w - 1; x++) { const i = y * D.w + x; if (!lake.mask[i] || (lake.mask[i - 1] && lake.mask[i + 1] && lake.mask[i - D.w] && lake.mask[i + D.w])) continue; const gg = toG([x, y]), dd = (gg[0] - best[0]) ** 2 + (gg[1] - best[1]) ** 2; if (dd < bd) { bd = dd; start = gg; } } }
      }
      const gp = astar(G, gw, gh, cell, start, best);
      const sm = gp.map((p, i) => { if (i < 2 || i > gp.length - 3) return p; let x = 0, y = 0; for (let k = -2; k <= 2; k++) { x += gp[i + k][0]; y += gp[i + k][1]; } return [x / 5, y / 5]; });
      const sx = VBW / (gw - 1), sy = VBH / (gh - 1), pts = sm.map(([x, y], i) => { const p = [x * sx, y * sy]; p.m = i ? Math.hypot(x - sm[i - 1][0], y - sm[i - 1][1]) * cell : 0; return p; });
      const elevAt = i => G[Math.round(sm[i][1]) * gw + Math.round(sm[i][0])];
      const lines = contours(G, gw, gh, 50), end = pts[pts.length - 1], st = pts[0], right = end[0] > VBW - 190;
      const peak = REC && REC.alt ? REC.alt : Math.round(be / 10) * 10;
      const labels = [[endName ? endName + ' · ' + fmt(peak) + ' m' : fmt(peak) + ' m', end[0] + (right ? -14 : 14), end[1] + (end[1] < 40 ? 24 : -8), right ? 'end' : 'start']];
      if (startName) labels.push([startName, st[0], st[1] + 26, 'middle']);
      drawMap(hillshade(D, lake), lines, { ...buildTrack(pts, elevAt), start: st, end }, labels);
      $('.hm-mapex').textContent = caption;
    }

    /* parcours OpenStreetMap : recherche par nom (ou numero de relation), via l'API Overpass */
    const hav = (a, b) => { const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    async function fetchOSM() {
      const ck = 'hm-osm:' + (osmId || osmName.toLowerCase());
      try { const c = JSON.parse(localStorage.getItem(ck) || 'null'); if (c && Date.now() - c.t < 30 * 864e5) return c.r; } catch (e) {}
      const esc = osmName.replace(/[\\"]/g, '\\$&'), rx = osmName.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&');
      const q = osmId ? `[out:json][timeout:25];rel(${osmId});out geom;`
        : `[out:json][timeout:25];(rel["type"="route"]["route"~"^(hiking|foot)$"]["name"="${esc}"](41,-5.5,51.5,16);rel["type"="route"]["route"~"^(hiking|foot)$"]["name"~"^${rx}$",i](41,-5.5,51.5,16););out geom;`;
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (!r.ok) throw new Error('Overpass ' + r.status);
      const j = await r.json(), rel = (j.elements || []).find(e => e.type === 'relation' && e.members);
      if (!rel) throw new Error('Parcours introuvable sur OpenStreetMap : ' + (osmName || osmId));
      let line = [], ways = 0;
      for (const m of rel.members) {
        if (m.type !== 'way' || !m.geometry || /alternative|excursion|connection/.test(m.role || '')) continue;
        let g = m.geometry.map(p => [p.lat, p.lon]); ways++;
        if (ways === 1) { line = g; continue; }
        const st = line[0], gA = g[0], gB = g[g.length - 1];
        if (ways === 2 && Math.min(hav(st, gA), hav(st, gB)) < Math.min(hav(line[line.length - 1], gA), hav(line[line.length - 1], gB))) line.reverse();
        const end = line[line.length - 1]; if (hav(end, gB) < hav(end, gA)) g.reverse();
        line = line.concat(g.slice(1));
      }
      if (line.length < 2) throw new Error('Parcours sans trace exploitable');
      const step = Math.max(1, Math.floor(line.length / 700)), pts = line.filter((_, i) => i % step === 0 || i === line.length - 1);
      const t = rel.tags || {}, res = { pts, name: t.name || osmName, from: t.from || '', to: t.to || '' };
      try { localStorage.setItem(ck, JSON.stringify({ t: Date.now(), r: res })); } catch (e) {}
      return res;
    }
    /* fichier GPX (montre, Strava, Komoot...) envoye dans Shopify > Contenu > Fichiers */
    async function getText(u) { const r = await fetch(u, { credentials: 'omit' }); if (!r.ok) throw new Error('erreur ' + r.status); return r.text(); }
    async function fetchGPX() {
      let u = gpxUrl.replace(/^\/\//, 'https://');
      if (!/^(https?:)?\//.test(u)) u = 'https://cdn.shopify.com/s/files/1/1038/8547/2074/files/' + u; /* seulement le nom du fichier */
      const file = (u.split('?')[0].match(/\/files\/(?:.*\/)?([^/]+)$/) || [])[1], tries = [u];
      if (file) tries.push('https://cdn.shopify.com/s/files/1/1038/8547/2074/files/' + file); /* meme adresse, servie par la boutique elle-meme */
      let txt = null, err = null;
      for (const t of tries) { try { txt = await getText(t); break; } catch (e) { err = e; } }
      if (txt === null) throw new Error('fichier GPX introuvable (' + (err ? err.message : '?') + '). Verifie le lien copie dans Contenu > Fichiers.');
      const xml = new DOMParser().parseFromString(txt.replace(/^﻿/, '').trim(), 'application/xml');
      let nodes = [...xml.getElementsByTagName('trkpt')]; if (nodes.length < 2) nodes = [...xml.getElementsByTagName('rtept')]; if (nodes.length < 2) nodes = [...xml.getElementsByTagName('wpt')];
      const line = nodes.map(n => [parseFloat(n.getAttribute('lat')), parseFloat(n.getAttribute('lon'))]).filter(p => !isNaN(p[0]) && !isNaN(p[1]) && (p[0] || p[1]));
      if (line.length < 2) throw new Error(xml.getElementsByTagName('parsererror').length ? "ce fichier n'est pas un GPX lisible" : 'le GPX ne contient pas de trace');
      const step = Math.max(1, Math.floor(line.length / 700)), pts = line.filter((_, i) => i % step === 0 || i === line.length - 1);
      const nm = xml.querySelector('trk > name, metadata > name, rte > name'), raw = nm ? nm.textContent.trim() : '', gpxName = /^(nouveau fichier|new file|untitled|sans titre|activit|course|marche|randonn[ée]e? (du|le)|morning|afternoon|evening|lunch)/i.test(raw) ? '' : raw;
      return { pts, name: endName || gpxName || 'Sommet', from: startName, to: endName, credit: '' };
    }
    async function osmMap(R) {
      let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180; R.pts.forEach(([a, o]) => { la0 = Math.min(la0, a); la1 = Math.max(la1, a); lo0 = Math.min(lo0, o); lo1 = Math.max(lo1, o); });
      const mLat = (la0 + la1) / 2, mLon = (lo0 + lo1) / 2, cosL = Math.cos(mLat * Math.PI / 180), asp = VBW / VBH;
      let sLat = Math.max((la1 - la0) * 1.3, .012), sLon = Math.max((lo1 - lo0) * 1.3, .012);
      if (sLon * cosL / sLat > asp) sLat = sLon * cosL / asp; else sLon = sLat * asp / cosL;
      const z = clamp(Math.floor(Math.log2((760 / 256) * 360 / sLon)), 8, 14);
      const B = { z, lon: [mLon - sLon / 2, mLon + sLon / 2], lat: [mLat - sLat / 2, mLat + sLat / 2], midLat: mLat }, D = await loadDEM(B); if (dead) return;
      const f = D.w > 700 ? 3 : 2, gw = Math.floor(D.w / f), gh = Math.floor(D.h / f), G = new Float32Array(gw * gh);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += D.E[(y * f + j) * D.w + x * f + i]; G[y * gw + x] = s / (f * f); }
      const pts = [], el = [];
      R.pts.forEach(([a, o], i) => { const [px, py] = D.toPix(o, a), p = [clamp(px, 0, D.w - 1) / (D.w - 1) * VBW, clamp(py, 0, D.h - 1) / (D.h - 1) * VBH]; p.m = i ? hav(R.pts[i - 1], [a, o]) : 0; pts.push(p); el.push(D.E[clamp(Math.round(py), 0, D.h - 1) * D.w + clamp(Math.round(px), 0, D.w - 1)]); });
      const lines = contours(G, gw, gh, (la1 - la0) > .15 ? 100 : 50), st = pts[0], end = pts[pts.length - 1], right = end[0] > VBW - 190;
      const endLabel = (R.to || endName || R.name) + ' · ' + fmt(Math.round(el[el.length - 1] / 10) * 10) + ' m';
      const labels = [[endLabel, end[0] + (right ? -14 : 14), end[1] + (end[1] < 40 ? 24 : -8), right ? 'end' : 'start']];
      const sLab = R.from || startName; if (sLab) labels.push([sLab, st[0], st[1] + 26, 'middle']);
      drawMap(hillshade(D, null), lines, { ...buildTrack(pts, i => el[i]), start: st, end }, labels);
      $('.hm-mapex').textContent = (caption || R.name) + (R.credit === '' ? '' : ' · tracé © OpenStreetMap');
      const facts = root.querySelector('.hm-facts');
      if (facts && ds.hmFactsAuto === 'true' && T) {
        let dp = 0; for (let k = 1; k < T.elev.length; k++) { const dz = T.elev[k] - T.elev[k - 1]; if (dz > 0) dp += dz; }
        facts.innerHTML = '';
        [['Départ', R.from || null], ['Arrivée', R.to || null], ['Distance', (T.dist / 1000).toFixed(1).replace('.', ',') + ' km'], ['Dénivelé +', fmt(Math.round(dp / 10) * 10) + ' m']]
          .filter(x => x[1]).slice(0, 3).forEach(([l, v]) => { const li = document.createElement('li'), sp = document.createElement('span'), b = document.createElement('b'); sp.textContent = l; b.textContent = v; li.append(sp, b); facts.appendChild(li); });
      }
    }

    fallbackMap();
    const go = async () => {
      if (useGpx || useOsm) {
        try { await osmMap(useGpx ? await fetchGPX() : await fetchOSM()); }
        catch (e) {
          const msg = (useGpx ? 'Trace GPX : ' : 'OpenStreetMap : ') + (e.message || e); console.warn('[Helimea]', msg);
          if (DESIGN) { const c = $('.hm-mapex'); c.textContent = '⚠ ' + msg + ' (visible seulement dans l\'editeur)'; c.style.color = '#e8743b'; }
        }
        return;
      }
      if (S.concat(E).every(v => !isNaN(v))) realMap().catch(() => {});
    };
    ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 800);

    /* un seul geste : la page se cale sur la carte le temps que la trace arrive au sommet */
    const stopKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Spacebar', 'End', 'Home'];
    const onWheel = e => { if (locked) e.preventDefault(); }, onKey = e => { if (locked && stopKeys.includes(e.key)) e.preventDefault(); };
    function play(done) { const t0 = performance.now(), dur = 2600, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; (function step(now) { if (dead) return; const k = Math.min(1, (now - t0) / dur); setProgress(ease(k)); if (k < 1) requestAnimationFrame(step); else done(); })(t0); }
    /* Horizon fait defiler .page-wrapper sur ordinateur (et la page entiere sur telephone) */
    function scroller() {
      for (let n = root.parentElement; n && n !== document.body; n = n.parentElement) {
        const oy = getComputedStyle(n).overflowY; if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return n;
      }
      return document.scrollingElement || document.documentElement;
    }
    /* position qui centre le bloc texte + carte sous l'en-tete */
    function centerTop() {
      let box = (mapBox.closest('.hm-topo-grid') || mapBox).getBoundingClientRect();
      let hb = 0;
      /* en-tete fixe d'Horizon : on retire toujours sa hauteur, meme s'il est en train d'apparaitre */
      document.querySelectorAll('.header-section, #header-component, #header-group, body > header').forEach(h => {
        const r = h.getBoundingClientRect(); if (!r.height || r.height > innerHeight * .4) return;
        const pos = getComputedStyle(h).position, stuck = pos === 'sticky' || pos === 'fixed';
        if (stuck) hb = Math.max(hb, Math.min(r.height + Math.max(0, r.top), 160));
        else if (r.top <= 4 && r.bottom > 0) hb = Math.max(hb, Math.min(r.bottom, 160));
      });
      const se = scroller(), top0 = se === (document.scrollingElement || document.documentElement) ? 0 : se.getBoundingClientRect().top;
      const avail = Math.min(innerHeight, se.clientHeight || innerHeight) - hb;
      /* sur telephone (texte au-dessus de la carte), le bloc entier ne tient pas : on centre la carte seule, et si elle est plus haute que l'ecran on la cale sous le menu */
      if (box.height > avail - 16) { box = mapBox.getBoundingClientRect(); if (box.height > avail) return se.scrollTop + box.top - top0 - hb - 8; }
      return se.scrollTop + box.top - top0 - hb - (avail - box.height) / 2;
    }
    /* lancement force : la page glisse elle-meme jusqu'au centrage, puis reste calee pendant tout le trace */
    const html = document.documentElement, coarse = matchMedia('(pointer: coarse)').matches;
    let saved = null;
    function freeze(on) {
      if (on) { const se = scroller(); saved = [se, html.style.scrollBehavior, se.style.scrollBehavior, se.style.overflowY]; html.style.scrollBehavior = 'auto'; se.style.scrollBehavior = 'auto'; if (coarse) se.style.overflowY = 'hidden'; }
      else if (saved) { const [se, a, b, c] = saved; html.style.scrollBehavior = a; se.style.scrollBehavior = b; se.style.overflowY = c; saved = null; }
    }
    function trigger() {
      if (played) return; played = true;
      if (RM || DESIGN) { setProgress(1); return; }
      if (!lockOn) { play(() => {}); return; }
      locked = true; freeze(true);
      const se = scroller(), from = se.scrollTop, t0 = performance.now(), glide = 550;
      let going = false;
      const release = () => { if (!locked) return; locked = false; freeze(false); };
      setTimeout(release, glide + 4200); /* securite : la page ne reste jamais bloquee */
      (function hold(now) {
        if (dead || !locked) return;
        const k = Math.min(1, (now - t0) / glide), e = 1 - Math.pow(1 - k, 3), target = centerTop();
        const y = k < 1 ? from + (target - from) * e : target;
        if (Math.abs(se.scrollTop - y) > .5) se.scrollTo({ top: y, behavior: 'instant' });
        if (k >= 1 && !going) { going = true; play(release); }
        requestAnimationFrame(hold);
      })(t0);
    }
    /* declenchement des que la carte entre bien dans l'ecran (avant qu'elle soit a moitie passee) */
    let lastTop = null;
    function check() {
      if (played || !T) return; const r = mapBox.getBoundingClientRect(), vh = innerHeight, before = lastTop; lastTop = r.top;
      if (r.bottom < vh * .25) { if (before !== null && before > vh * .62) trigger(); else { played = true; setProgress(1); } return; } /* depassee d'un coup : on revient dessus */
      if (r.top < vh * .62) trigger();
    }
    const io2 = new IntersectionObserver(check, { threshold: [0, .1, .2, .3, .4, .5, .6, .8, 1] });
    io2.observe(mapBox);
    const onScroll = () => check();
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    addEventListener('wheel', onWheel, { passive: false }); addEventListener('touchmove', onWheel, { passive: false }); addEventListener('keydown', onKey);
    return () => { dead = true; if (locked) { locked = false; freeze(false); } io2.disconnect(); removeEventListener('scroll', onScroll, { capture: true }); removeEventListener('wheel', onWheel); removeEventListener('touchmove', onWheel); removeEventListener('keydown', onKey); };
  };

  /* ---------- Cordee : vraies donnees du carnet et de l'agenda ---------- */
  defs.cordee = function (root) {
    if (!root.dataset.hmFbKey || !root.dataset.hmFbPid || root.dataset.hmLive !== 'true') return;
    const n = clamp(parseInt(root.dataset.hmCount, 10) || 3, 1, 8), log = root.querySelector('.hm-log'), out = root.querySelector('.hm-out');
    const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const fill = (box, nodes, empty) => { if (!box) return; box.querySelectorAll('.hm-live').forEach(e => e.remove()); if (nodes.length) nodes.forEach(x => { x.classList.add('hm-live'); box.appendChild(x); }); else { const e = mk('p', 'hm-live hm-live-row-empty', empty); box.appendChild(e); } box.classList.remove('hm-live-wait'); box.classList.add('hm-is-live'); };
    const fail = (box, msg) => { if (box) fill(box, [], msg); }; /* jamais de fausses donnees une fois connecte */
    if (log) HM.reperes(root).then(list => {
      const rows = list.filter(r => r.name && r.shared !== false).sort((a, b) => ((b.createdAt || b.date || '') > (a.createdAt || a.date || '') ? 1 : -1)).slice(0, n).map(r => {
        const d = mk('div'); d.append(mk('span', 'hm-flag'), mk('span', null, r.name));
        const alt = parseFloat(String(r.alt || '').replace(',', '.')); d.append(mk('span', 'hm-h', isNaN(alt) ? '' : fmt(alt) + ' m')); return d;
      });
      fill(log, rows, 'Les premières ascensions partagées apparaîtront ici.');
    }).catch(e => { console.warn('[Helimea] carnet', e); fail(log, 'Les dernières ascensions de la communauté arrivent bientôt.'); });
    if (out) HM.sorties(root).then(list => {
      const today = new Date().toISOString().slice(0, 10);
      const ok = list.filter(s => s.statut === 'approved' && s.date), next = ok.filter(s => s.date >= today).sort((a, b) => a.date < b.date ? -1 : 1);
      /* d'abord les prochaines sorties ; s'il en manque, les plus recentes deja passees */
      const pick = next.concat(ok.filter(s => s.date < today).sort((a, b) => a.date < b.date ? 1 : -1)).slice(0, n);
      const rows = pick.map(s => {
        const d = mk('div'), [, mm, dd] = (s.date || '').split('-'), date = mk('span', 'hm-date');
        date.append(mk('b', null, dd || '--'), document.createTextNode(MONTHS[(parseInt(mm, 10) || 1) - 1]));
        const left = Math.max(0, (parseInt(s.places, 10) || 0) - ((s.participants || []).length || 0));
        const t = mk('span', 'hm-t', s.titre || 'Sortie'); t.appendChild(mk('small', null, [s.massif, left ? left + ' place' + (left > 1 ? 's' : '') : 'complet'].filter(Boolean).join(' · ')));
        d.append(date, t); if (s.diff) d.appendChild(mk('span', 'hm-lvl', s.diff.charAt(0).toUpperCase() + s.diff.slice(1))); return d;
      });
      fill(out, rows, 'Aucune sortie prévue pour l’instant. Propose la tienne !');
    }).catch(e => { console.warn('[Helimea] agenda', e); fail(out, 'Aucune sortie prévue pour l’instant. Propose la tienne !'); });
  };

  /* ---------- Bijoux : pendentif grave de la vraie crete ---------- */
  defs.bijoux = function (root) {
    const box = root.querySelector('.hm-pendant'); if (!box) return;
    const label = box.dataset.label || '4 808 M', id = 'gold' + Math.random().toString(36).slice(2, 7);
    const svg = el('svg', { viewBox: '0 0 500 400' }); box.innerHTML = ''; box.appendChild(svg);
    const d0 = el('defs', {}), gold = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 1 });
    [['0', '#f7e3b5'], ['.5', '#d4a85a'], ['1', '#9c7432']].forEach(([o, c]) => gold.appendChild(el('stop', { offset: o, 'stop-color': c }))); d0.appendChild(gold); svg.appendChild(d0);
    const G = `url(#${id})`;
    svg.appendChild(el('path', { d: 'M250 40 L250 120', stroke: G, 'stroke-width': 1.5 }));
    svg.appendChild(el('path', { d: 'M120 40 Q250 150 380 40', fill: 'none', stroke: G, 'stroke-width': 1.5, opacity: .8 }));
    svg.appendChild(el('circle', { cx: 250, cy: 230, r: 105, fill: 'none', stroke: G, 'stroke-width': 7 }));
    svg.appendChild(el('circle', { cx: 250, cy: 128, r: 9, fill: 'none', stroke: G, 'stroke-width': 4 }));
    const a0 = DENSE[0][0], a1 = DENSE[DENSE.length - 1][0]; let d = '';
    DENSE.forEach(([a, e], i) => { if (i % 2) return; const x = 165 + (a - a0) / (a1 - a0) * 170, y = 262 - e * 8.5; d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); });
    svg.appendChild(el('path', { d, fill: 'none', stroke: G, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    const t = el('text', { x: 250, y: 298, 'text-anchor': 'middle', fill: G, 'font-size': 13, 'font-family': 'Inter,sans-serif', 'letter-spacing': '4' }); t.textContent = label; svg.appendChild(t);
    [[110, 300], [390, 110], [400, 320], [90, 150]].forEach(([x, y], i) => { const s = el('path', { d: `M${x} ${y - 8} L${x + 2} ${y - 2} L${x + 8} ${y} L${x + 2} ${y + 2} L${x} ${y + 8} L${x - 2} ${y + 2} L${x - 8} ${y} L${x - 2} ${y - 2} Z`, fill: '#f7e3b5', class: 'hm-sparkle' }); s.style.animationDelay = (i * .7) + 's'; svg.appendChild(s); });
  };

  /* ---------- Bulletin : meteo du moment ---------- */
  defs.bulletin = function (root) {
    const now = root.querySelector('.hm-now'), txt = root.querySelector('.hm-now-t'); if (!now) return;
    const show = w => { if (!w) { now.hidden = true; return; } txt.textContent = 'En ce moment sur les Alpes : ' + Math.round(w.temp) + ' °C · ' + w.label.toLowerCase(); now.hidden = false; };
    show(weather()); return HM.on('hm:weather', e => show(e.detail));
  };

  /* ---------- Crete de transition vers le pied de page ---------- */
  defs.crete = function (root) {
    const svg = root.querySelector('.hm-crest'); if (!svg) return;
    svg.setAttribute('viewBox', `0 ${SCENE_TOP} 1290 ${400 - SCENE_TOP}`); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    svg.innerHTML = '';
    SCENE.forEach((pts, i) => { const d = 'M-2 402L' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L') + 'L1292 402Z'; svg.appendChild(el('path', { d, class: 'hm-crest-path hm-crest-l' + (i + 1) })); });
  };


  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
 