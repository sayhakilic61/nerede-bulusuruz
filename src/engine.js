/* Nerede Buluşuruz? Haberleşme yokken yürüyen buluşma planı.
   Uzaklıklar km, süreler dakika. Kurallar yalnızca kişinin durduğu yerden görebildiği şeylere dayanır. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Bulusma = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SLOTS = [
    { name: 'Gece', when: 'her gün 21.00–08.00', hours: 77 },
    { name: 'Hafta içi gündüz', when: 'pazartesi–cuma 08.00–21.00', hours: 65 },
    { name: 'Hafta sonu gündüz', when: 'cumartesi–pazar 08.00–21.00', hours: 26 }];
  const START = 15, PICK = 10; // toparlanma, kapıda teslim alma (dakika)
  const MAX = { people: 8, places: 14 }, RATIO = 0.7, SCALES = [2, 5, 12, 25, 40];

  const place = (s, id) => s.places.find(p => p.id === id) || null;
  const person = (s, id) => s.people.find(p => p.id === id) || null;
  const side = (s, p) => s.gate.on && p.x >= s.gate.x ? 1 : 0;
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const gate = s => ({ x: s.gate.x, y: s.gate.y });
  function km(s, a, b) { const g = gate(s); return s.detour * (side(s, a) === side(s, b) ? d2(a, b) : d2(a, g) + d2(g, b)); }
  const speedOf = (s, ids) => Math.min(...ids.map(i => person(s, i).speed)) / 60;

  /* Bir yetişkinin yürüyüşü. deps sırası alınma sırasıdır. */
  function walk(s, pts, slot, id, deps, sc) {
    const from = place(s, person(s, id).at[slot]), home = side(s, from), got = [], segs = [];
    let at = from, xy = from, t = START, turned = false;
    const go = (to, p) => { const k = s.detour * d2(xy, to), who = [id, ...got], dt = k / speedOf(s, who); if (dt > 0) segs.push({ t0: t, t1: t + dt, a: { x: xy.x, y: xy.y }, b: { x: to.x, y: to.y }, who }); t += dt; xy = to; if (p) at = p; };
    const to = p => { if (side(s, p) !== side(s, at)) go(gate(s)); go(p, p); };
    const tryGate = () => { if (!turned) { go(gate(s)); turned = true; } };
    const missed = [];
    for (const d of deps) {
      const p = place(s, person(s, d).at[slot]);
      if (sc.closed && side(s, p) !== home) { tryGate(); missed.push(d); continue; }
      const same = p.id === from.id && !segs.length; to(p); if (!same) t += PICK; got.push(d);
    }
    let end = at;
    if (sc.closed && side(s, pts.main) !== home) {
      tryGate();
      if (pts.far) { go(pts.far, pts.far); end = pts.far; } else { go(at, at); end = at; }
    } else {
      to(pts.main); end = pts.main;
      if (sc.bad && pts.main2) { to(pts.main2); end = pts.main2; }
    }
    return { id, segs, got, missed, t, end };
  }

  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]));
  const present = (s, slot) => s.people.filter(p => place(s, p.at[slot]));

  /* Kimin kimi alacağı: önce yanındaki, sonra aynı yakadaki, en son karşıdaki yetişkin. */
  function candidates(s, slot, d) {
    const here = place(s, d.at[slot]), ad = present(s, slot).filter(p => p.alone);
    const near = ad.filter(a => a.at[slot] === here.id); if (near.length) return near.map(a => a.id);
    const same = ad.filter(a => side(s, place(s, a.at[slot])) === side(s, here)); return (same.length ? same : ad).map(a => a.id);
  }
  function assign(s, pts, slot) {
    const ad = present(s, slot).filter(p => p.alone).map(p => p.id), deps = present(s, slot).filter(p => !p.alone), memo = new Map();
    const best = (a, list) => {
      const k = a + '|' + list.join(); if (memo.has(k)) return memo.get(k);
      const at = person(s, a).at[slot], mine = list.filter(d => person(s, d).at[slot] === at), rest = list.filter(d => !mine.includes(d));
      let r = null; for (const o of perms(rest)) { const route = [...mine, ...o], t = walk(s, pts, slot, a, route, {}).t; if (!r || t < r.t - 1e-9) r = { t, route }; }
      memo.set(k, r); return r;
    };
    if (!ad.length) return {};
    const cand = deps.map(d => candidates(s, slot, d)), pick = {}; let win = null;
    ad.forEach(a => { pick[a] = []; });
    (function rec(i) {
      if (i === deps.length) {
        const r = ad.map(a => best(a, pick[a])), max = Math.max(...r.map(x => x.t)), sum = r.reduce((n, x) => n + x.t, 0);
        if (!win || max < win.max - 1e-9 || (max < win.max + 1e-9 && sum < win.sum - 1e-9)) win = { max, sum, routes: Object.fromEntries(ad.map((a, j) => [a, r[j].route])) };
        return;
      }
      for (const a of cand[i]) { pick[a].push(deps[i].id); rec(i + 1); pick[a].pop(); }
    })(0);
    return win.routes;
  }

  function plan(s) {
    const meets = s.places.filter(p => p.meet); if (!meets.length || !s.people.length) return null;
    const pinned = meets.filter(p => p.id === s.main), mains = pinned.length ? pinned : meets; let win = null;
    const nearest = (p, not) => meets.filter(q => !not.includes(q.id) && side(s, q) === side(s, p)).sort((a, b) => d2(a, p) - d2(b, p))[0] || null;
    for (const main of mains) {
      const pts0 = { main, main2: nearest(main, [main.id]), far: null, far2: null };
      const routes = SLOTS.map((_, i) => assign(s, pts0, i));
      const others = s.gate.on ? meets.filter(p => side(s, p) !== side(s, main)) : [];
      for (const far of others.length ? others : [null]) {
        const pts = { ...pts0, far, far2: far && nearest(far, [far.id]) }; let score = 0;
        SLOTS.forEach((sl, i) => { for (const closed of s.gate.on ? [false, true] : [false]) score += sl.hours * Math.max(0, ...Object.entries(routes[i]).map(([a, r]) => walk(s, pts, i, a, r, { closed }).t)); });
        if (!win || score < win.score - 1e-6) win = { ...pts, routes, score };
      }
    }
    win.deadline = SLOTS.map((_, i) => Object.fromEntries(Object.entries(win.routes[i]).map(([a, r]) => { // kişiye özel bekleme süresi
      const m = Math.max(...(s.gate.on ? [false, true] : [false]).map(closed => walk(s, win, i, a, r, { closed }).t)); return [a, Math.ceil(m * 1.25 / 15) * 15];
    })));
    win.farUsed = s.gate.on && SLOTS.some((_, i) => present(s, i).some(p => side(s, place(s, p.at[i])) !== side(s, win.main)));
    return win;
  }

  const standIn = (s, slot, d, not) => { const at = person(s, d).at[slot], out = [].concat(not), c = present(s, slot).find(p => p.alone && !out.includes(p.id) && p.at[slot] === at); return c ? c.id : null; };

  /* sc: { closed: köprü kapalı, bad: ana nokta kullanılamıyor, missing: gelemeyen yetişkin ya da yetişkinler } */
  function simulate(s, pl, slot, sc) {
    sc = { closed: !!sc.closed && s.gate.on, bad: !!sc.bad, missing: [].concat(sc.missing || []) };
    const all = present(s, slot), tracks = {}, end = {}, start = {};
    all.forEach(p => { tracks[p.id] = []; start[p.id] = place(s, p.at[slot]); });
    const put = segs => segs.forEach(g => g.who.forEach(i => tracks[i].push(g)));
    const left = new Set(all.filter(p => !p.alone).map(p => p.id));
    const routes = { ...pl.routes[slot] }, by = {}; for (const [a, r] of Object.entries(routes)) for (const d of r) by[d] = a;
    for (const gone of sc.missing) for (const d of pl.routes[slot][gone] || []) { const c = standIn(s, slot, d, sc.missing); if (c) routes[c] = [d, ...routes[c]]; } // yanındaki yetişkin hemen devralır
    for (const [a, route] of Object.entries(routes)) {
      if (sc.missing.includes(a)) continue;
      const w = walk(s, pl, slot, a, route, sc); put(w.segs); [a, ...w.got].forEach(i => { end[i] = { t: w.t, place: w.end.id }; left.delete(i); });
    }
    const rescues = [];
    for (const d of [...left]) { // ilk gelen sağlam yetişkin geri döner
      const at = start[d], dl = pl.deadline[slot][by[d]] || 0; let best = null;
      for (const a of Object.keys(end).filter(i => person(s, i).alone)) {
        const base = place(s, end[a].place); if (sc.closed && side(s, base) !== side(s, at)) continue;
        const alone = !Object.keys(end).some(i => i !== a && person(s, i).alone && end[i].place === base.id && end[i].t <= dl);
        const kids = alone ? Object.keys(end).filter(i => !person(s, i).alone && end[i].place === base.id) : [];
        const t0 = Math.max(dl, end[a].t, ...kids.map(i => end[i].t)), go = t0 + km(s, base, at) / speedOf(s, [a, ...kids]), t = go + PICK + km(s, base, at) / speedOf(s, [a, d, ...kids]);
        if (!best || t < best.t - 1e-9) best = { a, base, kids, t0, t };
      }
      if (!best) continue;
      let t = best.t0; const leg = (a, b, who) => { const pts = side(s, a) === side(s, b) ? [a, b] : [a, gate(s), b]; for (let i = 1; i < pts.length; i++) { const dt = s.detour * d2(pts[i - 1], pts[i]) / speedOf(s, who); if (dt > 0) put([{ t0: t, t1: t + dt, a: { x: pts[i - 1].x, y: pts[i - 1].y }, b: { x: pts[i].x, y: pts[i].y }, who }]); t += dt; } };
      leg(best.base, at, [best.a, ...best.kids]); t += PICK; leg(at, best.base, [best.a, ...best.kids, d]);
      [best.a, ...best.kids, d].forEach(i => { end[i] = { t, place: best.base.id }; }); left.delete(d); rescues.push({ dep: d, by: best.a, t0: best.t0, t });
    }
    const groups = {}; for (const [i, e] of Object.entries(end)) { const g = groups[e.place] || (groups[e.place] = { place: e.place, who: [], t: 0 }); g.who.push(i); g.t = Math.max(g.t, e.t); }
    const g = Object.values(groups).sort((a, b) => b.who.length - a.who.length);
    return { sc, tracks, start, end, groups: g, rescues, stranded: [...left].map(d => ({ dep: d, place: start[d].id })), t: Math.max(0, ...g.map(x => x.t)) };
  }

  function where(sim, id, t) { // t anındaki konum
    let xy = sim.start[id]; for (const g of sim.tracks[id]) { if (t < g.t0) break; if (t >= g.t1) { xy = g.b; continue; } const f = (t - g.t0) / (g.t1 - g.t0); return { x: g.a.x + (g.b.x - g.a.x) * f, y: g.a.y + (g.b.y - g.a.y) * f }; }
    return { x: xy.x, y: xy.y };
  }

  /* Bütün tek aksaklıklar + köprü. Yalnızca en basit neden yazılır. */
  function gaps(s, pl, ignore) {
    const out = [];
    SLOTS.forEach((sl, slot) => {
      const seen = new Map(), ad = present(s, slot).filter(p => p.alone && p.id !== ignore).map(p => p.id);
      for (const missing of [null, ...ad]) for (const closed of s.gate.on ? [false, true] : [false]) for (const x of simulate(s, pl, slot, { closed, missing }).stranded) {
        const had = seen.get(x.dep) || []; if (had.some(h => (!h.missing || h.missing === missing) && (!h.closed || closed))) continue;
        const g = { slot, dep: x.dep, place: x.place, closed, missing }; had.push(g); seen.set(x.dep, had); out.push(g);
      }
    });
    return out;
  }
  /* Bir kişi için gelen kalmaması en az kaç yetişkinin gelememesiyle olur? Bütün alt kümeler denenir.
     0: kimse eksilmeden de gelen yok. Yetişkinlerin hepsi eksilince kimse kalmayacağı için sayı her zaman bulunur. */
  function strength(s, pl, slot, closed) {
    const ad = present(s, slot).filter(p => p.alone).map(p => p.id), out = {}, deps = present(s, slot).filter(p => !p.alone), sets = Array.from({ length: 1 << ad.length }, (_, m) => ad.filter((_, i) => m >> i & 1)).sort((a, b) => a.length - b.length);
    for (const missing of sets) { for (const x of simulate(s, pl, slot, { closed, missing }).stranded) if (!out[x.dep]) out[x.dep] = { n: missing.length, missing }; if (Object.keys(out).length === deps.length) break; }
    return out;
  }
  const weigh = (gs, f) => gs.filter(f).reduce((n, g) => n + SLOTS[g.slot].hours, 0);
  /* Listeye kimi eklemek en çok açığı kapatır? Her yeri dener. */
  function suggest(s, pl, gs) {
    if (!gs.length || s.people.length >= MAX.people) return null; let win = null;
    for (const p of s.places) {
      const t = { ...s, main: pl.main.id, people: [...s.people, { id: '+', name: '+', speed: 4.5, alone: true, at: [p.id, p.id, p.id] }] };
      const left = gaps(t, plan(t), '+'), hard = weigh(left, g => !g.missing), soft = weigh(left, g => g.missing);
      const dist = gs.reduce((n, g) => n + km(s, p, place(s, g.place)), 0);
      if (!win || hard < win.hard || (hard === win.hard && (soft < win.soft || (soft === win.soft && dist < win.dist - 1e-9)))) win = { place: p.id, hard, soft, dist, left: left.length, was: gs.length };
    }
    return win.left < win.was ? win : null;
  }

  const dur = m => { m = Math.round(m / 5) * 5; const h = Math.floor(m / 60), r = m % 60; return h ? h + ' sa' + (r ? ' ' + r + ' dk' : '') : r + ' dk'; };
  /* Cepte taşınacak kart: satır satır düz metin. */
  function card(s, pl, id) {
    const me = person(s, id), nm = i => person(s, i).name, pn = i => place(s, i).name, out = [];
    SLOTS.forEach((sl, slot) => {
      const at = place(s, me.at[slot]); if (!at) { out.push({ slot, at: null, lines: ['Şehir dışındasın. Yola çıkma, haber bekle.'] }); return; }
      const L = [], other = s.gate.on && side(s, at) !== side(s, pl.main);
      if (!me.alone) {
        const by = Object.keys(pl.routes[slot]).find(a => pl.routes[slot][a].includes(id)), co = by && standIn(s, slot, id, by);
        L.push(by ? 'Seni alacak kişi: ' + nm(by) + '.' : 'Seni alacak kimse yok. Plan eksik.');
        if (co) L.push('Yanında ' + nm(by) + ' yoksa: ' + nm(co) + '.'); else if (by) L.push(dur(pl.deadline[slot][by]) + ' geçtiyse sıra başka bir yakınında. Beklemeye devam et.');
        if (by && s.gate.on && simulate(s, pl, slot, { closed: true }).stranded.some(x => x.dep === id)) L.push('DİKKAT: Köprü kapalıysa seni alacak kimse yok. Plan eksik.');
      } else {
        const r = pl.routes[slot][id]; r.forEach((d, i) => { const p = place(s, person(s, d).at[slot]); L.push(p.id === at.id ? 'Yanına al: ' + nm(d) + '.' : (i ? 'Sonra al: ' : 'Önce al: ') + nm(d) + ' (' + p.name + (s.gate.on && side(s, p) !== side(s, at) ? ', köprünün karşısı' : '') + ').'); });
        L.push('Yürü: ' + pl.main.name + (other ? ', köprüden geçerek.' : '.'));
        if (other) L.push('Köprü kapalıysa: ' + (pl.far ? pl.far.name + ' noktasında kal' + (pl.far2 ? ', orada durulamıyorsa ' + pl.far2.name : '') : 'bu yakada nokta yok, plan eksik') + '.');
        else if (r.some(d => side(s, place(s, person(s, d).at[slot])) !== side(s, at))) L.push('Köprü kapalıysa zorlama, dön: ' + pl.main.name + '.');
        for (const [a, list] of Object.entries(pl.routes[slot])) {
          if (a === id || !list.length) continue; const mine = list.filter(d => person(s, d).at[slot] === at.id && standIn(s, slot, d, a) === id), far = list.filter(d => !standIn(s, slot, d, a));
          if (mine.length) L.push(nm(a) + ' yanınızda değilse yanına al: ' + mine.map(nm).join(', ') + '.');
          if (far.length) L.push(dur(pl.deadline[slot][a]) + ' sonra ' + nm(a) + ' gelmediyse aranacak: ' + far.map(d => nm(d) + ' (' + pn(person(s, d).at[slot]) + ')').join(', ') + '. Noktadaki en hızlı yetişkin gider.');
        }
      }
      out.push({ slot, at: at.id, lines: L });
    });
    const foot = ['Buluşma: ' + pl.main.name + '. Orada durulamıyorsa: ' + (pl.main2 ? pl.main2.name : 'yedek nokta yok, plan eksik') + '.'];
    if (!me.alone) foot.unshift('Tek başına yola çıkma. Bina güvenli değilse önünde, açıkta bekle.');
    return { name: me.name, slots: out, foot };
  }
  const cardText = (s, pl, id) => { const c = card(s, pl, id); return [c.name + ' için buluşma kartı', '', ...c.slots.flatMap(x => [SLOTS[x.slot].name + ' (' + SLOTS[x.slot].when + ')' + (x.at ? ', ' + place(s, x.at).name : ''), ...x.lines.map(l => '- ' + l), '']), ...c.foot].join('\n'); };

  /* Dışarıdan gelen her şey buradan geçer. */
  function clean(o) {
    const bad = m => { throw new Error(m); }; if (!o || typeof o !== 'object' || !Array.isArray(o.places) || !Array.isArray(o.people) || !o.gate) bad('Bu dosya bir buluşma planı değil.');
    const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, str = (v, d) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 24) || d;
    if (o.places.length > MAX.places || o.people.length > MAX.people) bad('En fazla ' + MAX.people + ' kişi ve ' + MAX.places + ' yer olabilir.');
    const scale = SCALES.includes(o.scale) ? o.scale : 12, hx = scale / 2, hy = scale * RATIO / 2, map = {};
    const places = o.places.map((p, i) => { if (!p || typeof p !== 'object') bad('Dosyadaki bir yer bozuk.'); const id = 'y' + (i + 1); if (typeof p.id === 'string') map['$' + p.id] = id; const q = { id, name: str(p.name, 'Yer ' + (i + 1)), x: num(p.x, -hx, hx, 0), y: num(p.y, -hy, hy, 0), meet: p.meet === true }; if (p.geo && num(p.geo.lat, -85, 85, null) !== null && num(p.geo.lon, -180, 180, null) !== null) q.geo = { lat: num(p.geo.lat, -85, 85, 0), lon: num(p.geo.lon, -180, 180, 0) }; return q; });
    const people = o.people.map((p, i) => { if (!p || typeof p !== 'object') bad('Dosyadaki bir kişi bozuk.'); return { id: 'k' + (i + 1), name: str(p.name, 'Kişi ' + (i + 1)), speed: num(p.speed, 1, 6, 4.5), alone: p.alone !== false, at: [0, 1, 2].map(j => map['$' + (p.at && p.at[j])] || '') }; });
    const main = map['$' + o.main] || '';
    return { v: 1, scale, detour: num(o.detour, 1, 3, 1.4), gate: { on: o.gate.on === true, x: num(o.gate.x, -hx, hx, 0), y: num(o.gate.y, -hy, hy, 0) }, main: places.some(p => p.id === main && p.meet) ? main : '', places, people };
  }

  /* "41.01, 29.02" biçimini okur; ilk koordinatlı yere göre konum hesaplar. */
  function geo(text) { const m = /^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/.exec(text); if (!m) return null; const lat = +m[1], lon = +m[2]; return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 ? { lat, lon } : null; }
  function placeByGeo(s, id, g) {
    const ref = s.places.find(p => p.id !== id && p.geo), me = place(s, id); if (!ref) return { x: me.x, y: me.y, first: true };
    return { x: ref.x + (g.lon - ref.geo.lon) * 111.32 * Math.cos((g.lat + ref.geo.lat) / 2 * Math.PI / 180), y: ref.y - (g.lat - ref.geo.lat) * 110.95 };
  }

  const sample = () => clean({ scale: 12, detour: 1.4, gate: { on: true, x: -0.6, y: 0.5 }, main: '',
    places: [['ev', 'Ev', 3.3, 1.8], ['okul', 'Okul', 4.6, -1.2], ['is1', 'Annenin işi', -3.2, -1.9], ['is2', 'Babanın işi', -4.4, 2.5], ['kres', 'Kreş', -4.4, 0.2], ['park', 'Çınar Parkı', 2.2, -0.4, 1], ['stad', 'Stadyum', 5, 3.2, 1], ['meydan', 'Fener Meydanı', -2.4, 1.5, 1]].map(p => ({ id: p[0], name: p[1], x: p[2], y: p[3], meet: !!p[4] })),
    people: [['Anne', 4.5, true, 'ev', 'is1', 'ev'], ['Baba', 4.5, true, 'ev', 'is2', 'ev'], ['Elif', 3.5, false, 'ev', 'okul', 'ev'], ['Can', 2.5, false, 'ev', 'kres', 'ev'], ['Dede', 2, false, 'ev', 'ev', 'ev']].map(p => ({ name: p[0], speed: p[1], alone: p[2], at: p.slice(3) })) });

  return { SLOTS, SCALES, MAX, RATIO, START, PICK, place, person, side, km, walk, assign, candidates, standIn, plan, simulate, where, gaps, strength, suggest, card, cardText, dur, clean, geo, placeByGeo, sample };
});
