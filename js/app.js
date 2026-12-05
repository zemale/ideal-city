/* логика приложения: главный экран, мастер, город */
var S = { cities: [], scr: "home", wiz: null, tab: "shop" };
var $ = function (id) { return document.getElementById(id); };
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
  });
}
function uid() { return "c" + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100); }
function find(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
function money(n) { n = Math.round(n); return n.toLocaleString("ru-RU"); }
function plotKey(x, y) { return x + "," + y; }
function hasPlot(city, x, y) { for (var i = 0; i < city.plots.length; i++) if (city.plots[i].x === x && city.plots[i].y === y) return true; return false; }

function load() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    var o = JSON.parse(raw);
    if (o && o.cities && o.cities.length) { S.cities = o.cities; S.scr = "home"; }
  } catch (e) {}
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ cities: S.cities })); } catch (e) {}
}

function demoPlots(seed) {
  var base = [
    [3,3,"townhall",2],[1,2,"house",2],[5,2,"house",2],[2,5,"house",1],[4,5,"house",2],
    [1,4,"market",1],[5,4,"park",1],[2,1,"tavern",1],[3,6,"workshop",1],[1,6,"field",1],[6,1,"windmill",1]
  ];
  var out = [];
  for (var i = 0; i < base.length; i++) out.push({ x: base[i][0], y: base[i][1], t: base[i][2], lvl: base[i][3] });
  return out;
}
function startPlots() {
  return [
    { x: 3, y: 3, t: "house", lvl: 2 },
    { x: 2, y: 2, t: "house", lvl: 1 },
    { x: 4, y: 2, t: "house", lvl: 1 },
    { x: 2, y: 4, t: "house", lvl: 1 },
    { x: 4, y: 4, t: "road", lvl: 1 }
  ];
}
function emptyCity(loc, mat, name) {
  return { id: uid(), name: name || "", loc: loc, mat: mat, plots: [], res: {}, stats: {}, day: 1, log: [] };
}

function freeSpot(city) {
  var best = null, bestD = 99;
  for (var x = 0; x < 7; x++) for (var y = 0; y < 7; y++) {
    if (hasPlot(city, x, y)) continue;
    var d = Math.abs(x - 3) + Math.abs(y - 3);
    if (d < bestD) { bestD = d; best = { x: x, y: y }; }
  }
  return best;
}

/* ---------- главный экран ---------- */
function renderHome() {
  var demo = emptyCity("coast", "wood", "");
  demo.plots = demoPlots(1);
  var cards = "";
  for (var i = 0; i < S.cities.length; i++) {
    var c = S.cities[i];
    var loc = byId(LOCS, c.loc), mat = byId(MATS, c.mat);
    cards += '<button class="city-card" data-act="open" data-id="' + c.id + '">' +
      '<div class="thumb">' + IsoCity.render(c, { seed: i + 2 }) + '</div>' +
      '<div class="body"><h3>' + esc(c.name) + '</h3>' +
      '<div class="meta">' + esc(loc.name) + ' · ' + esc(mat.name) + ' · день ' + c.day + '</div>' +
      '<div class="mini-stats">' +
        '<div>казна<b>' + money(c.res.money || 0) + '</b></div>' +
        '<div>жители<b>' + money(c.res.people || 0) + '</b></div>' +
        '<div>настрой<b>' + Math.round(c.stats.happy || 50) + '</b></div>' +
      '</div></div></button>';
  }

  var html = '<section class="hero">' +
    '<div class="hero-copy">' +
      '<span class="eyebrow">градостроительный симулятор</span>' +
      '<h1>Построй город, в котором <em>хочется жить</em></h1>' +
      '<p class="lede">Выбери место на карте, задай название и материал домов, распредели ресурсы и реши, по каким правилам будет жить город. Каждое решение меняет и цифры, и сам вид улиц.</p>' +
      '<div class="hero-actions">' +
        '<button class="btn btn-primary btn-lg" data-act="new">Основать город</button>' +
        '<button class="btn btn-ghost btn-lg" data-act="scrollCities">Мои города</button>' +
      '</div>' +
      '<div class="hero-note">6 локаций · 13 бизнесов в лавке · 12 построек · всё сохраняется в браузере</div>' +
    '</div>' +
    '<div class="hero-art">' + IsoCity.render(demo, { seed: 1 }) +
      '<span class="badge">так выглядит город у моря</span></div>' +
  '</section>' +

  '<section class="wrap" id="citiesBlock">' +
    '<div class="section-head"><div><h2>Мои города</h2><p class="sec-sub">Каждый живёт по своим правилам и своему материалу.</p></div>' +
    '<button class="btn btn-ghost" data-act="new">+ Новый город</button></div>' +
    '<div class="grid-cards">' + cards +
      '<button class="city-card new" data-act="new"><span class="plus">+</span>Основать новый город<span class="new-sub">место, имя, материал, ресурсы</span></button>' +
    '</div>' +
  '</section>';

  if (!S.cities.length) {
    html = html.replace('<div class="section-head"><div><h2>Мои города</h2>', '<div class="section-head"><div><h2>Мои города</h2>');
  }
  $("screen").innerHTML = html;
}

/* ---------- мастер ---------- */
var STEPS = ["Место", "Название", "Материал", "Ресурсы", "Политика"];
function startWizard() {
  S.wiz = {
    step: 0, loc: "coast", name: "", mat: "wood",
    pts: { money: 20, food: 20, mat: 20, energy: 20, water: 20, people: 20 },
    budget: 60,
    pol: { tax: "mid", open: "calm", eco: "norm", school: "basic" }
  };
  S.scr = "wiz";
  renderWizard();
}

function wizPreviewCity() {
  var w = S.wiz;
  var c = emptyCity(w.loc, w.mat, w.name || "Ваш город");
  c.plots = demoPlots(1);
  return c;
}

function renderWizard() {
  var w = S.wiz;
  var step = w.step;
  var body = "";

  if (step === 0) {
    body = '<div class="loc-grid">';
    for (var i = 0; i < LOCS.length; i++) {
      var l = LOCS[i];
      body += '<button class="loc-card' + (w.loc === l.id ? " on" : "") + '" data-act="loc" data-id="' + l.id + '">' +
        '<div class="loc-art">' + IsoCity.render({ loc: l.id, mat: w.mat, name: l.name, plots: demoPlots(2).slice(0,4) }, { seed: i + 11 }) + '</div>' +
        '<div class="loc-body"><h3>' + l.name + '</h3><p>' + l.sub + '</p>' +
        '<div class="tags">' + l.tags.map(function (t) { return '<span>' + t + '</span>'; }).join("") + '</div>' +
        '<div class="pc"><div class="pros">' + l.pros.map(function (t) { return '<i>+</i> ' + t; }).join("<br>") + '</div>' +
        '<div class="cons">' + l.cons.map(function (t) { return '<i>−</i> ' + t; }).join("<br>") + '</div></div>' +
        '<div class="meters">' + meter("Торговля", l.meters.trade) + meter("Еда", l.meters.food) + meter("Уют", l.meters.comfort) + meter("Защита", l.meters.defense) + '</div>' +
        '</div></button>';
    }
    body += '</div>';
  }

  if (step === 1) {
    var sug = "";
    for (var s = 0; s < NAMES.length; s++) sug += '<button class="sug" data-act="suggest" data-id="' + s + '">' + NAMES[s] + '</button>';
    body = '<div class="name-step">' +
      '<label class="lbl" for="cityName">Название города</label>' +
      '<input id="cityName" class="input" maxlength="24" placeholder="Например, Тихогорск" value="' + esc(w.name) + '">' +
      '<p class="hint">До 24 символов. Можно придумать своё — или взять подсказку.</p>' +
      '<div class="suggest">' + sug + '</div>' +
      '<div class="name-preview"><div class="np-label">На вывеске</div><div class="np-value">' + esc(w.name || "Безымянный город") + '</div></div>' +
    '</div>';
  }

  if (step === 2) {
    body = '<div class="mat-grid">';
    for (var m = 0; m < MATS.length; m++) {
      var mt = MATS[m];
      body += '<button class="mat-card' + (w.mat === mt.id ? " on" : "") + '" data-act="mat" data-id="' + mt.id + '">' +
        '<div class="swatch"><i style="background:' + mt.wall + '"></i><i style="background:' + mt.wall2 + '"></i><i style="background:' + mt.roof + '"></i></div>' +
        '<h3>' + mt.name + '</h3><p>' + mt.sub + '</p>' +
        '<div class="tags">' + mt.tags.map(function (t) { return '<span>' + t + '</span>'; }).join("") + '</div>' +
        '</button>';
    }
    body += '</div><p class="hint">Материал задаёт цвет стен и крыш: камень — светлый с терракотой, дерево — медовый, кирпич — рыжий, стекло — голубой.</p>';
  }

  if (step === 3) {
    body = '<div class="res-wrap"><div class="res-list">';
    for (var r = 0; r < RES.length; r++) {
      var rr = RES[r];
      var v = w.pts[rr.id];
      body += '<div class="res-row"><span class="dot" style="background:' + rr.color + '"></span>' +
        '<div class="res-name"><b>' + rr.name + '</b><small>' + rr.sub + '</small></div>' +
        '<div class="stepper"><button data-act="pt" data-id="' + rr.id + '" data-val="-5"' + (v <= 10 ? " disabled" : "") + '>−</button>' +
        '<span>' + v + '</span>' +
        '<button data-act="pt" data-id="' + rr.id + '" data-val="5"' + (w.budget <= 0 ? " disabled" : "") + '>+</button></div></div>';
    }
    var rows = '<div><span>Казна</span><b>' + money(120 + w.pts.money * 12) + '</b></div>' +
      '<div><span>Еда</span><b>' + Math.round(w.pts.food * 1.5) + '</b></div>' +
      '<div><span>Материалы</span><b>' + Math.round(w.pts.mat * 1.5) + '</b></div>' +
      '<div><span>Энергия</span><b>' + w.pts.energy + '</b></div>' +
      '<div><span>Вода</span><b>' + w.pts.water + '</b></div>' +
      '<div><span>Люди</span><b>' + Math.round(w.pts.people * 1.2) + '</b></div>';
    body += '</div><div class="budget"><div class="bnum">' + w.budget + '</div><div class="blbl">свободных баллов</div>' +
      '<div class="bnote">хватит на ' + (6 + w.budget) + ' улучшений</div>' +
      '<div class="bsum">' + rows + '</div>' +
      '<p>Это будет стартовый запас города. Дальше казна растёт с налогов каждый день.</p></div></div>';
  }

  if (step === 4) {
    body = '<div class="pol-grid">';
    for (var p = 0; p < POLS.length; p++) {
      var g = POLS[p];
      body += '<div class="pol-group"><h3>' + g.name + '</h3>';
      for (var o = 0; o < g.opts.length; o++) {
        var op = g.opts[o];
        body += '<button class="opt' + (w.pol[g.id] === op.id ? " on" : "") + '" data-act="pol" data-gid="' + g.id + '" data-oid="' + op.id + '">' +
          '<b>' + op.name + '</b><small>' + op.note + '</small></button>';
      }
      body += '</div>';
    }
    body += '</div>';
  }

  var pct = Math.round((step + 1) / STEPS.length * 100);
  var dots = "";
  for (var d = 0; d < STEPS.length; d++) {
    dots += '<span class="stepdot' + (d === step ? " on" : (d < step ? " done" : "")) + '"><b>' + (d + 1) + '</b>' + STEPS[d] + '</span>';
  }
  var wc = wizPreviewCity();
  var html = '<div class="wiz">' +
    '<div class="wiz-head"><span class="eyebrow">мастер основания</span><h1>' + (step === 0 ? "Где встанет город?" : step === 1 ? "Как его назовём?" : step === 2 ? "Из чего строим?" : step === 3 ? "На что хватит денег?" : "По каким правилам жить?") + '</h1>' +
    '<p>' + (step === 0 ? "Место определяет, что здесь растёт и чем город будет богат. Идеального нет — у каждого свои плюсы и минусы." :
      step === 1 ? "Имя появится на ратуше и в списке городов." :
      step === 2 ? "Материал виден на каждом доме — и в цене стройки тоже." :
      step === 3 ? "Эти запасы станут стартовыми. Их не хватит на всё — придётся выбирать." :
      "Политика меняет настроение горожан, казну и скорость роста.") + '</p></div>' +
    '<div class="steps">' + dots + '</div>' +
    '<div class="wiz-body"><div class="wiz-main">' + body + '</div>' +
      '<aside class="wiz-side"><div class="side-label">Превью города</div><div class="side-art">' + IsoCity.render(wc, { seed: 5 }) + '</div>' +
      '<div class="side-loc"><b>' + byId(LOCS, w.loc).name + '</b><span>' + byId(MATS, w.mat).name + '</span></div>' +
      '<div class="side-note">' + (step === 0 ? "Цвет земли и света зависит от места." : step === 2 ? "Стены и крыши перекрасились под материал." : "Дома и земля меняются вместе с решениями.") + '</div>' +
      '</aside></div>' +
    '<div class="wiz-nav">' +
      '<button class="btn btn-ghost" data-act="back"' + (step === 0 ? " disabled" : "") + '>Назад</button>' +
      '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      (step < STEPS.length - 1
        ? '<button class="btn btn-primary" data-act="next"' + (step === 1 && !w.name.trim() ? "" : "") + '>Дальше</button>'
        : '<button class="btn btn-dark" data-act="found">Основать город</button>') +
    '</div></div>';
  $("screen").innerHTML = html;
  var inp = $("cityName");
  if (inp) {
    inp.focus();
    inp.addEventListener("input", function () { S.wiz.name = inp.value; });
  }
}

function meter(label, v) {
  return '<div class="meter"><span>' + label + '</span><i><b style="width:' + v + '%"></b></i></div>';
}

/* ---------- город ---------- */
var RESNAME = { money: "казны", food: "еды", mat: "материалов", energy: "энергии", water: "воды", people: "жителей" };
var STATNAME = { happy: "настроение", trade: "торговля", eco: "экология", edu: "образование", health: "здоровье", safe: "безопасность", defense: "защита" };
function outText(o) {
  var parts = [];
  for (var k in o) if (o[k]) parts.push((o[k] > 0 ? "+" : "") + (Math.round(o[k] * 10) / 10) + " " + (RESNAME[k] || k));
  return parts.join(", ") || "—";
}
function effText(eff) {
  var parts = [];
  for (var k in eff) if (eff[k]) {
    var n = RESNAME[k] || STATNAME[k] || k;
    parts.push((eff[k] > 0 ? "+" : "") + eff[k] + " " + n);
  }
  return parts.join(", ");
}
function polOpt(city, gid) {
  for (var i = 0; i < POLS.length; i++) if (POLS[i].id === gid) return byId(POLS[i].opts, city.pol[gid]);
  return { id: "", eff: {} };
}
function slotsOf(city) { return 12 + (city.expand || 0) * 4; }
function usedSlots(city) { return city.plots.length; }
function stat(city, k) { return Math.round(city.stats[k] || 0); }
function cityLog(city, txt) {
  city.log.unshift({ d: city.day, t: txt });
  if (city.log.length > 40) city.log.length = 40;
}
function pay(city, money, mat) {
  if ((city.res.money || 0) < money) return "Не хватает казны: нужно " + money + ".";
  if ((city.res.mat || 0) < mat) return "Не хватает материалов: нужно " + mat + ".";
  city.res.money -= money; city.res.mat -= mat;
  return null;
}
function addPlot(city, t) {
  var spot = freeSpot(city);
  if (!spot) return false;
  city.plots.push({ x: spot.x, y: spot.y, t: t, lvl: 1 });
  return true;
}

function renderCity() {
  var city = find(S.cities, S.cur);
  if (!city) { S.scr = "home"; renderHome(); return; }
  var loc = byId(LOCS, city.loc), mat = byId(MATS, city.mat);
  var maxSlots = slotsOf(city), used = usedSlots(city);
  var tabs = [["shop", "Лавка"], ["build", "Стройка"], ["act", "Действия"], ["log", "Хроника"]];
  var tabHtml = "";
  for (var i = 0; i < tabs.length; i++) {
    tabHtml += '<button class="tabbtn' + (S.tab === tabs[i][0] ? " on" : "") + '" data-act="tab" data-id="' + tabs[i][0] + '">' + tabs[i][1] + '</button>';
  }

  var panel = "";
  if (S.tab === "shop") {
    panel = '<p class="panel-note">Доход зависит от земли. <b>' + loc.name + '</b>: ' + loc.tags.join(", ") + '.</p>' +
      (used >= maxSlots ? '<div class="slot-alert"><b>Участки заняты: ' + used + ' из ' + maxSlots + '.</b> Новый бизнес ставить некуда — сначала расширь город.<button class="btn btn-dark btn-sm" data-act="act" data-id="expand"' + (city.res.money >= 150 ? "" : " disabled") + '>Расширить +4 · 150 казны</button></div>' : '') +
      '<div class="cards">';
    for (var s = 0; s < SHOP.length; s++) {
      var it = SHOP[s];
      if (it.need === "sea" && !loc.features.sea) { /* всё равно показываем, но помечаем */ }
      var q = qualityOf(it, city.loc), g = gradeOf(q);
      var out = outputOf(it, city.loc);
      var noSlot = used >= maxSlots, noMoney = city.res.money < it.cost;
      var can = !noSlot && !noMoney;
      var why = noSlot ? "нет свободных участков" : (noMoney ? "не хватает " + Math.ceil(it.cost - city.res.money) + " казны" : "");
      panel += '<div class="bcard ' + g.k + '">' +
        '<div class="bc-top"><b>' + it.name + '</b><span class="grade ' + g.k + '">' + g.t + '</span></div>' +
        '<p class="bc-desc">' + it.desc + '</p>' +
        '<div class="bc-out">' + outText(out) + '<span class="q">качество земли ' + q + '</span></div>' +
        '<p class="bc-bad">' + (g.k === "great" || g.k === "ok" ? it.bad : it.bad) + '</p>' +
        '<div class="bc-foot"><span class="price">' + it.cost + ' казны' + (why ? ' · <b class="no">' + why + '</b>' : '') + '</span>' +
        '<button class="btn btn-primary btn-sm" data-act="buy" data-id="' + it.id + '"' + (can ? "" : " disabled") + '>Купить</button></div>' +
      '</div>';
    }
    panel += '</div>';
  }
  if (S.tab === "build") {
    panel = '<p class="panel-note">Постройки меняют жизнь города: жителей, уют, защиту. Свободно участков: <b>' + (maxSlots - used) + '</b>.</p><div class="cards">';
    for (var b = 0; b < BUILD.length; b++) {
      var bi = BUILD[b];
      var has = false;
      for (var pi = 0; pi < city.plots.length; pi++) if (city.plots[pi].t === bi.id) has = true;
      var bNoSlot = used >= maxSlots, bNoMoney = city.res.money < bi.cost, bNoMat = city.res.mat < bi.mat;
      var canB = !bNoSlot && !bNoMoney && !bNoMat && !(bi.once && has);
      var bWhy = bNoSlot ? "нет свободных участков" : (bNoMoney ? "не хватает " + Math.ceil(bi.cost - city.res.money) + " казны" : (bNoMat ? "не хватает " + (bi.mat - city.res.mat) + " мат." : ""));
      panel += '<div class="bcard plain">' +
        '<div class="bc-top"><b>' + bi.name + '</b>' + (bi.once && has ? '<span class="grade ok">построено</span>' : '') + '</div>' +
        '<p class="bc-desc">' + bi.desc + '</p>' +
        '<div class="bc-out">' + effText(bi.eff) + '</div>' +
        '<div class="bc-foot"><span class="price">' + bi.cost + ' казны · ' + bi.mat + ' мат.' + (bWhy ? ' · <b class="no">' + bWhy + '</b>' : '') + '</span>' +
        '<button class="btn btn-ghost btn-sm" data-act="build" data-id="' + bi.id + '"' + (canB ? "" : " disabled") + '>Построить</button></div>' +
      '</div>';
    }
    panel += '</div>';
  }
  if (S.tab === "act") {
    panel = '<p class="panel-note">Разовые решения. Они не строят домов, но меняют настроение и порядок.</p><div class="cards">';
    for (var a = 0; a < ACTS.length; a++) {
      var ac = ACTS[a];
      var canA = city.res.money >= ac.cost;
      panel += '<div class="bcard plain">' +
        '<div class="bc-top"><b>' + ac.name + '</b><span class="grade ok">' + (ac.cost ? ac.cost + " казны" : "бесплатно") + '</span></div>' +
        '<p class="bc-desc">' + ac.desc + '</p>' +
        '<div class="bc-out">' + (ac.id === "expand" ? "+4 участка под стройку" : effText(ac.eff)) + '</div>' +
        '<div class="bc-foot"><span class="price"></span><button class="btn btn-dark btn-sm" data-act="act" data-id="' + ac.id + '"' + (canA ? "" : " disabled") + '>Сделать</button></div>' +
      '</div>';
    }
    panel += '</div>';
  }
  if (S.tab === "log") {
    panel = '<p class="panel-note">Что происходило в городе.</p><div class="loglist">';
    if (!city.log.length) panel += '<div class="logrow">Пока тихо. Нажми «Следующий день».</div>';
    for (var l = 0; l < city.log.length; l++) {
      panel += '<div class="logrow"><b>день ' + city.log[l].d + '</b><span>' + esc(city.log[l].t) + '</span></div>';
    }
    panel += '</div>';
  }

  var html = '<div class="city">' +
    '<div class="city-top">' +
      '<button class="btn btn-ghost btn-sm" data-act="home">← Все города</button>' +
      '<div class="city-title"><h1>' + esc(city.name) + '</h1><div class="meta">' + loc.name + ' · ' + mat.name + ' · день ' + city.day + '</div></div>' +
      '<div class="city-top-right"><button class="btn btn-dark" data-act="day">Следующий день →</button></div>' +
    '</div>' +
    '<div class="statbar">' +
      '<div class="stat money"><span>Казна</span><b>' + money(city.res.money) + '</b></div>' +
      '<div class="stat food"><span>Еда</span><b>' + money(city.res.food) + '</b></div>' +
      '<div class="stat mat"><span>Материалы</span><b>' + money(city.res.mat) + '</b></div>' +
      '<div class="stat energy"><span>Энергия</span><b>' + money(city.res.energy) + '</b></div>' +
      '<div class="stat water"><span>Вода</span><b>' + money(city.res.water) + '</b></div>' +
      '<div class="stat people"><span>Жители</span><b>' + money(city.res.people) + '</b></div>' +
      '<div class="stat happy"><span>Настроение</span><b>' + stat(city, "happy") + '</b><i><b style="width:' + stat(city, "happy") + '%"></b></i></div>' +
    '</div>' +
    '<div class="city-grid">' +
      '<div class="city-view">' +
        '<div class="view-art">' + IsoCity.render(city, { seed: 3 }) + '</div>' +
        '<div class="view-foot">' +
          '<div class="vf-item"><span>Экология</span><b>' + stat(city, "eco") + '</b></div>' +
          '<div class="vf-item"><span>Торговля</span><b>' + stat(city, "trade") + '</b></div>' +
          '<div class="vf-item"><span>Образование</span><b>' + stat(city, "edu") + '</b></div>' +
          '<div class="vf-item"><span>Защита</span><b>' + stat(city, "safe") + '</b></div>' +
          '<div class="vf-item"><span>Участки</span><b>' + used + ' / ' + maxSlots + '</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="city-side">' +
        '<div class="tabs">' + tabHtml + '</div>' +
        '<div class="panel">' + panel + '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
  $("screen").innerHTML = html;
}

function openCity(id) { S.cur = id; S.scr = "city"; S.tab = "shop"; renderCity(); }

/* ---------- экономика ---------- */
function nextDay(city) {
  var inc = { money: 0, food: 0, mat: 0, energy: 0, water: 0, people: 0 };
  var bus = 0, bld = 0;
  for (var i = 0; i < city.plots.length; i++) {
    var p = city.plots[i];
    var s = find(SHOP, p.t);
    if (s) { bus++; var o = outputOf(s, city.loc); for (var k in o) inc[k] += o[k]; continue; }
    if (find(BUILD, p.t)) bld++;
  }
  var tax = polOpt(city, "tax");
  var rate = tax.id === "low" ? 0.30 : tax.id === "high" ? 0.95 : 0.62;
  var taxes = Math.round(city.res.people * rate) + bus * 2;
  for (var g = 0; g < POLS.length; g++) {
    var op = find(POLS[g].opts, city.pol[POLS[g].id]);
    if (op && op.eff.money) taxes += Math.round(op.eff.money * 0.8);
  }
  taxes = Math.max(0, taxes);
  inc.money += taxes;
  var upkeep = bus * 3 + bld * 1 + Math.round(city.res.people * 0.25);
  var eat = Math.round(city.res.people * 0.13);
  inc.money -= upkeep;
  inc.food -= eat;

  var before = { money: city.res.money, food: city.res.food };
  for (var r in inc) {
    var v = (city.res[r] || 0) + inc[r];
    city.res[r] = Math.max(0, Math.round(v * 10) / 10);
  }
  var happy = city.stats.happy || 50;
  happy += (city.res.food <= 0 ? -4 : 0) + (stat(city, "eco") > 60 ? 1 : 0) - (stat(city, "eco") < 35 ? 2 : 0);
  happy += Math.round((50 - happy) * 0.06);
  city.stats.happy = Math.max(0, Math.min(100, happy));
  if (city.stats.happy > 62 && city.res.food > 5) {
    var grow = Math.max(1, Math.round(city.res.people * 0.02));
    city.res.people += grow;
  }
  city.day++;
  var line = "Налоги: +" + taxes + ", содержание: −" + upkeep + ", еда: " + (inc.food >= 0 ? "+" : "") + Math.round(inc.food) + ". В казне " + money(city.res.money) + ".";
  if (!bus && !bld) line = "Пока ничего не построено: город живёт на стартовые запасы.";
  cityLog(city, line);
  if (city.stats.happy < 35) cityLog(city, "Жители недовольны. Налоги или экология просят внимания.");
  if (city.res.food <= 0) cityLog(city, "Еда закончилась. Нужны поле, рыбный промысел или пасека.");
}

/* ---------- действия ---------- */
function doBuy(id) {
  var city = find(S.cities, S.cur); var it = find(SHOP, id);
  if (!city || !it) return;
  if (usedSlots(city) >= slotsOf(city)) return flash("Свободных участков нет. Расширь город в «Действиях».");
  var err = pay(city, it.cost, 0);
  if (err) return flash(err);
  if (!addPlot(city, it.id)) return flash("Не нашлось места под постройку.");
  cityLog(city, "Куплено: " + it.name + ". " + outText(outputOf(it, city.loc)) + " в день.");
  save(); renderCity();
}
function doBuild(id) {
  var city = find(S.cities, S.cur); var bi = find(BUILD, id);
  if (!city || !bi) return;
  if (usedSlots(city) >= slotsOf(city)) return flash("Свободных участков нет. Расширь город в «Действиях».");
  var err = pay(city, bi.cost, bi.mat);
  if (err) return flash(err);
  if (!addPlot(city, bi.id)) return flash("Не нашлось места под постройку.");
  for (var k in bi.eff) {
    if (RESNAME[k] && k !== "people") city.res[k] = (city.res[k] || 0) + bi.eff[k];
    else if (k === "people") city.res.people += bi.eff.people;
    else city.stats[k] = Math.min(100, (city.stats[k] || 50) + bi.eff[k]);
  }
  if (bi.id === "house") city.stats.happy = Math.min(100, (city.stats.happy || 50) + 2);
  cityLog(city, "Построено: " + bi.name + ".");
  save(); renderCity();
}
function doAct(id) {
  var city = find(S.cities, S.cur); var ac = find(ACTS, id);
  if (!city || !ac) return;
  if (id === "expand") {
    if (usedSlots(city) < slotsOf(city)) return flash("Свободные участки ещё есть — сначала застрой их.");
    var errE = pay(city, ac.cost, 0);
    if (errE) return flash(errE);
    city.expand = (city.expand || 0) + 1;
    cityLog(city, "Город расширен: +4 участка.");
    save(); return renderCity();
  }
  var err = pay(city, ac.cost, 0);
  if (err) return flash(err);
  for (var k in ac.eff) {
    if (k === "people") city.res.people += ac.eff.people;
    else city.stats[k] = Math.min(100, (city.stats[k] || 50) + ac.eff[k]);
  }
  cityLog(city, ac.name + ": " + effText(ac.eff) + ".");
  save(); renderCity();
}
function flash(msg) {
  var el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg; el.classList.add("on");
  clearTimeout(flash._t);
  flash._t = setTimeout(function () { el.classList.remove("on"); }, 2600);
}

/* ---------- основание города ---------- */
function foundCity() {
  var w = S.wiz;
  if (!w.name.trim()) { flash("Сначала придумай название."); return; }
  var c = emptyCity(w.loc, w.mat, w.name.trim());
  c.res = {
    money: Math.round(120 + w.pts.money * 12),
    food: Math.round(w.pts.food * 1.5),
    mat: Math.round(w.pts.mat * 1.5),
    energy: w.pts.energy,
    water: w.pts.water,
    people: Math.round(w.pts.people * 1.2)
  };
  c.stats = { happy: 58, trade: 38, eco: 50, edu: 38, health: 50, safe: 42 };
  c.pol = {}; for (var k in w.pol) c.pol[k] = w.pol[k];
  for (var g = 0; g < POLS.length; g++) {
    var op = find(POLS[g].opts, w.pol[POLS[g].id]);
    if (!op) continue;
    for (var e in op.eff) {
      if (e === "money") continue;
      if (RESNAME[e]) c.res[e] = Math.max(0, (c.res[e] || 0) + op.eff[e]);
      else c.stats[e] = Math.max(0, Math.min(100, (c.stats[e] || 50) + op.eff[e]));
    }
  }
  // стартовые постройки
  var starter = ["townhall", "house", "house", "road"];
  var spots = [[3,3],[2,2],[4,3],[3,4]];
  for (var i = 0; i < starter.length; i++) c.plots.push({ x: spots[i][0], y: spots[i][1], t: starter[i], lvl: 1 });
  c.expand = 0;
  cityLog(c, "Город основан. " + byId(LOCS, w.loc).name + ", материал — " + byId(MATS, w.mat).name.toLowerCase() + ".");
  S.cities.push(c); S.cur = c.id; S.tab = "shop"; S.scr = "city"; save(); renderCity();
}

function render() {
  if (S.scr === "wiz" && S.wiz) return renderWizard();
  if (S.scr === "city" && S.cur) return renderCity();
  return renderHome();
}

/* ---------- клики ---------- */
document.addEventListener("click", function (ev) {
  var el = ev.target;
  while (el && el !== document.body && !el.getAttribute("data-act")) el = el.parentNode;
  if (!el || el === document.body) return;
  var act = el.getAttribute("data-act");
  var id = el.getAttribute("data-id");
  if (act === "new") { startWizard(); return; }
  if (act === "open") { openCity(id); return; }
  if (act === "home") { S.scr = "home"; renderHome(); return; }
  if (act === "scrollCities") { var b = document.getElementById("citiesBlock"); if (b) b.scrollIntoView({ behavior: "smooth" }); return; }
  if (act === "tab") { S.tab = id; renderCity(); return; }
  if (act === "buy") { doBuy(id); return; }
  if (act === "build") { doBuild(id); return; }
  if (act === "act") { doAct(id); return; }
  if (act === "day") { var c = find(S.cities, S.cur); if (c) { nextDay(c); save(); renderCity(); } return; }
  /* дальше — только мастер основания */
  if (!S.wiz) return;
  if (act === "loc") { S.wiz.loc = id; renderWizard(); return; }
  if (act === "mat") { S.wiz.mat = id; renderWizard(); return; }
  if (act === "suggest") { S.wiz.name = NAMES[Number(id)]; renderWizard(); return; }
  if (act === "pt") {
    var val = Number(el.getAttribute("data-val"));
    var cur = S.wiz.pts[id];
    if (val > 0 && S.wiz.budget <= 0) return;
    if (val < 0 && cur <= 10) return;
    S.wiz.pts[id] = cur + val;
    S.wiz.budget -= val;
    renderWizard(); return;
  }
  if (act === "pol") { S.wiz.pol[el.getAttribute("data-gid")] = el.getAttribute("data-oid"); renderWizard(); return; }
  if (act === "back") { if (S.wiz.step > 0) S.wiz.step--; renderWizard(); return; }
  if (act === "next") { if (S.wiz.step < STEPS.length - 1) S.wiz.step++; renderWizard(); return; }
  if (act === "found") { foundCity(); return; }
});

/* ---------- старт ---------- */
load();
render();

/* ---------- чипы городов и шапка ---------- */
function renderChips() {
  var box = document.getElementById("cityChips");
  if (!box) return;
  var h = "";
  for (var i = 0; i < S.cities.length; i++) {
    var c = S.cities[i];
    h += '<button class="chip' + (S.scr === "city" && S.cur === c.id ? " active" : "") + '" data-act="open" data-id="' + c.id + '"><i></i>' + esc(c.name) + '</button>';
  }
  if (!S.cities.length) h = '<span class="chip" style="border-style:dashed;color:#818CA6">пока ни одного города</span>';
  box.innerHTML = h;
}
var _render = render;
render = function () { _render(); renderChips(); };

var nb = document.getElementById("newCityBtn");
if (nb) nb.addEventListener("click", function () { startWizard(); });
var bh = document.getElementById("brandHome");
if (bh) bh.addEventListener("click", function (e) { e.preventDefault(); S.scr = "home"; renderHome(); renderChips(); });
renderChips();

/* ---------- демо-режим (?demo=home | ?demo=city) ---------- */
(function () {
  var q = location.search || "";
  if (q.indexOf("demo") < 0) return;
  if (q.indexOf("wiz") >= 0) {
    startWizard(); S.wiz.loc = "valley"; S.wiz.mat = "wood";
    var sm = q.match(/step=(\d)/);
    S.wiz.step = sm ? Math.min(4, parseInt(sm[1], 10)) : 0;
    renderWizard(); return;
  }
  if (q.indexOf("city") < 0) return;
  var w = { loc: "coast", mat: "stone", name: "Бриз", pts: { money: 6, food: 3, mat: 5, energy: 2, water: 2, people: 6 }, pol: { tax: "mid", open: "open", eco: "green", school: "basic" } };
  S.wiz = w;
  foundCity();
  var c = find(S.cities, S.cur);
  if (!c) return;
  c.plots = demoPlots(1);
  c.res = { money: 480, food: 260, mat: 140, energy: 64, water: 58, people: 42 };
  c.stats = { happy: 74, eco: 71, trade: 58, edu: 52, health: 61, safe: 46 };
  for (var i = 0; i < 6; i++) nextDay(c);
  c.stats.safe = 46;
  save(); S.tab = "shop"; renderCity(); renderChips();
})();
