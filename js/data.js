/* данные мира: локации, материалы, ресурсы, политика */
var LOCS = [
  {
    id: "coast", name: "Морской берег", sub: "Тёплый юг, песок и прибой", art: "coast",
    tags: ["порт", "рыба", "штормы"],
    pros: ["Порт и торговля", "Мягкая зима", "Рыба и соль"],
    cons: ["Штормы бьют по стройке", "Мало свободной земли", "Соль ест камень"],
    meters: { trade: 92, food: 74, comfort: 82, defense: 36, eco: 62 },
    ground: { base: "#F3E2B8", alt: "#EAD3A2", edge: "#C9A671", road: "#D9C7A2", grass: "#8FD0A6", water: "#57C4DC", sky: ["#C9EFF7", "#F2FBFD"] },
    features: ["sea", "palms"], light: "warm"
  },
  {
    id: "valley", name: "Горная долина", sub: "Камни, руда и чистые реки", art: "valley",
    tags: ["руда", "река", "тесно"],
    pros: ["Камень и руда рядом", "Река и вода", "Защита горами"],
    cons: ["Мало пашни", "Дороги в обход", "Холодные ночи"],
    meters: { trade: 54, food: 58, comfort: 70, defense: 86, eco: 80 },
    ground: { base: "#BFD3B4", alt: "#AAC4A0", edge: "#8FA383", road: "#CFC3AE", grass: "#7FBB86", water: "#63C3D2", sky: ["#CFE7F0", "#F4FBFB"] },
    features: ["mountains"], light: "cool"
  },
  {
    id: "forest", name: "Лесная поляна", sub: "Сосны, грибы, тишина", art: "forest",
    tags: ["дерево", "грибы", "морозы"],
    pros: ["Дерево в избытке", "Чистый воздух", "Охота и грибы"],
    cons: ["Далеко от рынков", "Пожары летом", "Мало камня"],
    meters: { trade: 48, food: 80, comfort: 76, defense: 62, eco: 94 },
    ground: { base: "#9FCB94", alt: "#8BBD83", edge: "#6E9769", road: "#D6C8AC", grass: "#79B771", water: "#5FC0CE", sky: ["#D7EDE4", "#F6FBF4"] },
    features: ["forest"], light: "soft"
  },
  {
    id: "desert", name: "Пустынное плато", sub: "Солнце, ветер и караваны", art: "desert",
    tags: ["торговля", "солнце", "жара"],
    pros: ["Солнце и энергия", "Караванные пути", "Много места"],
    cons: ["Нет воды", "Жара днём", "Пыльные бури"],
    meters: { trade: 78, food: 34, comfort: 52, defense: 58, eco: 44 },
    ground: { base: "#F4D49B", alt: "#E9BF7C", edge: "#C99A57", road: "#E7CFA4", grass: "#C9C97A", water: "#5FC9CE", sky: ["#FFE3B8", "#FFF8EC"] },
    features: ["dunes"], light: "hot"
  },
  {
    id: "north", name: "Северный фьорд", sub: "Скалы, туман и рыбный промысел", art: "north",
    tags: ["рыба", "порт", "стужа"],
    pros: ["Глубокий порт", "Рыба круглый год", "Неприступные скалы"],
    cons: ["Долгая зима", "Мало солнца", "Дорогое отопление"],
    meters: { trade: 74, food: 68, comfort: 44, defense: 84, eco: 76 },
    ground: { base: "#DFE8E6", alt: "#CBD9D7", edge: "#9FB2B1", road: "#C9CFCB", grass: "#93B39C", water: "#4F9FB6", sky: ["#CBE0E8", "#F1F8F9"] },
    features: ["fjord", "pines"], light: "cold"
  },
  {
    id: "island", name: "Остров", sub: "Тёплое море со всех сторон", art: "island",
    tags: ["море", "солнце", "изоляция"],
    pros: ["Своя бухта", "Курортный климат", "Никто не подойдёт незаметно"],
    cons: ["Всё привозное", "Дорогая стройка", "Ураганы"],
    meters: { trade: 66, food: 64, comfort: 88, defense: 70, eco: 70 },
    ground: { base: "#F6E4BC", alt: "#EBD2A0", edge: "#C9A86F", road: "#DCC9A2", grass: "#7FCC9E", water: "#3FC2D8", sky: ["#BFEBF5", "#F3FCFD"] },
    features: ["island"], light: "warm"
  }
];

var MATS = [
  { id: "stone", name: "Камень", sub: "надёжно и на века",
    wall: "#E4D8C6", wall2: "#D3C4AE", roof: "#B9563F", trim: "#FFF6E6",
    tags: ["прочно", "дорого"] },
  { id: "wood", name: "Дерево", sub: "тепло и быстро",
    wall: "#E0AE79", wall2: "#CB9463", roof: "#8E5B3C", trim: "#FFF1DC",
    tags: ["дешево", "уютно"] },
  { id: "brick", name: "Кирпич", sub: "городской характер",
    wall: "#D98063", wall2: "#BE6448", roof: "#5E4A45", trim: "#FFEFE2",
    tags: ["стильно", "средне"] },
  { id: "glass", name: "Стекло", sub: "свет и современность",
    wall: "#A8D8E4", wall2: "#87C1D2", roof: "#4A6B7A", trim: "#FFFFFF",
    tags: ["красиво", "хрупко"] }
];

var RES = [
  { id: "money", name: "Казна", sub: "стройка и зарплаты", color: "#FFB302" },
  { id: "food", name: "Еда", sub: "поля, фермы, рынок", color: "#16C79A" },
  { id: "mat", name: "Материалы", sub: "камень, дерево, кирпич", color: "#C4623F" },
  { id: "energy", name: "Энергия", sub: "мельницы и генераторы", color: "#3A7DFF" },
  { id: "water", name: "Вода", sub: "колодцы и водопровод", color: "#39C0E0" },
  { id: "people", name: "Люди", sub: "жители и специалисты", color: "#8B5CF6" }
];

var POLS = [
  { id: "tax", name: "Налоги", opts: [
    { id: "low", name: "Низкие", note: "жители довольны, казна пустая", eff: { happy: 12, money: -8 } },
    { id: "mid", name: "Средние", note: "ровно и без сюрпризов", eff: { happy: 0, money: 4 } },
    { id: "high", name: "Высокие", note: "казна полна, народ ворчит", eff: { happy: -12, money: 16 } }
  ]},
  { id: "open", name: "Границы", opts: [
    { id: "open", name: "Открыты", note: "торговля и новые люди", eff: { trade: 14, safe: -8 } },
    { id: "calm", name: "По пропускам", note: "спокойный обмен", eff: { trade: 4, safe: 4 } },
    { id: "closed", name: "Закрыты", note: "тихо, но бедно", eff: { trade: -14, safe: 12 } }
  ]},
  { id: "eco", name: "Экология", opts: [
    { id: "green", name: "Парки и фильтры", note: "дорого, зато дышится", eff: { eco: 16, money: -8 } },
    { id: "norm", name: "Как получится", note: "баланс без фанатизма", eff: { eco: 2 } },
    { id: "factory", name: "Сначала заводы", note: "быстрый рост, серое небо", eff: { eco: -16, money: 12 } }
  ]},
  { id: "school", name: "Школа", opts: [
    { id: "big", name: "Большая школа", note: "учёные и мастера", eff: { edu: 16, money: -8 } },
    { id: "basic", name: "Одна на всех", note: "скромно, но есть", eff: { edu: 4 } },
    { id: "none", name: "Пока никак", note: "экономия сегодня", eff: { edu: -14, money: 8 } }
  ]}
];

var NAMES = ["Тихогорск", "Светлый", "Медовый", "Ветроград", "Камнеград", "Заря", "Ласточкино", "Сосновск", "Бриз", "Солнечный"];

var STORE_KEY = "ideal-city-v1";

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function byId(arr, id) { for (var i = 0; i < arr.length; i++) { if (arr[i].id === id) return arr[i]; } return arr[0]; }


/* ---------- качество земли по локациям (0..100) ---------- */
var QLOC = {
  coast:  { soil: 45, ore: 25, fish: 95, wood: 35, sun: 80, wind: 70, rock: 30, beauty: 85, water: 95, trade: 95, sea: 95 },
  valley: { soil: 40, ore: 95, fish: 55, wood: 60, sun: 55, wind: 45, rock: 95, beauty: 78, water: 90, trade: 45, sea: 0 },
  forest: { soil: 55, ore: 35, fish: 50, wood: 95, sun: 45, wind: 40, rock: 35, beauty: 90, water: 85, trade: 30, sea: 0 },
  desert: { soil: 15, ore: 60, fish: 5,  wood: 10, sun: 100, wind: 75, rock: 70, beauty: 55, water: 5, trade: 75, sea: 0 },
  north:  { soil: 30, ore: 70, fish: 90, wood: 55, sun: 25, wind: 90, rock: 85, beauty: 82, water: 80, trade: 70, sea: 90 },
  island: { soil: 50, ore: 20, fish: 85, wood: 30, sun: 90, wind: 60, rock: 25, beauty: 95, water: 90, trade: 50, sea: 90 }
};

/* ---------- лавка: бизнесы на участке ---------- */
var SHOP = [
  { id: "field",    name: "Поле",                 need: "soil",   needName: "плодородная почва", cost: 60,  built: 8,  out: { food: 9 },            desc: "Пшеница, овощи и корм для скота.",        bad: "На камне и песке родит плохо: еды мало, деньги уходят на полив и привоз." },
  { id: "mine",     name: "Рудник",               need: "ore",    needName: "залежи руды",       cost: 120, built: 20, out: { mat: 7, money: 3 },   desc: "Металл и камень для стройки.",           bad: "Где нет руды — только пустая порода и убытки." },
  { id: "fishery",  name: "Рыболовный промысел",  need: "fish",   needName: "рыбные места",      cost: 90,  built: 10, out: { food: 7, money: 4 },   desc: "Свежая рыба на рынок и на стол.",        bad: "Без воды и рыбы сети остаются сухими." },
  { id: "sawmill",  name: "Лесопилка",            need: "wood",   needName: "лес",               cost: 80,  built: 8,  out: { mat: 6, money: 2 },   desc: "Брус, доски и мебель.",                  bad: "В степи и пустыне пилить нечего." },
  { id: "apiary",   name: "Пасека",               need: "beauty", needName: "цветущие луга",     cost: 70,  built: 6,  out: { food: 3, money: 5 },   desc: "Мёд, воск и травяные сборы.",            bad: "На голой земле пчёлы не живут." },
  { id: "vineyard", name: "Виноградник",          need: "sun",    needName: "много солнца",      cost: 100, built: 10, out: { money: 8, food: 2 },   desc: "Вино и изюм — дорогой товар.",           bad: "В холодном климате ягода не вызревает." },
  { id: "quarry",   name: "Каменоломня",          need: "rock",   needName: "скалы",             cost: 110, built: 18, out: { mat: 8 },              desc: "Блоки для стен и дорог.",                bad: "На песке и в лесу камня под ногами нет." },
  { id: "solar",    name: "Солнечная станция",    need: "sun",    needName: "солнечные дни",     cost: 140, built: 22, out: { energy: 9 },           desc: "Чистая энергия для города.",             bad: "В тумане и на севере панели почти не работают." },
  { id: "windmill", name: "Ветряк",               need: "wind",   needName: "ветра",             cost: 100, built: 14, out: { energy: 7 },           desc: "Мельница и генератор в одном.",          bad: "В закрытой долине лопасти стоят." },
  { id: "waterw",   name: "Водокачка",            need: "water",  needName: "вода",              cost: 90,  built: 12, out: { water: 9 },            desc: "Колодцы, насосы, водопровод.",           bad: "В пустыне качать нечего — только привозная вода." },
  { id: "market",   name: "Рынок",                need: "trade",  needName: "торговые пути",     cost: 110, built: 12, out: { money: 9 },            desc: "Лавки, склады и приезжие купцы.",        bad: "В глуши купцы не доедут — прилавки пустуют." },
  { id: "resort",   name: "Гостевые домики",      need: "beauty", needName: "красивые виды",     cost: 150, built: 16, out: { money: 7, people: 1 }, desc: "Отдыхающие и сувениры.",                 bad: "У промзоны туристы не задерживаются." },
  { id: "port",     name: "Порт",                 need: "sea",    needName: "выход к морю",      cost: 160, built: 22, out: { money: 10, mat: 3 },  desc: "Корабли, грузы, рыбацкие лодки.",        bad: "Без моря порт — просто сарай с лодками." }
];

/* ---------- что можно построить в городе ---------- */
var BUILD = [
  { id: "house",     name: "Жилой дом",   cost: 40,  mat: 6,  eff: { people: 5 },              desc: "Новые жители и рабочие руки." },
  { id: "road",      name: "Дорога",      cost: 30,  mat: 8,  eff: { trade: 5 },               desc: "Быстрее подвоз и торговля." },
  { id: "well",      name: "Колодец",     cost: 50,  mat: 6,  eff: { water: 5 },               desc: "Вода в каждом дворе." },
  { id: "park",      name: "Парк",        cost: 70,  mat: 5,  eff: { happy: 6, eco: 6 },       desc: "Деревья, скамейки, воздух." },
  { id: "tavern",    name: "Таверна",     cost: 80,  mat: 8,  eff: { happy: 5, money: 4 },     desc: "Слухи, песни и выручка." },
  { id: "workshop",  name: "Мастерская",  cost: 90,  mat: 10, eff: { mat: 4, money: 2 },       desc: "Инструменты и ремонт." },
  { id: "wall",      name: "Стена",       cost: 120, mat: 20, eff: { defense: 10 },            desc: "Спокойный сон горожан." },
  { id: "school",    name: "Школа",       cost: 160, mat: 25, eff: { edu: 8 },                 desc: "Грамотные мастера и врачи." },
  { id: "hospital",  name: "Больница",    cost: 180, mat: 25, eff: { health: 8 },              desc: "Меньше болезней, больше людей." },
  { id: "townhall",  name: "Ратуша",      cost: 200, mat: 30, eff: { happy: 6, money: 2 },     desc: "Сердце управления городом.", once: true },
  { id: "lighthouse",name: "Маяк",        cost: 130, mat: 15, eff: { trade: 6, defense: 3 },   desc: "Корабли видят берег ночью.", need: "sea" },
  { id: "garden",    name: "Сад",         cost: 60,  mat: 3,  eff: { eco: 8, happy: 2 },       desc: "Тихий уголок для прогулок." }
];

/* ---------- действия с городом ---------- */
var ACTS = [
  { id: "fest",   name: "Праздник",        cost: 60,  eff: { happy: 15 },              desc: "Музыка, ярмарка, фейерверк — настроение вверх." },
  { id: "clean",  name: "Уборка и ремонт", cost: 40,  eff: { eco: 8, health: 5 },      desc: "Починить мосты, вывезти мусор." },
  { id: "study",  name: "Совет старейшин", cost: 0,   eff: { edu: 3, happy: 2 },       desc: "Бесплатно: собраться и решить проблемы." },
  { id: "expand", name: "Расширить город", cost: 150, eff: {},                          desc: "Новые участки под стройку." }
];

function qualityOf(item, locId) {
  var q = (QLOC[locId] || {})[item.need];
  if (q === undefined || q === null) q = 50;
  return q;
}
function gradeOf(q) {
  if (q >= 80) return { k: "great", t: "идеально" };
  if (q >= 55) return { k: "ok",    t: "нормально" };
  if (q >= 30) return { k: "bad",   t: "слабо" };
  return { k: "awful", t: "почти никак" };
}
function outputOf(item, locId) {
  var q = qualityOf(item, locId);
  var m = 0.2 + (q / 100) * 1.05;
  var out = {};
  for (var k in item.out) out[k] = Math.round(item.out[k] * m * 10) / 10;
  return out;
}
