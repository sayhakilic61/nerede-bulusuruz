'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('../src/engine.js');

function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function family(r, o = {}) {
  const n = 4 + Math.floor(r() * 4), places = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Yer ' + i, x: r() * 11 - 5.5, y: r() * 7 - 3.5, meet: i < 3 }));
  const people = Array.from({ length: 2 + Math.floor(r() * 4) }, (_, i) => ({ name: 'K' + i, speed: 2 + r() * 3, alone: i === 0 || r() < 0.45, at: [0, 1, 2].map(() => r() < 0.06 ? '' : 'p' + Math.floor(r() * n)) }));
  return B.clean({ scale: 12, detour: 1.4, gate: { on: o.gate ?? r() < 0.7, x: r() * 6 - 3, y: r() * 4 - 2 }, main: '', places, people });
}
const scenarios = s => [0, 1, 2].flatMap(slot => [null, ...s.people.filter(p => p.alone && p.at[slot]).map(p => p.id)].flatMap(missing => [false, true].flatMap(closed => [false, true].map(bad => ({ slot, missing, closed, bad })))));

test('örnek aile: köprü kapanınca okuldaki ve evdeki açıkta kalır, komşu eklenince kapanır', () => {
  const s = B.sample(), p = B.plan(s), g = B.gaps(s, p);
  assert.deepEqual(g.map(x => [B.person(s, x.dep).name, x.slot, x.closed, x.missing]), [['Elif', 1, true, null], ['Dede', 1, true, null]]);
  const f = B.suggest(s, p, g); assert.equal(B.place(s, f.place).name, 'Ev'); assert.equal(f.left, 0);
  s.people.push({ id: 'z', name: 'Komşu', speed: 4.5, alone: true, at: [f.place, f.place, f.place] });
  const t = B.clean(s), q = B.plan(t); assert.equal(B.gaps(t, q).filter(x => !x.missing).length, 0);
  assert.match(B.cardText(t, q, 'k6'), /Elif/);
});

test('elle hesaplanan süre: 2 km, 1,5 kat yol, saatte 4 km', () => {
  const s = B.clean({ scale: 12, detour: 1.5, gate: { on: false, x: 0, y: 0 }, places: [{ id: 'a', name: 'A', x: 0, y: 0 }, { id: 'b', name: 'B', x: 2, y: 0, meet: true }], people: [{ name: 'X', speed: 4, alone: true, at: ['a', 'a', 'b'] }] });
  const p = B.plan(s); assert.ok(Math.abs(B.simulate(s, p, 0, {}).t - (15 + 45)) < 1e-9); assert.equal(B.simulate(s, p, 2, {}).t, 15);
});

test('elle hesaplanan alma: çocuk alınana kadar yetişkin hızı, sonra çocuk hızı', () => {
  const s = B.clean({ scale: 12, detour: 1, gate: { on: true, x: 0, y: 3 }, places: [{ id: 'i', name: 'İş', x: -4, y: 0 }, { id: 'o', name: 'Okul', x: 4, y: 0 }, { id: 'm', name: 'M', x: 4, y: 3, meet: true }], people: [{ name: 'X', speed: 5, alone: true, at: ['i', 'i', 'i'] }, { name: 'C', speed: 2, alone: false, at: ['o', 'o', 'o'] }] });
  // köprü (0,3): 5 km + 5 km = 120 dk; teslim 10 dk; 3 km çocukla 90 dk; toparlanma 15 dk
  assert.ok(Math.abs(B.simulate(s, B.plan(s), 1, {}).t - 235) < 1e-9);
});

test('görev dağılımı, bağımsız kaba kuvvetle aynı en kısa süreyi verir', () => {
  const r = rng(7); let n = 0;
  const perms = a => a.length ? a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])) : [[]];
  for (let k = 0; k < 150; k++) {
    const s = family(r), p = B.plan(s);
    for (let slot = 0; slot < 3; slot++) {
      const here = s.people.filter(x => x.at[slot]), ad = here.filter(x => x.alone), deps = here.filter(x => !x.alone); if (!ad.length || !deps.length) continue;
      const P = id => s.places.find(q => q.id === id), sd = q => s.gate.on && q.x >= s.gate.x, h = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dist = (a, b) => 1.4 * (sd(a) === sd(b) ? h(a, b) : h(a, s.gate) + h(s.gate, b));
      const time = (a, order) => { let t = 15, v = a.speed, at = P(a.at[slot]), moved = false; for (const d of order) { const q = P(d.at[slot]); if (q === at && !moved) { v = Math.min(v, d.speed); continue; } t += dist(at, q) / v * 60 + 10; if (dist(at, q) > 0) moved = true; at = q; v = Math.min(v, d.speed); } return t + dist(at, p.main) / v * 60; };
      let best = Infinity;
      for (let m = 0; m < ad.length ** deps.length; m++) {
        const own = ad.map(() => []); let ok = true, q = m;
        for (const d of deps) { const i = q % ad.length; q = Math.floor(q / ad.length); const dp = P(d.at[slot]), near = ad.filter(a => a.at[slot] === d.at[slot]), same = ad.filter(a => sd(P(a.at[slot])) === sd(dp)); const may = near.length ? near : same.length ? same : ad; if (!may.includes(ad[i])) { ok = false; break; } own[i].push(d); }
        if (ok) best = Math.min(best, Math.max(...ad.map((a, i) => Math.min(...perms(own[i]).map(o => [...o.filter(d => d.at[slot] === a.at[slot]), ...o.filter(d => d.at[slot] !== a.at[slot])]).map(o => time(a, o))))));
      }
      assert.ok(Math.abs(B.simulate(s, p, slot, {}).t - best) < 1e-6, `aile ${k} dilim ${slot}: ${B.simulate(s, p, slot, {}).t} / ${best}`); n++;
    }
  }
  assert.ok(n > 100);
});

test('benzetim: kimse kapalı köprüyü geçmez, çocuk yalnız yürümez, kimse ışınlanmaz, kimse kaybolmaz', () => {
  const r = rng(11);
  for (let k = 0; k < 200; k++) {
    const s = family(r), p = B.plan(s);
    for (const sc of scenarios(s)) {
      const m = B.simulate(s, p, sc.slot, sc), here = s.people.filter(x => x.at[sc.slot]);
      for (const x of here) {
        let at = m.start[x.id], t = 0;
        for (const g of m.tracks[x.id]) {
          assert.ok(Math.hypot(g.a.x - at.x, g.a.y - at.y) < 1e-9 && g.t0 >= t - 1e-9 && g.t0 >= B.START - 1e-9); at = g.b; t = g.t1;
          assert.ok(g.who.some(i => B.person(s, i).alone)); assert.ok(!g.who.includes(sc.missing));
          const v = Math.hypot(g.a.x - g.b.x, g.a.y - g.b.y) * s.detour / ((g.t1 - g.t0) / 60); for (const i of g.who) assert.ok(v <= B.person(s, i).speed + 1e-6);
          if (sc.closed && s.gate.on) { const a = m.start[x.id].x >= s.gate.x; assert.ok(a ? g.b.x >= s.gate.x - 1e-9 : g.b.x <= s.gate.x + 1e-9); }
          else if (s.gate.on && (g.a.x - s.gate.x) * (g.b.x - s.gate.x) < -1e-9) assert.fail('köprüsüz geçiş');
        }
        const e = m.end[x.id]; if (e) { const q = B.place(s, e.place); assert.ok(Math.hypot(q.x - at.x, q.y - at.y) < 1e-6); }
      }
      const seen = [...Object.keys(m.end), ...m.stranded.map(z => z.dep), ...(sc.missing ? [sc.missing] : [])].sort(); assert.deepEqual(seen, here.map(x => x.id).sort());
    }
  }
});

test('açık listesi, bütün durumların tek tek benzetimiyle aynı kişileri verir', () => {
  const r = rng(23); let found = 0;
  for (let k = 0; k < 200; k++) {
    const s = family(r), p = B.plan(s), g = B.gaps(s, p); found += g.length;
    for (const sc of scenarios(s)) { if (sc.bad || (sc.closed && !s.gate.on)) continue;
      const real = B.simulate(s, p, sc.slot, sc).stranded.map(x => x.dep).sort(), told = [...new Set(g.filter(x => x.slot === sc.slot && (!x.closed || sc.closed) && (!x.missing || x.missing === sc.missing)).map(x => x.dep))].sort();
      assert.deepEqual(told, real); }
  }
  assert.ok(found > 50);
});

test('önerilen ekleme gerçekten denenince söylenen sayıda açık kalır', () => {
  const r = rng(31); let n = 0;
  for (let k = 0; k < 80; k++) {
    const s = family(r), p = B.plan(s), g = B.gaps(s, p), f = B.suggest(s, p, g); if (!f) continue; n++;
    const t = B.clean({ ...s, main: p.main.id, people: [...s.people, { name: 'Komşu', speed: 4.5, alone: true, at: [f.place, f.place, f.place] }] });
    assert.equal(B.gaps(t, B.plan(t), 'k' + t.people.length).length, f.left); assert.ok(f.left < g.length);
  }
  assert.ok(n > 20);
});

test('dayanıklılık: en küçük eksik sayısı, bütün alt kümelerin benzetimiyle aynıdır', () => {
  const r = rng(53); let n = 0, two = 0;
  for (let k = 0; k < 60; k++) {
    const s = family(r), p = B.plan(s);
    for (let slot = 0; slot < 3; slot++) for (const closed of [false, true]) {
      const here = s.people.filter(x => x.at[slot]), ad = here.filter(x => x.alone).map(x => x.id), out = B.strength(s, p, slot, closed);
      for (const d of here.filter(x => !x.alone)) {
        let best = Infinity; for (let m = 0; m < 2 ** ad.length; m++) { const missing = ad.filter((_, i) => Math.floor(m / 2 ** i) % 2); if (missing.length < best && B.simulate(s, p, slot, { closed, missing }).stranded.some(x => x.dep === d.id)) best = missing.length; }
        assert.equal(out[d.id].n, best); assert.equal(out[d.id].missing.length, best); n++; if (best >= 2) two++;
      }
    }
  }
  assert.ok(n > 100 && two > 20, `${n} ${two}`);
});

test('iki yetişkin birden eksikken de kimse iki yerde görünmez, eksik olan yürümez', () => {
  const r = rng(61); let n = 0;
  for (let k = 0; k < 150; k++) { const s = family(r), p = B.plan(s);
    for (let slot = 0; slot < 3; slot++) { const ad = s.people.filter(x => x.alone && x.at[slot]).map(x => x.id); if (ad.length < 2) continue; const missing = ad.slice(0, 2), m = B.simulate(s, p, slot, { missing }); n++;
      for (const i of missing) assert.equal(m.tracks[i].length, 0); assert.deepEqual([...Object.keys(m.end), ...m.stranded.map(x => x.dep), ...missing].sort(), s.people.filter(x => x.at[slot]).map(x => x.id).sort()); } }
  assert.ok(n > 30);
});

test('yanındaki yetişkin beklemeden devralır', () => {
  const s = B.sample(), p = B.plan(s), a = Object.keys(p.routes[0]).find(i => p.routes[0][i].length), m = B.simulate(s, p, 0, { missing: a });
  assert.equal(m.stranded.length, 0); assert.equal(m.rescues.length, 0); assert.ok(m.t < 120);
});

test('kart, açıkta kalan kişiye planın eksik olduğunu söyler', () => {
  const s = B.sample(), p = B.plan(s); assert.match(B.cardText(s, p, 'k3'), /Köprü kapalıysa seni alacak kimse yok/); assert.doesNotMatch(B.cardText(s, p, 'k4'), /kimse yok/);
});

test('herkesin kartı, planda kendine yazılan herkesi anar', () => {
  const r = rng(41);
  for (let k = 0; k < 100; k++) { const s = family(r), p = B.plan(s); for (const x of s.people) { const c = B.card(s, p, x.id); c.slots.forEach(z => { if (!x.alone || !z.at) return; for (const d of p.routes[z.slot][x.id]) assert.ok(z.lines.some(l => l.includes('al: ' + B.person(s, d).name))); }); assert.doesNotMatch(B.cardText(s, p, x.id), /undefined|NaN|null/); } }
});

test('aynı girdi aynı planı verir; boş ve noktasız plan çökmez', () => {
  assert.equal(JSON.stringify(B.plan(B.sample())), JSON.stringify(B.plan(B.sample())));
  assert.equal(B.plan(B.clean({ places: [], people: [], gate: {} })), null);
  const s = B.clean({ places: [{ id: 'a', meet: true }], people: [{ alone: false, at: ['a', 'a', 'a'] }], gate: {} }), p = B.plan(s); assert.equal(B.gaps(s, p).length, 3); assert.equal(B.simulate(s, p, 0, {}).stranded.length, 1); assert.match(B.cardText(s, p, 'k1'), /kimse yok/);
});

test('bozuk dosya reddedilir ya da zararsız hâle gelir', () => {
  for (const x of [null, 5, 'a', [], {}, { places: 1, people: 2, gate: 3 }, { places: [null], people: [], gate: {} }, { places: [], people: [7], gate: {} }, { places: Array(15).fill({}), people: [], gate: {} }]) assert.throws(() => B.clean(x));
  const s = B.clean({ scale: 1e9, detour: -4, main: '__proto__', gate: { on: 'evet', x: NaN }, places: [{ id: '__proto__', name: 'a\u202e\u0000b', x: 1e300, y: 'q', meet: 1 }], people: [{ name: 'x'.repeat(500), speed: 0, at: ['constructor'] }] });
  assert.equal(s.places[0].name, 'a  b'); assert.equal(s.places[0].x, 6); assert.equal(s.people[0].name.length, 24); assert.equal(s.people[0].speed, 1); assert.deepEqual(s.people[0].at, ['', '', '']); assert.equal(s.gate.on, false);
  assert.deepEqual(B.clean(JSON.parse(JSON.stringify(B.sample()))), B.sample());
});

test('koordinat: bir enlem derecesi yaklaşık 111 km, boylam enleme göre daralır', () => {
  assert.equal(B.geo('merhaba'), null); assert.equal(B.geo('95.1, 20.2'), null); assert.deepEqual(B.geo('41.0151, 28.9795'), { lat: 41.0151, lon: 28.9795 });
  const s = B.sample(); s.places[0].geo = { lat: 41, lon: 29 }; const a = s.places[0], q = B.placeByGeo(s, 'y2', { lat: 41.01, lon: 29.01 });
  assert.ok(Math.abs(a.y - q.y - 1.11) < 0.01); assert.ok(Math.abs(q.x - a.x - 0.84) < 0.01);
});

test('en büyük aile (8 kişi, 14 yer) makul sürede biter', () => {
  const places = Array.from({ length: 14 }, (_, i) => ({ id: 'p' + i, x: (i * 37 % 11) - 5, y: (i * 17 % 7) - 3, meet: true })), people = Array.from({ length: 8 }, (_, i) => ({ alone: i < 4, speed: 4, at: ['p' + i, 'p' + (i + 3), 'p' + (i + 6)] }));
  const s = B.clean({ scale: 12, gate: { on: true, x: 0, y: 0 }, places, people }), t = Date.now(), p = B.plan(s); B.gaps(s, p); assert.ok(Date.now() - t < 3000);
});

test('sayfa: katı CSP, tehlikeli çağrı ve dış adres yok', () => {
  const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), h = rd('index.html'); assert.match(h, /default-src 'none'/); assert.match(h, /connect-src 'none'/); assert.doesNotMatch(h, /unsafe|style="| on[a-z]+="/);
  for (const f of ['src/app.js', 'src/engine.js', 'sw.js']) assert.doesNotMatch(rd(f), /innerHTML|outerHTML|insertAdjacent|eval\(|new Function|document\.write|XMLHttpRequest|WebSocket|sendBeacon/);
});
