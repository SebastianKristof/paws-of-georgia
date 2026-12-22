// Lightweight routing and domain smoke tests without browser dependencies.
const vm = require('node:vm'),
  fs = require('node:fs'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const root = path.join(__dirname, '..'),
  html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const nodes = new Map(),
  memory = new Map(),
  events = {};
function element() {
  return {
    value: '',
    hidden: false,
    innerHTML: '',
    textContent: '',
    style: {},
    dataset: {},
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    addEventListener(type, fn) {
      this[type] = fn;
    },
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return null;
    },
    setAttribute() {},
    removeAttribute() {},
    focus() {},
    reset() {},
  };
}
for (const m of html.matchAll(/\bid="([^"]+)"/g)) nodes.set('#' + m[1], element());
const sections = [...html.matchAll(/data-pages="([^"]+)"/g)].map(m => ({
  ...element(),
  dataset: { pages: m[1] },
}));
nodes.get('#care-dog').value = 'luna';
nodes.get('#care-type').value = 'photo';
const document = {
  querySelector: s => nodes.get(s) || null,
  querySelectorAll: s => (s === '[data-pages]' ? sections : []),
  addEventListener: (t, f) => {
    events[t] ??= [];
    events[t].push(f);
  },
  body: { style: {} },
  documentElement: {},
  createTreeWalker: () => ({ nextNode: () => null }),
};
let current = new URL('https://test.example/');
const location = {
  get href() {
    return current.href;
  },
  get pathname() {
    return current.pathname;
  },
  get search() {
    return current.search;
  },
  get origin() {
    return current.origin;
  },
};
const ctx = vm.createContext({
  document,
  location,
  history: {
    replaceState(a, b, u) {
      current = new URL(u, current.origin);
    },
    pushState(a, b, u) {
      current = new URL(u, current.origin);
    },
  },
  window: { scrollTo() {}, addEventListener() {} },
  localStorage: {
    getItem: k => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v),
    removeItem: k => memory.delete(k),
  },
  URL,
  URLSearchParams,
  console,
  setTimeout: () => 0,
  clearTimeout: () => {},
  NodeFilter: { SHOW_TEXT: 4 },
});
for (const name of [
  'demo-store',
  'lang-ka',
  'lang-ru',
  'i18n',
  'demo-data',
  'catalog',
  'impact',
  'badges',
  'router',
])
  vm.runInContext(fs.readFileSync(path.join(root, 'assets', name + '.js'), 'utf8'), ctx, {
    filename: name + '.js',
  });
const run = s => vm.runInContext(s, ctx);
assert.equal(run('PawsAuth.current()'), null);
run("navigate('/members/badges')");
assert.equal(location.pathname, '/members');
assert.equal(new URL(location.href).searchParams.get('next'), '/members/badges');
assert.equal(run('currentBadges().length'), 0);
run("navigate('/members/impact')");
assert.equal(location.pathname, '/members');
assert.equal(new URL(location.href).searchParams.get('next'), '/members/impact');
assert.equal(run("entriesFor('luna','supporters').some(e=>e.visibility==='supporters')"), false);
run("navigate('/dogs/luna?view=supporters')");
assert.match(nodes.get('#dog-detail-content').innerHTML, /Members-only updates/);
run("PawsAuth.signIn('donor');navigate('/members/impact')");
assert.equal(location.pathname, '/members/impact');
assert.equal(run('myRecords().length'), 3);
run("navigate('/members/badges')");
assert.equal(location.pathname, '/members/badges');
assert.match(nodes.get('#badge-list').innerHTML, /20 kg of dog food/);
assert.match(nodes.get('#badge-list').innerHTML, /2 safe nights for Luna/);
assert.match(nodes.get('#badge-list').innerHTML, /DEMO/);
assert.equal(run("badgePublicUrl(badgeById('foster-luna'))"), 'https://test.example/dogs/luna');
assert.equal(run("achievementsFor({id:'other',role:'donor'},records,careEvents).length"), 0);
assert.equal(
  run(
    "achievementsFor({id:'other',role:'donor'},[{donorId:'other',stage:0,amount:26,units:1,need:'food',dog:'pooled'}],[]).length",
  ),
  0,
);
assert.equal(run("canSeeSupporter('luna')"), true);
assert.equal(run("canSeeSupporter('milo')"), false);
assert.equal(
  run("localPhoto('https://images.pexels.com/photos/9513912/pexels-photo-9513912.jpeg?w=720')"),
  '/assets/photos/luna.webp',
);
assert.equal(run("localPhoto('/assets/photos/milo.jpg')"), '/assets/photos/milo.webp');
assert.equal(
  run("localPhoto('data:image/jpeg;base64,AAAA')"),
  'data:image/jpeg;base64,AAAA',
  'Uploaded photos stay as they are',
);
assert.equal(run("safePhoto('/assets/photos/luna.webp')"), true);
assert.equal(run("safePhoto('https://example.com/photo.jpg')"), false);
run("navigate('/dogs/milo?view=supporters')");
assert.match(nodes.get('#dog-detail-content').innerHTML, /Members-only updates/);
run("add('foster','milo');confirmPledge()");
assert.equal(run('myRecords().length'), 4);
assert.equal(run("canSeeSupporter('milo')"), true);
assert.ok(run("currentBadges().some(b=>b.id==='foster-milo')"));
run("navigate('/members/caregiver')");
assert.equal(location.pathname, '/members');
run("PawsAuth.signIn('caregiver');navigate('/members/caregiver?dog=milo')");
assert.equal(location.pathname, '/members/caregiver');
assert.equal(nodes.get('#care-dog').value, 'milo');
const before = run('currentBadges().length');
run("publishEvent(eventSpec('milo','photo','Settled in','supporters'))");
assert.equal(run('currentBadges().length'), before);
assert.equal(
  run(
    "achievementsFor({id:'c',role:'caregiver'},[],[{createdBy:'c',dog:'luna',type:'photo',visibility:'supporters',note:'PRIVATE'}]).length",
  ),
  0,
);
assert.equal(
  run(
    "achievementsFor({id:'c',role:'caregiver'},[],[{createdBy:'c',dog:'luna',type:'photo',visibility:'public',note:'SECRET NOTE'}])[0].headline",
  ),
  'I shared care updates for 1 dog',
);
assert.throws(
  () =>
    run(
      "publishEvent(eventSpec('luna','spent','Invoice','supporters','demo-luna-bed',0,0,[],20,'ABC'))",
    ),
  /Only the coordinator/,
);
run(
  "PawsAuth.signIn('coordinator');navigate('/members/caregiver?dog=luna&allocation=demo-luna-bed')",
);
assert.equal(nodes.get('#care-type').value, 'spent');
run(
  "publishEvent(eventSpec('luna','spent','Invoice','supporters','demo-luna-bed',0,0,[],20,'ABC'))",
);
assert.equal(run("recordById('demo-luna-bed').stage"), 2);
run(
  "publishEvent(eventSpec('luna','verified','Placement confirmed','supporters','demo-luna-bed'))",
);
assert.equal(run("recordById('demo-luna-bed').stage"), 3);
assert.ok(run("currentBadges().some(b=>b.id==='coordinator')"));
run("navigate('/members/badges')");
assert.doesNotMatch(nodes.get('#badge-list').innerHTML, /ABC|Placement confirmed/);
assert.equal(run("spentOf(recordById('demo-luna-bed'))"), 20);
run("PawsAuth.signIn('donor');navigate('/members/impact')");
assert.match(nodes.get('#my-updates').innerHTML, /Settled in/);
run("openAllocation('demo-luna-bed')");
assert.match(nodes.get('#dialog-body').innerHTML, /ABC/);
run("PawsAuth.signOut();navigate('/dogs/milo?view=supporters')");
assert.doesNotMatch(nodes.get('#dog-detail-content').innerHTML, /Settled in/);
assert.equal(sections.filter(s => !s.hidden).length, 1);
assert.equal(nodes.get('#badge-list').innerHTML, '');
// Languages: English by default, remembered when changed, with caregiver notes untouched.
assert.equal(document.documentElement.lang, 'en');
run("setLanguage('ru');PawsAuth.signIn('donor');navigate('/members/badges')");
assert.equal(document.documentElement.lang, 'ru');
assert.equal(memory.get('pog-language'), '"ru"');
assert.match(document.title, /^Мои значки/);
assert.match(nodes.get('#badge-list').innerHTML, /2 безопасные ночи \(Луна\)/);
assert.deepEqual(
  [1, 3, 5, 11, 21].map(n => run(`tr('{n} unit|{n} units', { n: ${n} })`)),
  ['1 единица', '3 единицы', '5 единиц', '11 единиц', '21 единица'],
);
run("navigate('/members/impact')");
assert.match(nodes.get('#my-updates').innerHTML, /Settled in</);
run("openAllocation('demo-luna-bed')");
assert.match(nodes.get('#dialog-body').innerHTML, /Расход записан · Одна безопасная ночь/);
run("setLanguage('ka');navigate('/dogs/luna')");
assert.match(nodes.get('#dog-detail-content').innerHTML, /ლუნა: გზა სახლისკენ/);
assert.match(nodes.get('#dog-detail-content').innerHTML, /19 დეკ\. 2026/);
run("setLanguage('unknown')");
assert.equal(document.documentElement.lang, 'en');
assert.match(nodes.get('#dog-detail-content').innerHTML, /Luna’s journey/);
assert.equal(run("tr('{n} unit|{n} units', { n: 1 })"), '1 unit');
run('PawsAuth.signOut()');
// Dog filters follow the demo milestones and donations, and the address keeps the choice.
run("resetDemo();navigate('/dogs')");
const matching = name => run("dogsMatching('" + name + "').join()");
assert.equal(matching('all'), 'luna,milo,sunny');
assert.equal(matching('sponsor'), 'milo,sunny');
assert.equal(matching('foster'), 'luna');
assert.equal(matching('future'), 'sunny');
assert.equal(matching('adopted'), '');
assert.equal(run('currentDogFilter()'), 'all');
run("navigate('/dogs?status=foster')");
assert.equal(run('currentDogFilter()'), 'foster');
assert.equal(nodes.get('#dog-filter-status').textContent, 'Showing 1 of 3 dogs');
run("navigate('/dogs?status=adopted')");
assert.equal(nodes.get('#dog-filter-status').textContent, 'No dogs match this filter right now.');
run("navigate('/dogs?status=constructor')");
assert.equal(run('currentDogFilter()'), 'all');
run("PawsAuth.signIn('donor');add('foster','milo');confirmPledge()");
assert.equal(matching('sponsor'), 'sunny');
run("PawsAuth.signIn('caregiver');publishEvent(eventSpec('milo','milestone','Moved in','public','',2))");
assert.equal(matching('foster'), 'luna,milo');
run('PawsAuth.signOut()');
// A name built into JavaScript is not a dog.
assert.equal(run("routeFor('/dogs/constructor').page"), 'notfound');
// A donation or basket change saved by another tab is kept, not overwritten.
run("resetDemo();PawsAuth.signIn('donor')");
const stored = JSON.parse(memory.get('pog-impact-v2'));
stored.records.push({ ...stored.records[0], id: 'other-tab', sample: false, units: 2, amount: 52 });
memory.set('pog-impact-v2', JSON.stringify(stored));
run("add('exam');confirmPledge()");
const savedIds = JSON.parse(memory.get('pog-impact-v2')).records.map(r => r.id);
assert.ok(savedIds.includes('other-tab'), 'Donation from another tab was lost');
assert.equal(savedIds.length, 5);
assert.equal(run('pledge.food + pledge.exam'), 3);
run("add('exam')");
memory.set('pog-cart', '{"food":1}');
run('confirmPledge()');
assert.equal(run('records.length'), 5, 'A basket changed in another tab must be shown first');
run('confirmPledge()');
assert.equal(run('records.length'), 6);
// When storage is full, either the donation is saved and the basket emptied, or neither.
run("add('exam')");
const setItem = ctx.localStorage.setItem;
ctx.localStorage.setItem = (key, value) => {
  if (key === 'pog-impact-v2') throw new Error('Storage is full');
  setItem(key, value);
};
run('confirmPledge()');
ctx.localStorage.setItem = setItem;
assert.equal(run('records.length'), 6);
assert.equal(memory.get('pog-cart'), '{"exam":1}');
run('confirmPledge()');
assert.equal(run('records.length'), 7);
assert.equal(memory.get('pog-cart'), '{}');
run('resetDemo();PawsAuth.signOut()');
// Values rendered into the page are escaped, so injected markup stays inert text.
const payload = '<img src=x onerror=alert(1)>';
run(
  'fame.volunteers.rows.push([' +
    JSON.stringify(payload) +
    ",'x','y']);fameTab='volunteers';renderFame()",
);
assert.doesNotMatch(nodes.get('#fame-list').innerHTML, /<img/);
assert.match(nodes.get('#fame-list').innerHTML, /&lt;img src=x/);
run('needs[0].name=' + JSON.stringify(payload) + ";filter='all';renderNeeds()");
assert.doesNotMatch(nodes.get('#need-list').innerHTML, /<img/);
run('dogConfig.luna.bio=' + JSON.stringify(payload) + ";navigate('/dogs/luna')");
assert.doesNotMatch(nodes.get('#dog-detail-content').innerHTML, /<img src=x/);
console.log(
  'Demo smoke tests passed: routing, access roles, sponsor timeline, allocation, expense, verification, shareable badges, languages, dog filters and HTML escaping.',
);
