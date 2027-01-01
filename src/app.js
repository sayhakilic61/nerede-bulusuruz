(function () {
  'use strict';
  const B = self.Bulusma, KEY = 'nerede-bulusuruz', $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg', W = 1000, H = 700;
  const framed = self.top !== self, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, props, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...kids); return e; };
  const sv = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at || {})) e.setAttribute(k, v); e.append(...kids); return e; };
  let s, plan, gaps, sim, sc = { slot: 1, closed: false, bad: false, missing: null, missing2: null }, t = 0, undo = [], moving = false, raf = 0, msgT, isSample = false;
  const say = m => { $('msg').textContent = m; clearTimeout(msgT); msgT = setTimeout(() => { $('msg').textContent = ''; }, 6000); };
  const nm = i => B.person(s, i).name, pn = i => B.place(s, i).name, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1];
  const px = p => ({ x: W / 2 + p.x / s.scale * W, y: H / 2 + p.y / s.scale * W });

  let saveFailed = false;
  function store() { try { localStorage.setItem(KEY, JSON.stringify({ sample: isSample, plan: s })); } catch { if (!saveFailed) say('Tarayıcı kaydetmeye izin vermiyor. Kapatmadan önce planı dosya olarak indir.'); saveFailed = true; } }
  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { s = B.clean(o.plan); isSample = o.sample === true; return true; } } catch { try { localStorage.setItem(KEY + '-bozuk', localStorage.getItem(KEY)); } catch { /* yer yok */ } say('Kayıtlı plan okunamadı, örnek aile açıldı.'); } return false; }
  function change(fn, keep) { undo.push(JSON.stringify({ sample: isSample, plan: s })); if (undo.length > 40) undo.shift(); fn(); if (!keep) isSample = false; s = B.clean(s); store(); calc(); render(); }
  function calc() { plan = B.plan(s); gaps = plan ? B.gaps(s, plan) : []; for (const k of ['missing', 'missing2']) if (sc[k] && !B.person(s, sc[k])?.alone) sc[k] = null; run(true); }
  const gone = () => [...new Set([sc.missing, sc.missing2].filter(Boolean))];
  function run(end) { sim = plan ? B.simulate(s, plan, sc.slot, { ...sc, missing: gone() }) : null; if (sim) t = end ? sim.t : Math.min(t, sim.t); }
  function worst() { const g = [...gaps].sort((a, b) => !!a.missing - !!b.missing || B.SLOTS[b.slot].hours - B.SLOTS[a.slot].hours)[0]; sc = g ? { slot: g.slot, closed: g.closed, bad: false, missing: g.missing, missing2: null } : { slot: 1, closed: false, bad: false, missing: null, missing2: null }; run(true); }
  const cause = g => [g.closed ? 'Köprü kapanırsa' : '', g.missing ? nm(g.missing) + ' gelemezse' : ''].filter(Boolean).join(' ve ').replace(' ve ' + (g.missing ? nm(g.missing) : '\u0000'), ', ' + (g.missing ? nm(g.missing) : ''));

  function verdict() {
    let h, p;
    const ad = s.people.filter(x => x.alone);
    if (!plan) { h = s.people.length ? 'Önce bir buluşma noktası işaretle.' : 'Önce aileni gir.'; p = 'Aşağıda, Yerler bölümünde “burada buluşulabilir” kutusunu seç.'; }
    else if (!ad.length) { h = 'Kimse yola çıkamıyor.'; p = 'Listede tek başına yürüyebilen en az bir yetişkin olmalı.'; }
    else if (gaps.length) {
      const g = [...gaps].sort((a, b) => !!a.missing - !!b.missing || B.SLOTS[b.slot].hours - B.SLOTS[a.slot].hours)[0], same = gaps.filter(x => x.slot === g.slot && x.closed === g.closed && x.missing === g.missing), who = list([...new Set(same.map(x => nm(x.dep)))]);
      const c = cause(g); h = (c ? c + ', ' : '') + who + ' için gelen yok.'; p = B.SLOTS[g.slot].name + ' böyle: haftanın 168 saatinin ' + B.SLOTS[g.slot].hours + ' saati.';
    } else if (!s.people.some(x => !x.alone)) { h = 'Herkes kendi yürüyor, alınacak kimse yok.'; p = 'Buluşma: ' + plan.main.name + '. Çocuk ya da yardıma ihtiyacı olan biri varsa listeye ekle.'; }
    else { h = 'Denenen her durumda herkesi alan biri var.'; p = 'Buluşma: ' + plan.main.name + '. Süreleri görmek için bir durum seçip oynat.'; }
    $('verdict').textContent = h; $('verdict-p').textContent = p;
  }

  function controls() {
    $('sample').hidden = !isSample;
    $('slots').replaceChildren(...B.SLOTS.map((x, i) => { const b = el('button', { type: 'button', onclick: () => { sc.slot = i; run(true); render(); $('slots').children[i].focus(); } }, x.name, el('small', {}, ['21.00–08.00', '08.00–21.00', '08.00–21.00'][i])); b.setAttribute('aria-pressed', i === sc.slot); return b; }));
    $('l-closed').hidden = !s.gate.on; $('closed').checked = sc.closed; $('bad').checked = sc.bad; $('bad').disabled = !plan; $('bad-t').textContent = (plan ? plan.main.name : 'Ana nokta') + ' kullanılamıyor';
    $('missing').replaceChildren(el('option', { value: '' }, 'Yok, herkes iyi'), ...s.people.filter(p => p.alone).map(p => el('option', { value: p.id }, p.name))); $('missing').value = sc.missing || '';
    const more = s.people.filter(p => p.alone && p.id !== sc.missing); $('l-missing2').hidden = !sc.missing || !more.length; $('missing2').replaceChildren(el('option', { value: '' }, 'Yok'), ...more.map(p => el('option', { value: p.id }, p.name))); $('missing2').value = sc.missing2 || '';
    $('scale').replaceChildren(...B.SCALES.map(k => el('option', { value: k }, k + ' km'))); $('scale').value = s.scale;
    document.querySelectorAll('.undo').forEach(b => { b.disabled = !undo.length; }); $('edit').setAttribute('aria-pressed', moving); $('edit').textContent = moving ? 'Taşımayı bitir' : 'Yerleri taşı'; $('edit-tip').hidden = !moving; $('t').disabled = $('play').disabled = !sim || !sim.t;
  }

  function status(p) {
    if (!B.place(s, p.at[sc.slot])) return ['Şehir dışında, haber bekliyor'];
    if (gone().includes(p.id)) return ['Haber yok'];
    const at = sim.start[p.id], lost = sim.stranded.some(x => x.dep === p.id); if (lost) return [at.name + ': bekliyor, gelen yok', true];
    const leg = sim.tracks[p.id].find(g => t >= g.t0 && t < g.t1); if (leg) return ['Yolda' + (leg.who.length > 1 ? ', yanında ' + list(leg.who.filter(i => i !== p.id).map(nm)) : '')];
    const e = sim.end[p.id]; if (t >= e.t - 1e-6) return [pn(e.place) + ': ' + B.dur(e.t) + ' sonra vardı'];
    const next = sim.tracks[p.id].find(g => g.t0 >= t); return [(t < B.START && p.alone ? 'Toparlanıyor' : next && next.t0 - t > 0 ? 'Bekliyor' : 'Yolda') + (sim.tracks[p.id][0] && t < sim.tracks[p.id][0].t0 ? ': ' + at.name : '')];
  }
  function clockText() { return sim ? (t < 2.5 ? 'Sarsıntı anı' : B.dur(t) + ' sonra') : ''; }

  function draw() {
    const m = $('map'), narrow = m.clientWidth < 520, k = narrow ? 1.4 : 1, out = []; m.setAttribute('viewBox', `0 0 ${W} ${H}`); m.classList.toggle('moving', moving); m.setAttribute('role', moving ? 'group' : 'img');
    const step = s.scale <= 5 ? 1 : s.scale <= 12 ? 2 : 5, kmPx = W / s.scale; for (let x = W / 2 % (step * kmPx); x < W; x += step * kmPx) out.push(sv('line', { class: 'grid', x1: x, x2: x, y1: 0, y2: H })); for (let y = H / 2 % (step * kmPx); y < H; y += step * kmPx) out.push(sv('line', { class: 'grid', x1: 0, x2: W, y1: y, y2: y }));
    if (s.gate.on) {
      const g = px(s.gate), w = 46; out.push(sv('path', { class: 'water', d: `M${g.x - w} -10C${g.x - w + 34} 150 ${g.x - w - 26} 260 ${g.x - w} ${g.y}S${g.x - w + 26} 600 ${g.x - w - 6} 710H${g.x + w - 6}C${g.x + w + 26} 600 ${g.x + w - 20} 440 ${g.x + w} ${g.y}S${g.x + w + 30} 150 ${g.x + w} -10Z` }));
      const bridge = sv('g', moving ? { tabindex: 0, role: 'button', 'aria-label': 'Köprü', 'data-id': 'gate' } : {}, sv('line', { class: 'road edge', x1: g.x - w - 16, x2: g.x + w + 16, y1: g.y, y2: g.y }), sv('line', { class: 'road', x1: g.x - w - 16, x2: g.x + w + 16, y1: g.y, y2: g.y })); if (sc.closed) bridge.append(sv('path', { class: 'shut', d: `M${g.x - 20} ${g.y - 20}l40 40m0-40l-40 40` })); out.push(bridge);
    }
    if (sim && !moving) for (const g of new Set(Object.values(sim.tracks).flat())) { if (g.t0 >= t) continue; const f = Math.min(1, (t - g.t0) / (g.t1 - g.t0)), a = px(g.a), b = px(g.b); out.push(sv('line', { class: 'trail', x1: a.x, y1: a.y, x2: a.x + (b.x - a.x) * f, y2: a.y + (b.y - a.y) * f })); }
    for (const p of s.places) {
      const q = px(p), off = plan && sc.bad && p.id === plan.main.id && !moving, g = sv('g', moving ? { tabindex: 0, role: 'button', 'aria-label': p.name, 'data-id': p.id } : {}, moving ? sv('circle', { cx: q.x, cy: q.y, r: 34 * k, fill: 'transparent' }) : '');
      if (p.meet) { const r = 21 * k; g.append(sv('rect', { class: 'meet' + (off ? ' off' : ''), x: q.x - r, y: q.y - r, width: 2 * r, height: 2 * r, rx: 5 }), sv('path', { class: 'arr', transform: `translate(${q.x} ${q.y}) scale(${k})`, d: 'M-15-15l9 9m-7 0h7v-7M15-15l-9 9m7 0H6v-7M-15 15l9-9m-7 0h7v7M15 15l-9-9m7 0H6v7' })); } else g.append(sv('circle', { class: 'pl', cx: q.x, cy: q.y, r: 9 * k }));
      const lab = sv('text', { x: Math.min(W - 60, Math.max(60, q.x)), y: q.y + (p.meet ? 45 : 34) * (narrow ? 1.5 : 1), class: p.meet ? 'lab-m' : '' }); lab.textContent = p.name; g.append(lab); out.push(g);
    }
    if (sim && !moving) {
      const near = []; for (const p of s.people) { if (!sim.start[p.id]) continue; const q = px(B.where(sim, p.id, t)); let c = near.find(n => Math.hypot(n.x - q.x, n.y - q.y) < 30); if (!c) near.push(c = { ...q, who: [] }); c.who.push(p); }
      for (const c of near) c.who.forEach((p, i) => {
        const n = c.who.length, r = 21 * k, cols = Math.min(n, 4), row = Math.floor(i / 4), x = Math.min(W - r - 6, Math.max(r + 6, c.x + (i % 4 - (cols - 1) / 2) * r * 1.85)), y = Math.max(r + 6, c.y - 27 * k - r - row * r * 1.9), lost = sim.stranded.some(z => z.dep === p.id);
        const g = sv('g', { class: 'who' + (p.alone ? '' : ' dep') + (lost ? ' lost' : '') + (gone().includes(p.id) ? ' gone' : '') }, lost ? sv('circle', { class: 'halo', cx: x, cy: y, r: r + 7 }) : '', sv('circle', { cx: x, cy: y, r })), tx = sv('text', { x, y: y + 7 * k }); tx.textContent = [...p.name].slice(0, 2).join(''); g.append(tx); out.push(g);
      });
    }
    const km = sv('text', { class: 'km', x: 16, y: H - 16 }); km.textContent = 'Kare kenarı ' + step + ' km'; out.push(km);
    const f = m.contains(document.activeElement) ? document.activeElement.dataset.id : null; m.replaceChildren($('map-t') || sv('title', { id: 'map-t' }), ...out); if (f) m.querySelector(`[data-id="${f}"]`)?.focus();
    $('t').max = sim ? Math.max(1, Math.ceil(sim.t)) : 1; $('t').value = Math.ceil(t); $('clock').textContent = clockText(); $('t').setAttribute('aria-valuetext', clockText());
    $('now').replaceChildren(...(sim ? s.people.map(p => { const [x, lost] = status(p); return el('li', { className: lost ? 'lost' : '' }, el('b', {}, p.name), el('span', {}, x)); }) : []));
  }

  function drawGaps() {
    const ad = s.people.filter(p => p.alone), n = B.SLOTS.reduce((a, _, i) => a + (1 + ad.filter(p => B.place(s, p.at[i])).length) * (s.gate.on ? 2 : 1), 0), items = [];
    $('tried').textContent = plan ? n + ' durum tek tek denendi: üç zaman dilimi' + (s.gate.on ? ', köprü açık ve kapalı' : '') + ', herkes sağlam ya da bir yetişkin eksik. Birden çok kişinin eksildiği durumlar aşağıdaki tabloda.' : '';
    const by = new Map(); for (const g of gaps) { const k = [g.slot, g.closed, g.missing].join(); if (!by.has(k)) by.set(k, { ...g, deps: [] }); by.get(k).deps.push(g); }
    for (const g of [...by.values()].sort((a, b) => !!a.missing - !!b.missing || B.SLOTS[b.slot].hours - B.SLOTS[a.slot].hours)) { const c = cause(g); items.push(el('li', { className: g.missing ? '' : 'hard' }, el('div', {}, el('b', {}, (c ? c + ', ' : '') + list(g.deps.map(d => nm(d.dep))) + ' için gelen yok'), el('span', {}, B.SLOTS[g.slot].name + '. ' + g.deps.map(d => nm(d.dep) + ': ' + pn(d.place)).join(', '))), el('button', { type: 'button', onclick: () => { sc = { slot: g.slot, closed: g.closed, bad: false, missing: g.missing, missing2: null }; run(true); render(); $('verdict').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } }, 'Haritada göster'))); }
    if (plan) {
      const note = (b, x) => items.push(el('li', {}, el('div', {}, el('b', {}, b), el('span', {}, x))));
      if (plan.farUsed && !plan.far) note('Karşı yakada buluşma noktası yok', 'Köprü kapanırsa orada kalanlar nereye gideceğini bilmez. O yakada bir nokta işaretle.');
      if (!plan.main2) note(plan.main.name + ' için yedek yok', 'Orada durulamazsa gidilecek ikinci bir nokta işaretle.'); if (plan.farUsed && plan.far && !plan.far2) note(plan.far.name + ' için yedek yok', 'Karşı yakada tek nokta var. İkinci bir nokta işaretle.');
    }
    if (plan && !items.length) items.push(el('li', {}, el('div', {}, el('b', {}, 'Kopan yer bulunamadı'), el('span', {}, 'Planı yılda bir kez birlikte yürüyerek deneyin; harita her sokağı bilmez.')))); $('gaps').replaceChildren(...items);
    const f = plan && ad.length ? B.suggest(s, plan, gaps) : null; $('fix').hidden = !f; if (f) { $('fix-t').textContent = 'En çok işe yarayan ekleme: “' + pn(f.place) + '” yakınında, günün her saati bulunabilen bir yetişkin. ' + f.was + ' açığın ' + (f.was - f.left) + ' tanesi kapanır. O kişi de gelemezse açık sürer; okul formuna iki kişi yazdır.'; $('fix-b').onclick = () => { change(() => { let n = 'Komşu', i = 2; while (s.people.some(p => p.name === n)) n = 'Komşu ' + i++; s.people.push({ id: 'yeni', name: n, speed: 4.5, alone: true, at: [f.place, f.place, f.place] }); }, true); $('verdict').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); say('Komşu eklendi, plan yeniden kuruldu. Geri al ile çıkarabilirsin.'); }; }
  }

  function drawStrength() {
    const deps = s.people.filter(p => !p.alone && p.at.some(Boolean)), ok = plan && deps.length && s.people.some(p => p.alone); $('strong').hidden = !ok; if (!ok) return;
    const ways = s.gate.on ? [[false, 'Köprü açık'], [true, 'Köprü kapalı']] : [[false, 'En az kaç kişi']], all = ways.map(([c]) => B.SLOTS.map((_, i) => B.strength(s, plan, i, c)));
    $('st-h').replaceChildren(el('tr', {}, el('th', { scope: 'col' }, 'Kim'), ...ways.map(w => el('th', { scope: 'col' }, w[1]))));
    $('st-b').replaceChildren(...deps.map(p => el('tr', {}, el('th', { scope: 'row' }, p.name), ...all.map(slots => { let w = null; slots.forEach((o, i) => { const x = o[p.id]; if (x && (!w || x.n < w.n || (x.n === w.n && B.SLOTS[i].hours > B.SLOTS[w.i].hours))) w = { ...x, i }; }); return el('td', { className: w.n ? '' : 'zero' }, el('b', {}, w.n ? w.n + ' kişi' : 'Gelen yok'), el('span', {}, B.SLOTS[w.i].name + (w.n ? ': ' + list(w.missing.map(nm)) : ''))); }))));
  }

  function drawCards() {
    $('print').hidden = framed || !plan; $('cards').replaceChildren(...(plan ? s.people.map(p => {
      const c = B.card(s, plan, p.id); return el('article', { className: 'card' }, el('h3', {}, p.name), el('div', {}, ...c.slots.flatMap(x => [el('h4', {}, B.SLOTS[x.slot].name + ' ', el('span', {}, x.at ? pn(x.at) : '')), el('ul', {}, ...x.lines.map(l => el('li', { className: /plan eksik/i.test(l) ? 'gap' : '' }, l)))]), ...c.foot.map((x, i) => el('p', { className: i ? 'foot next' : 'foot' }, x)), el('p', { className: 'blank' }, 'Şehir dışındaki haber kişimiz (elle yaz):'),
        el('p', { className: 'date' }, 'Kart tarihi: ' + new Date().toLocaleDateString('tr-TR') + '. Plan değişirse eskisini at.'),
        el('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(B.cardText(s, plan, p.id)); say(p.name + ' kartı kopyalandı.'); } catch { say('Tarayıcı kopyalamaya izin vermedi. Kartı seçip elle kopyala.'); } } }, 'Mesaj olarak kopyala')));
    }) : [el('p', { className: 'soft' }, 'Kartlar için en az bir kişi ve bir buluşma noktası gerekir.')]));
  }

  const SPEED = [[4.5, 'Olağan yürür'], [3.5, 'Biraz yavaş, okul çocuğu'], [2.5, 'Yavaş, küçük çocuk'], [2, 'Çok yavaş, yaşlı ya da tekerlekli']];
  const lab = (text, input) => el('label', {}, text, input);
  function drawForms() {
    const opts = v => { const x = el('select', {}, el('option', { value: '' }, 'Şehir dışında'), ...s.places.map(p => el('option', { value: p.id }, p.name))); x.value = v; return x; };
    $('people').replaceChildren(...s.people.map((p, i) => {
      const name = el('input', { type: 'text', id: 'p-n' + i, value: p.name, maxLength: 24, autocomplete: 'off', onchange: e => change(() => { p.name = e.target.value; }) }), speed = el('select', { id: 'p-s' + i, onchange: e => change(() => { p.speed = +e.target.value; }) }, ...SPEED.map(([v, x]) => el('option', { value: v }, x))); speed.value = SPEED.map(x => x[0]).reduce((a, b) => Math.abs(b - p.speed) < Math.abs(a - p.speed) ? b : a);
      const at = B.SLOTS.map((sl, j) => { const o = opts(p.at[j]); o.id = 'p-a' + i + j; o.onchange = e => change(() => { p.at[j] = e.target.value; }); return lab(sl.name, o); });
      return el('div', { className: 'row' }, lab('Ad', name), lab('Yürüyüş', speed), ...at, el('button', { type: 'button', className: 'rm', 'aria-label': p.name + ' kişisini sil', onclick: () => { sc.missing = sc.missing2 = null; change(() => { s.people.splice(i, 1); }); $('add-person').focus(); say(p.name + ' silindi. Geri al ile dönebilirsin.'); } }, 'Sil'), el('label', { className: 'ck' }, el('input', { type: 'checkbox', id: 'p-c' + i, checked: p.alone, onchange: e => change(() => { p.alone = e.target.checked; }) }), 'Tek başına yola çıkabilir ve başkasını alabilir'));
    })); $('add-person').disabled = s.people.length >= B.MAX.people;
    $('places').replaceChildren(...s.places.map((p, i) => {
      const err = el('p', { className: 'err', role: 'alert' }), coord = el('input', { type: 'text', id: 'y-g' + i, value: p.geo ? p.geo.lat + ', ' + p.geo.lon : '', placeholder: 'enlem, boylam', autocomplete: 'off', onchange: e => {
        const v = e.target.value.trim(); if (!v) { change(() => { delete p.geo; }); return; } const g = B.geo(v); if (!g) { err.textContent = 'Koordinat 41.0151, 28.9795 biçiminde olmalı.'; return; }
        const q = B.placeByGeo(s, p.id, g), need = Math.max(Math.abs(q.x) * 2, Math.abs(q.y) * 2 / B.RATIO), fit = B.SCALES.find(k => k >= Math.max(need * 1.08, s.scale)); if (!fit) { err.textContent = 'Bu yer öbür koordinatlı yerlere göre haritaya sığmıyor (en fazla ' + B.SCALES[B.SCALES.length - 1] + ' km genişlik).'; return; }
        change(() => { p.geo = g; p.x = q.x; p.y = q.y; s.scale = fit; }); say(q.first ? 'İlk koordinat alındı. Öbür yerlerin koordinatını da gir; uzaklıklar buna göre oturur.' : p.name + ' haritada yerine oturdu.'); } });
      return el('div', { className: 'row' }, lab('Ad', el('input', { type: 'text', id: 'y-n' + i, value: p.name, maxLength: 24, autocomplete: 'off', onchange: e => change(() => { p.name = e.target.value; }) })), lab('Koordinat (isteğe bağlı)', coord), el('label', { className: 'ck' }, el('input', { type: 'checkbox', id: 'y-m' + i, checked: p.meet, onchange: e => change(() => { p.meet = e.target.checked; }) }), 'Burada buluşulabilir'),
        el('button', { type: 'button', className: 'rm', 'aria-label': p.name + ' yerini sil', onclick: () => { const u = s.people.filter(x => x.at.includes(p.id)); if (u.length) { err.textContent = 'Önce şu kişiler için başka yer seç: ' + u.map(x => x.name).join(', ') + '.'; return; } change(() => { s.places.splice(i, 1); }); $('add-place').focus(); say(p.name + ' silindi. Geri al ile dönebilirsin.'); } }, 'Sil'), err);
    })); $('add-place').disabled = s.places.length >= B.MAX.places; $('gate').checked = s.gate.on;
    $('main').replaceChildren(el('option', { value: '' }, 'Araç seçsin' + (plan && !s.main ? ' (' + plan.main.name + ')' : '')), ...s.places.filter(p => p.meet).map(p => el('option', { value: p.id }, p.name))); $('main').value = s.main; $('detour').value = [1.2, 1.4, 1.8, 2.5].reduce((a, b) => Math.abs(b - s.detour) < Math.abs(a - s.detour) ? b : a);
  }
  function render() { stop(); const f = document.activeElement?.id; verdict(); controls(); draw(); drawGaps(); drawStrength(); drawCards(); drawForms(); if (f && document.activeElement?.id !== f) $(f)?.focus({ preventScroll: true }); }

  /* Oynatma */
  function stop() { cancelAnimationFrame(raf); raf = 0; $('play').textContent = 'Oynat'; }
  $('play').onclick = () => { if (raf) { stop(); return; } if (calm) { t = t >= sim.t - 1 ? 0 : Math.min(sim.t, t + sim.t / 6); draw(); return; } if (t >= sim.t - 1) t = 0; $('play').textContent = 'Durdur'; let last = performance.now(); const tick = now => { t = Math.min(sim.t, t + (now - last) / 9000 * sim.t); last = now; draw(); if (t < sim.t) raf = requestAnimationFrame(tick); else stop(); }; raf = requestAnimationFrame(tick); };
  $('t').oninput = e => { stop(); t = Math.min(sim.t, +e.target.value); draw(); };
  const again = () => { run(true); render(); };
  $('closed').onchange = e => { sc.closed = e.target.checked; again(); }; $('bad').onchange = e => { sc.bad = e.target.checked; again(); }; $('missing').onchange = e => { sc.missing = e.target.value || null; if (!sc.missing || sc.missing === sc.missing2) sc.missing2 = null; again(); }; $('missing2').onchange = e => { sc.missing2 = e.target.value || null; again(); };

  /* Haritada taşıma */
  const target = id => id === 'gate' ? s.gate : B.place(s, id), fit = (o, x, y) => { const hx = s.scale / 2 * .96, hy = s.scale * B.RATIO / 2 * .9; o.x = Math.min(hx, Math.max(-hx, x)); o.y = Math.min(hy, Math.max(-hy, y)); if (o.geo) delete o.geo; };
  let drag = null;
  $('edit').onclick = () => { moving = !moving; render(); };
  $('map').addEventListener('pointerdown', e => { const g = moving && e.target.closest('[data-id]'); if (!g) return; e.preventDefault(); drag = { id: g.dataset.id, before: JSON.stringify({ sample: isSample, plan: s }), on: false }; $('map').setPointerCapture(e.pointerId); });
  $('map').addEventListener('pointermove', e => { if (!drag) return; const r = $('map').getBoundingClientRect(), o = target(drag.id); drag.on = true; fit(o, ((e.clientX - r.left) / r.width - .5) * s.scale, ((e.clientY - r.top) / r.height - .5) * s.scale * B.RATIO); draw(); });
  const drop = () => { if (!drag) return; const d = drag; drag = null; if (!d.on) return; undo.push(d.before); isSample = false; store(); calc(); render(); };
  $('map').addEventListener('pointerup', drop); $('map').addEventListener('pointercancel', drop);
  $('map').addEventListener('keydown', e => { const g = moving && e.target.closest('[data-id]'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!g || !v) return; e.preventDefault(); const id = g.dataset.id, k = s.scale / 100; change(() => { const o = target(id); fit(o, o.x + v[0] * k, o.y + v[1] * k); }); $('map').querySelector(`[data-id="${id}"]`)?.focus(); });

  $('scale').onchange = e => { const k = +e.target.value, all = [...s.places, ...(s.gate.on ? [s.gate] : [])]; if (all.some(p => Math.abs(p.x) > k / 2 || Math.abs(p.y) > k * B.RATIO / 2)) { say('Bazı yerler ' + k + ' km genişliğe sığmıyor. Önce onları ortaya taşı.'); e.target.value = s.scale; return; } change(() => { s.scale = k; }); };
  $('gate').onchange = e => { change(() => { s.gate.on = e.target.checked; }); if (!s.gate.on) sc.closed = false; again(); }; $('main').onchange = e => change(() => { s.main = e.target.value; }); $('detour').onchange = e => change(() => { s.detour = +e.target.value; });
  $('add-person').onclick = () => { change(() => { s.people.push({ id: 'yeni', name: 'Kişi ' + (s.people.length + 1), speed: 4.5, alone: true, at: [0, 1, 2].map(() => s.places[0]?.id || '') }); }); $('p-n' + (s.people.length - 1)).select(); };
  $('add-place').onclick = () => { change(() => { const n = s.places.length; s.places.push({ id: 'yeni', name: 'Yer ' + (n + 1), x: (n % 5 - 2) * s.scale * .06, y: s.scale * .26, meet: false }); }); $('y-n' + (s.places.length - 1)).select(); say('Yeni yer haritanın altına kondu. Koordinatını yaz ya da “Yerleri taşı” ile sürükle.'); };
  const swap = (o, smp, m) => { change(() => { s = o; }, true); isSample = smp; store(); worst(); render(); say(m); };
  $('blank').onclick = () => { swap(B.clean({ scale: 5, detour: 1.4, gate: { on: false, x: 0, y: 0 }, main: '', places: [{ id: 'a', name: 'Ev', x: 0, y: 0 }, { id: 'b', name: 'Buluşma noktası', x: .8, y: -.5, meet: true }], people: [{ name: 'Ben', speed: 4.5, alone: true, at: ['a', 'a', 'a'] }] }), false, 'Boş plan hazır. Geri al ile örneğe dönebilirsin.'); $('h-fam').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $('demo').onclick = () => swap(B.sample(), true, 'Örnek aile açıldı. Geri al ile kendi planına dönebilirsin.');
  document.querySelectorAll('.undo').forEach(b => { b.onclick = () => { if (!undo.length) return; const o = JSON.parse(undo.pop()); s = B.clean(o.plan); isSample = o.sample; sc.missing = sc.missing2 = null; store(); calc(); render(); say('Geri alındı.'); }; });
  $('print').onclick = () => print();
  $('save').hidden = framed; $('save').onclick = () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' })), download: 'bulusma-plani.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  $('load').onclick = () => $('file').click(); $('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 100000) throw new Error('Dosya bir plan için çok büyük.'); let o; try { o = JSON.parse(await f.text()); } catch { throw new Error('Dosya okunamadı: bozuk ya da plan dosyası değil.'); } swap(B.clean(o), false, 'Plan açıldı. Geri al ile öncekine dönebilirsin.'); } catch (x) { say(x.message + ' Mevcut planın duruyor.'); } };
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && read()) { sc.missing = sc.missing2 = null; calc(); render(); say('Plan başka bir sekmede değişti, burası da güncellendi.'); } });
  new ResizeObserver(() => { if (!raf) draw(); }).observe($('plate'));

  if (!read()) { s = B.sample(); isSample = true; } calc(); worst(); render();
  if ('serviceWorker' in navigator && isSecureContext && location.protocol.startsWith('http') && !framed) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
