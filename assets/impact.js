/* Scoped donations, evidence, caregiver timeline and donor dashboard. */
const copyData = x => JSON.parse(JSON.stringify(x));
// Browsers that used the demo before photos moved into this repo still have the old
// Pexels addresses in saved updates; point those at the local copies.
const localPhoto = p => {
  const id = /^https:\/\/images\.pexels\.com\/photos\/(\d+)\//.exec(p)?.[1];
  const dog = { 9513912: 'luna', 16252668: 'milo', 11683908: 'sunny' }[id];
  return dog ? dogConfig[dog].photo : p;
};
let records = copyData(seedRecords),
  careEvents = copyData(seedEvents);
const saved = PawsStore.read('pog-impact-v2', null);
if (saved && Array.isArray(saved.records) && Array.isArray(saved.events)) {
  records = saved.records.map(r => ({ ...r, donorId: r.donorId || 'demo-donor-alex' }));
  careEvents = saved.events.map(e =>
    Array.isArray(e.photos) ? { ...e, photos: e.photos.map(localPhoto) } : e,
  );
}
let impactFilter = 'all',
  dogView = 'public',
  openedDog = null;
const recordById = id => records.find(r => r.id === id);
const needById = id => needs.find(n => n.id === id);
const dogLabel = id => dogConfig[id]?.name || 'Collective needs';
const spentOf = r =>
  Math.max(0, Math.min(r.amount, Number(r.spentAmount ?? (r.stage >= 2 ? r.amount : 0)) || 0));
const money = n =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const stageName = r => stages[Math.max(0, Math.min(3, r.stage))] || 'Allocated';
const dateText = at => {
  const d = new Date(at);
  return Number.isNaN(d.valueOf())
    ? ''
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
const idOf = () =>
  globalThis.crypto?.randomUUID?.() ||
  'demo-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const safePhoto = p =>
  typeof p === 'string' &&
  /^(data:image\/jpeg;base64,|\/assets\/photos\/[a-z]+\.jpg$)/.test(p);
const savedImpact = (r, e) => PawsStore.write('pog-impact-v2', { records: r, events: e });
const myRecords = () =>
  PawsAuth.has('donor') ? records.filter(r => r.donorId === PawsAuth.current().id) : [];
const canSeeSupporter = id =>
  PawsAuth.has('caregiver', 'coordinator') || myRecords().some(r => r.dog === id);
function photosHtml(photos = []) {
  return photos.filter(safePhoto).length
    ? '<div class="event-photos">' +
        photos
          .filter(safePhoto)
          .map(p => '<img loading="lazy" src="' + esc(p) + '" alt="Demo care update photo">')
          .join('') +
        '</div>'
    : '';
}
function entriesFor(id, mode = 'public') {
  return careEvents
    .filter(
      e =>
        e.dog === id &&
        ((mode === 'supporters' && canSeeSupporter(id)) || e.visibility === 'public'),
    )
    .sort((a, b) => new Date(b.at) - new Date(a.at));
}
function eventHtml(e) {
  return (
    '<article class="event"><div class="event-title"><span>' +
    esc(e.title) +
    '</span>' +
    (e.visibility === 'supporters'
      ? '<span class="tag private">Supporters</span>'
      : '<span class="tag">Public</span>') +
    '</div><div class="event-meta">' +
    esc(dateText(e.at)) +
    (e.sample ? ' · Example' : ' · Local demo update') +
    '</div><p>' +
    esc(e.note || '') +
    '</p>' +
    (e.expenseAmount
      ? '<div class="event-meta">Expense: ' +
        money(e.expenseAmount) +
        (e.reference ? ' · ' + esc(e.reference) : '') +
        '</div>'
      : '') +
    photosHtml(e.photos) +
    '</article>'
  );
}
function stageOfDog(id) {
  const d = dogConfig[id];
  if (!d) return 0;
  return Math.min(
    5,
    Math.max(
      d.baseStage,
      ...careEvents
        .filter(e => e.dog === id && e.type === 'milestone' && Number.isInteger(e.milestone))
        .map(e => e.milestone),
    ),
  );
}
function stageBar(r) {
  return (
    '<div class="stagebar" aria-label="Current status: ' +
    esc(stageName(r)) +
    '">' +
    stages
      .map(
        (s, i) =>
          '<span class="' +
          (i === r.stage ? 'current' : i < r.stage ? 'reached' : '') +
          '">' +
          (i < r.stage ? '✓ ' : '') +
          esc(s) +
          '</span>',
      )
      .join('') +
    '</div>'
  );
}
function dogFunded(dog, need) {
  return records
    .filter(r => r.dog === dog && r.need === need)
    .reduce((t, r) => t + Math.max(0, r.units || 0), 0);
}
function cartKey(dog, need) {
  return dog === 'pooled' ? need : dog + '|' + need;
}
function cartRows() {
  return Object.entries(cart)
    .map(([key, quantity]) => {
      const [a, b] = String(key).split('|');
      const dog = b ? a : 'pooled',
        need = b || a;
      return { key, dog, need, n: needById(need), units: count(cart, key) };
    })
    .filter(r => r.n && r.units && (r.dog === 'pooled' || dogConfig[r.dog]));
}
function cartSum() {
  return cartRows().reduce((t, r) => t + r.units * r.n.usd, 0);
}
function cartNeedCount(id) {
  return cartRows()
    .filter(r => r.need === id)
    .reduce((t, r) => t + r.units, 0);
}
function availableUnits(dog, id) {
  const n = needById(id);
  if (!n) return 0;
  let remaining = n.target - n.done - count(pledge, id) - cartNeedCount(id);
  if (dog !== 'pooled') {
    const target = dogConfig[dog]?.needs[id] || 0;
    remaining = Math.min(remaining, target - dogFunded(dog, id) - count(cart, cartKey(dog, id)));
  }
  return Math.max(0, remaining);
}
function renderSummary() {
  const total = 2840 + sum(pledge);
  q('#total-raised').textContent = fmt(total);
  q('#overall-bar').style.width = Math.min(100, (total / 8000) * 100) + '%';
  q('#safe-count').textContent = Math.min(140, 91 + count(pledge, 'foster'));
  q('#food-count').textContent = Math.min(11, 7 + count(pledge, 'food'));
  const items = cartRows().reduce((t, r) => t + r.units, 0);
  q('#nav-count').textContent = items;
  q('#fab-total').textContent = fmt(cartSum());
  q('#cart-fab').classList.toggle('show', items > 0);
}
function add(id, dog = 'pooled') {
  const n = needById(id);
  if (!n) return;
  if (availableUnits(dog, id) < 1) {
    toast('All available units are already funded or selected.');
    return;
  }
  const key = cartKey(dog, id);
  cart[key] = count(cart, key) + 1;
  persist();
  renderSummary();
  toast(n.name + ' added' + (dog !== 'pooled' ? ' for ' + dogLabel(dog) : '') + ' to your basket');
}
function sponsor(id, dog) {
  add(id, dog);
  if (openedDog === dog) renderDogDialog(dog, dogView);
}
function panelOpen(wide = false) {
  q('#dialog').classList.toggle('wide', wide);
  if (!q('#overlay').classList.contains('show')) showDialog();
  else q('#dialog').focus();
}
function openCart() {
  renderCart();
  panelOpen();
}
function renderCart() {
  const rows = cartRows();
  q('#dialog-body').innerHTML =
    '<h2 id="dialog-title">Your impact basket</h2>' +
    (rows.length
      ? rows
          .map(
            r =>
              '<div class="cartline"><div><strong>' +
              esc(r.n.name) +
              '</strong><small>' +
              fmt(r.n.usd) +
              ' per unit · ' +
              esc(dogLabel(r.dog)) +
              '</small></div><div class="qty"><button aria-label="Remove one ' +
              esc(r.n.name) +
              '" data-cart-key="' +
              esc(r.key) +
              '" data-by="-1">−</button><b>' +
              r.units +
              '</b><button aria-label="Add one ' +
              esc(r.n.name) +
              '" data-cart-key="' +
              esc(r.key) +
              '" data-by="1" ' +
              (availableUnits(r.dog, r.need) < 1 ? 'disabled' : '') +
              '>+</button></div></div>',
          )
          .join('') +
        '<div class="total"><span>Demo total</span><span>' +
        fmt(cartSum()) +
        '</span></div><div class="notice">Your simulated gift will be allocated to the selected dog or collective need. No real money will be charged.</div><button class="btn" data-action="confirm-pledge">Simulate donation</button>'
      : '<p>Your basket is empty. Choose a need to start.</p><button class="btn" data-navigate="/give">Choose a need</button>');
}
function change(key, by) {
  const row = cartRows().find(r => r.key === key);
  if (!row) return;
  const next =
    by > 0
      ? row.units + Math.min(by, availableUnits(row.dog, row.need))
      : Math.max(0, row.units + by);
  if (next === 0) delete cart[key];
  else cart[key] = next;
  persist();
  renderSummary();
  renderCart();
  refreshDogPage();
}
function confirmPledge() {
  const selected = cartRows();
  if (!selected.length) return;
  if (!PawsAuth.has('donor')) {
    requireMember('/members/impact', { checkout: true });
    return;
  }
  const total = cartSum(),
    now = new Date().toISOString();
  const fresh = selected.map(r => ({
    id: idOf(),
    dog: r.dog,
    need: r.need,
    units: r.units,
    amount: r.units * r.n.usd,
    stage: 1,
    at: now,
    sample: false,
    donorId: PawsAuth.current().id,
  }));
  const updates = fresh
    .filter(r => r.dog !== 'pooled')
    .map(r => ({
      id: idOf(),
      dog: r.dog,
      type: 'allocation',
      title: 'New support allocated',
      note: r.units + ' × ' + needById(r.need).name + ' funded in this demonstration.',
      visibility: 'supporters',
      at: now,
      photos: [],
      allocation: r.id,
      sample: false,
      createdBy: PawsAuth.current().id,
    }));
  if (!savedImpact([...records, ...fresh], [...careEvents, ...updates])) {
    toast('Unable to save demo data on this device. Try resetting the demo.');
    return;
  }
  records.push(...fresh);
  careEvents.push(...updates);
  selected.forEach(r => {
    pledge[r.need] = count(pledge, r.need) + r.units;
  });
  cart = {};
  persist();
  renderNeeds();
  renderSummary();
  renderImpact();
  refreshCare();
  renderDogCards();
  refreshDogPage();
  const summary = selected
    .map(r => r.units + ' × ' + r.n.name + ' (' + dogLabel(r.dog) + ')')
    .join(', ');
  q('#dialog-body').innerHTML =
    '<h2 id="dialog-title">Your impact starts here.</h2><div style="font-size:40px">💚</div><p>Your simulated contribution of <b>' +
    fmt(total) +
    '</b> has been allocated: ' +
    esc(summary) +
    '.</p><div class="notice">No money was collected. Track each allocation and its evidence in My Impact.</div><button class="btn" data-navigate="/members/impact">View my impact →</button><button class="btn sec" style="margin-top:8px" data-navigate="/members/caregiver">Try posting a caregiver update</button>';
}
function renderDogDialog(id, view = 'public') {
  const d = dogConfig[id];
  if (!d) return;
  openedDog = id;
  dogView = view;
  const step = stageOfDog(id),
    events = entriesFor(id, view),
    locked = view === 'supporters' && !canSeeSupporter(id);
  const heads = Object.entries(d.needs)
    .map(([need, target]) => {
      const n = needById(need),
        funded = dogFunded(id, need),
        rem = availableUnits(id, need),
        inBasket = count(cart, cartKey(id, need));
      return (
        '<div class="sponsor-line"><div><strong>' +
        esc(n.name) +
        '</strong><small>' +
        funded +
        ' of ' +
        target +
        ' funded' +
        (inBasket ? ' · ' + inBasket + ' in basket' : '') +
        '</small><div class="track" style="height:5px;margin:5px 0"><i style="width:' +
        Math.min(100, (funded / target) * 100) +
        '%"></i></div></div><button class="btn" data-sponsor-dog="' +
        esc(id) +
        '" data-sponsor-need="' +
        esc(need) +
        '" ' +
        (rem < 1 ? 'disabled' : '') +
        '>' +
        (funded >= target ? 'Funded' : rem < 1 ? 'Selected' : fmt(n.usd) + ' +') +
        '</button></div>'
      );
    })
    .join('');
  q('#dog-detail-content').innerHTML =
    '<div class="dog-profile"><img src="' +
    esc(d.photo) +
    '" alt="Illustrative ' +
    esc(d.name) +
    '"></img><div><h2 id="dog-page-title">' +
    esc(d.name) +
    '’s journey</h2><div class="muted">' +
    esc(d.bio) +
    ' · Example profile</div></div></div><div class="stage-label"><span>' +
    step +
    ' of 5 milestones completed</span><strong>' +
    (step === 5 ? 'Adopted' : esc(milestoneNames[step])) +
    '</strong></div><div class="steps">' +
    milestoneNames
      .map(
        (s, i) =>
          '<span class="step ' +
          (i < step ? 'done' : i === step ? 'now' : '') +
          '" title="' +
          esc(s) +
          '"></span>',
      )
      .join('') +
    '</div><div class="dog-sponsor"><h3>Sponsor ' +
    esc(d.name) +
    '’s next steps</h3>' +
    heads +
    '<button class="btn sec small" style="margin-top:12px" data-action="open-cart">View basket · ' +
    fmt(cartSum()) +
    '</button></div><div class="dog-timeline-label"><h3 style="margin:0">Timeline</h3><div class="tabs"><button class="tab ' +
    (view === 'public' ? 'active' : '') +
    '" data-dog-view="public">Public</button><button class="tab ' +
    (view === 'supporters' ? 'active' : '') +
    '" data-dog-view="supporters">Sponsor view</button></div></div><p class="subtle">' +
    (locked
      ? 'Supporter-only updates are locked. Sign in as a donor and sponsor this dog to unlock them.'
      : view === 'supporters'
        ? 'Signed-in supporter view · simulated access.'
        : 'Visible to everyone. Supporter-only evidence is hidden in this view.') +
    '</p>' +
    (locked
      ? '<div class="notice">🔒 Members-only updates. <a href="/members?next=' +
        esc(encodeURIComponent('/dogs/' + id + '?view=supporters')) +
        '">Sign in or switch demo account</a>.</div>'
      : '') +
    '<div class="timeline">' +
    (events.length ? events.map(eventHtml).join('') : '<p>No updates yet.</p>') +
    '</div><div class="notice">All profiles and activity are illustrative. This is not an actual adoption listing.</div><button class="btn sec" data-care-dog="' +
    esc(id) +
    '">Post a caregiver update →</button>';
}
function openDogMode(id, view) {
  if (dogConfig[id]) navigate('/dogs/' + id + (view === 'supporters' ? '?view=supporters' : ''));
}
function openAllocation(id) {
  const r = recordById(id);
  if (!r || !(PawsAuth.has('coordinator') || myRecords().some(x => x.id === id))) return;
  const n = needById(r.need),
    evidence = careEvents
      .filter(e => e.allocation === r.id)
      .sort((a, b) => new Date(b.at) - new Date(a.at));
  q('#dialog-body').innerHTML =
    '<h2 id="dialog-title">' +
    esc(n?.name || r.need) +
    '</h2><div class="detail-metrics"><span class="tag">' +
    esc(dogLabel(r.dog)) +
    '</span><span class="tag">' +
    (r.sample ? 'Example history' : 'Local contribution') +
    '</span></div><div class="total"><span>' +
    r.units +
    ' unit' +
    (r.units !== 1 ? 's' : '') +
    '</span><span>' +
    fmt(r.amount) +
    '</span></div>' +
    stageBar(r) +
    '<div class="receipt-box"><b>' +
    esc(stageName(r)) +
    '</b><br>' +
    ([
      'Donation recorded.',
      'Earmarked for the selected need; not yet spent.',
      'A purchase or expense has been recorded; awaiting outcome verification.',
      'Outcome marked verified in this demo.',
    ][r.stage] || '') +
    '<br>Spent: ' +
    money(spentOf(r)) +
    ' · Remaining allocation: ' +
    money(r.amount - spentOf(r)) +
    '</div><h3 style="margin:0 0 12px">Linked updates and evidence</h3>' +
    (evidence.length
      ? '<div class="timeline">' + evidence.map(eventHtml).join('') + '</div>'
      : '<p>No expense evidence yet. The money is allocated, not yet spent.</p>') +
    (dogConfig[r.dog]
      ? '<button class="btn sec" style="margin-top:15px" data-open-dog="' +
        esc(r.dog) +
        '">View ' +
        esc(dogLabel(r.dog)) +
        '’s full journey</button>'
      : '') +
    '<button class="btn sec" style="margin-top:8px" data-care-record="' +
    esc(r.id) +
    '">Try recording the next step →</button>';
  panelOpen(true);
}
function renderImpact() {
  const mine = myRecords();
  const total = mine.reduce((t, r) => t + r.amount, 0);
  const followed = new Set(mine.filter(r => dogConfig[r.dog]).map(r => r.dog));
  q('#my-total').textContent = fmt(total);
  q('#my-dogs').textContent = followed.size;
  q('#my-verified').textContent = mine.filter(r => r.stage === 3).length;
  const shown = mine
    .filter(
      r =>
        impactFilter === 'all' ||
        (impactFilter === 'pooled' ? r.dog === 'pooled' : r.dog !== 'pooled'),
    )
    .slice()
    .sort((a, b) => Number(a.sample) - Number(b.sample) || new Date(b.at) - new Date(a.at));
  q('#my-allocations').innerHTML = shown.length
    ? shown
        .map(r => {
          const n = needById(r.need);
          return (
            '<article class="allocation"><div class="allocation-header"><div><div class="allocation-title">' +
            esc(n?.name || r.need) +
            '</div><div class="muted">' +
            esc(dogLabel(r.dog)) +
            ' · ' +
            r.units +
            ' unit' +
            (r.units === 1 ? '' : 's') +
            ' · ' +
            (r.sample ? 'Example history' : 'Your simulated contribution') +
            '</div></div><span class="allocation-price">' +
            fmt(r.amount) +
            '</span></div>' +
            stageBar(r) +
            '<div class="allocation-bottom"><span class="tag">' +
            esc(stageName(r)) +
            '</span><span class="muted">' +
            money(spentOf(r)) +
            ' spent / ' +
            money(r.amount) +
            '</span><button class="small-link" data-allocation="' +
            esc(r.id) +
            '">' +
            (r.stage >= 2 ? 'View evidence' : 'Track allocation') +
            ' →</button></div></article>'
          );
        })
        .join('')
    : '<p class="muted">No contributions in this category yet.</p>';
  const es = careEvents
    .filter(e => followed.has(e.dog) && e.type !== 'allocation')
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 6);
  q('#my-updates').innerHTML = es.length
    ? es
        .map(
          e =>
            '<div class="mini-event">' +
            (e.photos?.filter(safePhoto).length
              ? '<img src="' + esc(e.photos.filter(safePhoto)[0]) + '" alt="Demo update">'
              : '<span class="avatar">🐾</span>') +
            '<div><strong>' +
            esc(dogLabel(e.dog)) +
            ' · ' +
            esc(e.title) +
            '</strong><div class="event-meta">' +
            esc(dateText(e.at)) +
            (e.visibility === 'supporters' ? ' · Supporters only' : '') +
            '</div><p>' +
            esc((e.note || '').slice(0, 105)) +
            '</p><button class="small-link" data-open-dog="' +
            esc(e.dog) +
            '">View timeline →</button></div></div>',
        )
        .join('')
    : '<p class="muted">Sponsor a dog to start receiving updates here.</p>';
}
function renderDogCards() {
  document.querySelectorAll('.dog[data-dog]').forEach(el => {
    const id = el.dataset.dog,
      d = dogConfig[id],
      stage = stageOfDog(id),
      amount = records.filter(r => r.dog === id).reduce((t, r) => t + r.amount, 0);
    const next = el.querySelector('.dog-next'),
      steps = el.querySelector('.steps'),
      support = el.querySelector('.dog-support');
    if (next)
      next.textContent =
        stage >= 5 ? 'Journey complete: adopted' : 'Next step: ' + milestoneNames[stage];
    if (steps) {
      steps.innerHTML = milestoneNames
        .map(
          (s, i) =>
            '<span class="step ' +
            (i < stage ? 'done' : i === stage ? 'now' : '') +
            '" title="' +
            esc(s) +
            '"></span>',
        )
        .join('');
      steps.setAttribute('aria-label', stage + ' of 5 milestones completed');
    }
    if (support)
      support.textContent = amount ? fmt(amount) + ' in example support tracked' : 'Needs support';
  });
}
function refreshCare() {
  const id = q('#care-dog').value;
  const typeSelect = q('#care-type');
  const financial = PawsAuth.has('coordinator');
  typeSelect.querySelectorAll('option[value=spent],option[value=verified]').forEach(o => {
    o.hidden = !financial;
    o.disabled = !financial;
  });
  if (!financial && ['spent', 'verified'].includes(typeSelect.value)) typeSelect.value = 'photo';
  const type = typeSelect.value,
    isFinancial = type === 'spent' || type === 'verified';
  q('#care-milestone-row').hidden = type !== 'milestone';
  q('#care-allocation-row').hidden = !isFinancial;
  q('#care-request-row').hidden = type !== 'need';
  q('#care-expense-row').hidden = type !== 'spent';
  q('#care-expense').disabled = type !== 'spent';
  q('#care-reference').disabled = type !== 'spent';
  q('#care-request').disabled = type !== 'need';
  q('#care-milestone').disabled = type !== 'milestone';
  q('#care-allocation').disabled = !isFinancial;
  const sel = q('#care-allocation'),
    previous = sel.value;
  if (isFinancial) {
    const eligible = records.filter(
      r => r.dog === id && (type === 'spent' ? r.stage === 1 : r.stage === 2),
    );
    sel.innerHTML = eligible.length
      ? eligible
          .map(
            r =>
              '<option value="' +
              esc(r.id) +
              '">' +
              esc(needById(r.need)?.name || r.need) +
              ' · ' +
              fmt(r.amount) +
              (r.sample ? ' (example)' : '') +
              '</option>',
          )
          .join('')
      : '<option value="">No matching allocation</option>';
    if (eligible.some(r => r.id === previous)) sel.value = previous;
    if (type === 'spent') {
      const r = recordById(sel.value) || eligible[0];
      q('#care-expense').value = r ? r.amount : '';
      q('#care-expense').max = r ? r.amount : 10000;
    }
    q('#care-allocation-hint').textContent = eligible.length
      ? type === 'spent'
        ? 'Coordinator demo: record an allocated purchase or expense.'
        : 'Coordinator demo: verify a recorded expense with an outcome note.'
      : type === 'spent'
        ? 'First simulate a donation for this dog or collective need.'
        : 'First record an expense for a funded item.';
  }
  if (type === 'milestone') {
    const step = stageOfDog(id);
    q('#care-milestone').innerHTML =
      dogConfig[id] && step < 5
        ? '<option value="' + (step + 1) + '">' + esc(milestoneNames[step]) + '</option>'
        : '<option value="">No remaining dog milestone</option>';
  }
  q('#care-preview-title').textContent = dogLabel(id) + ' · recent updates';
  const ev = entriesFor(id, 'supporters');
  q('#care-preview').innerHTML = ev.length
    ? ev.slice(0, 5).map(eventHtml).join('')
    : '<p class="muted">No updates yet.</p>';
  q('#care-view-dog').hidden = !dogConfig[id];
}
function setCareStatus(message, error = false) {
  q('#care-status').textContent = message;
  q('#care-status').classList.toggle('error', error);
}
function goCare(id, record = null) {
  let path = '/members/caregiver?dog=' + encodeURIComponent(id);
  if (record) path += '&allocation=' + encodeURIComponent(record.id);
  navigate(path);
}
function photoToJpeg(file) {
  return new Promise((resolve, reject) => {
    if (
      !/^image\/(jpeg|png|webp|gif|avif|heic|heif|bmp)$/i.test(file.type) ||
      file.size > 20 * 1024 * 1024
    ) {
      reject(new Error('Choose a supported image under 20 MB.'));
      return;
    }
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas'),
          scale = Math.min(1, 900 / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let quality = 0.78,
          output = canvas.toDataURL('image/jpeg', quality);
        while (output.length > 200000 && quality > 0.28) {
          quality -= 0.1;
          output = canvas.toDataURL('image/jpeg', quality);
        }
        if (output.length > 300000)
          throw new Error('Image is too large after compression. Try a smaller photo.');
        resolve(output);
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be opened. Try a JPEG or PNG.'));
    };
    img.src = url;
  });
}
function eventSpec(
  id,
  type,
  note,
  visibility,
  recordId = '',
  milestone = 0,
  requested = 0,
  photos = [],
  expenseAmount = 0,
  reference = '',
) {
  const now = new Date().toISOString(),
    r = recordById(recordId);
  let title =
    type === 'photo'
      ? 'Care update'
      : type === 'need'
        ? 'Help requested' + (requested ? ' · ' + fmt(requested) : '')
        : type === 'milestone'
          ? milestoneNames[milestone - 1] || 'Milestone completed'
          : type === 'spent'
            ? 'Expense recorded · ' + (needById(r?.need)?.name || 'Funded item')
            : 'Outcome verified · ' + (needById(r?.need)?.name || 'Funded item');
  return {
    id: idOf(),
    dog: id,
    type,
    title,
    note: note || 'Photo update',
    visibility,
    at: now,
    photos,
    allocation: r?.id || null,
    expenseAmount: type === 'spent' ? expenseAmount : null,
    reference: type === 'spent' ? reference : '',
    milestone: type === 'milestone' ? milestone : null,
    sample: false,
    createdBy: PawsAuth.current()?.id || null,
  };
}
function publishEvent(ev) {
  if (!PawsAuth.has('caregiver', 'coordinator'))
    throw new Error('Sign in as a caregiver to post an update.');
  if (['spent', 'verified'].includes(ev.type) && !PawsAuth.has('coordinator'))
    throw new Error('Only the coordinator can record and verify expenses.');
  let nextRecords = records;
  const r = recordById(ev.allocation);
  if (ev.type === 'spent' || ev.type === 'verified') {
    const expected = ev.type === 'spent' ? 1 : 2;
    if (!r || r.dog !== ev.dog || r.stage !== expected)
      throw new Error('Select a funded item at the correct stage.');
    if (
      ev.type === 'spent' &&
      (!Number.isFinite(ev.expenseAmount) || ev.expenseAmount <= 0 || ev.expenseAmount > r.amount)
    )
      throw new Error('Enter a valid amount no greater than the allocated amount.');
    nextRecords = records.map(x =>
      x.id === r.id
        ? {
            ...x,
            stage: expected + 1,
            ...(ev.type === 'spent' ? { spentAmount: ev.expenseAmount } : {}),
          }
        : x,
    );
  }
  if (
    ev.type === 'milestone' &&
    (!dogConfig[ev.dog] || ev.milestone !== stageOfDog(ev.dog) + 1 || ev.milestone > 5)
  )
    throw new Error('Select the next rescue milestone.');
  if (!savedImpact(nextRecords, [...careEvents, ev]))
    throw new Error(
      'Device storage is full or unavailable. Try fewer or smaller photos, or reset the demo.',
    );
  records = nextRecords;
  careEvents.push(ev);
  renderImpact();
  refreshCare();
  renderDogCards();
}
q('#care-form').addEventListener('submit', async e => {
  e.preventDefault();
  const id = q('#care-dog').value,
    type = q('#care-type').value,
    note = q('#care-note').value.trim(),
    files = [...q('#care-photo').files],
    recordId = q('#care-allocation').value,
    milestone = Number(q('#care-milestone').value),
    requested = Number(q('#care-request').value),
    expenseAmount = Number(q('#care-expense').value),
    reference = q('#care-reference').value.trim(),
    visibility = document.querySelector('input[name=visibility]:checked').value;
  setCareStatus('');
  if (files.length > 3) {
    setCareStatus('Choose at most three photos.', true);
    return;
  }
  if (!note && !files.length) {
    setCareStatus('Add a short note or a photo.', true);
    return;
  }
  if (type !== 'photo' && !note) {
    setCareStatus('Add a short note explaining this update.', true);
    return;
  }
  const submit = q('#care-submit');
  submit.disabled = true;
  submit.textContent = 'Saving…';
  try {
    const photos = await Promise.all(files.map(photoToJpeg));
    const ev = eventSpec(
      id,
      type,
      note,
      visibility,
      ['spent', 'verified'].includes(type) ? recordId : '',
      milestone,
      requested,
      photos,
      expenseAmount,
      reference,
    );
    publishEvent(ev);
    q('#care-note').value = '';
    q('#care-photo').value = '';
    q('#care-file-list').textContent = '';
    q('#care-request').value = '';
    q('#care-reference').value = '';
    setCareStatus('Saved on this device. Your timeline and impact dashboard are updated.');
    toast('Demo update published');
  } catch (err) {
    setCareStatus(err.message || 'Could not save update.', true);
  } finally {
    submit.disabled = false;
    submit.textContent = 'Publish demo update →';
  }
});
q('#care-dog').addEventListener('change', () => {
  setCareStatus('');
  refreshCare();
});
q('#care-type').addEventListener('change', () => {
  setCareStatus('');
  refreshCare();
});
q('#care-allocation').addEventListener('change', () => {
  const r = recordById(q('#care-allocation').value);
  if (r && q('#care-type').value === 'spent') {
    q('#care-expense').value = r.amount;
    q('#care-expense').max = r.amount;
  }
});
q('#care-photo').addEventListener('change', () => {
  const files = [...q('#care-photo').files];
  q('#care-file-list').innerHTML = files.map(f => '<span>' + esc(f.name) + '</span>').join('');
  if (files.length > 3) setCareStatus('Select at most three photos.', true);
  else setCareStatus('');
});
q('#care-view-dog').addEventListener('click', () => openDogMode(q('#care-dog').value, 'public'));
q('#impact-tabs').addEventListener('click', e => {
  const btn = e.target.closest('[data-impact-filter]');
  if (!btn) return;
  impactFilter = btn.dataset.impactFilter;
  q('#impact-tabs')
    .querySelectorAll('button')
    .forEach(b => b.classList.toggle('active', b === btn));
  renderImpact();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.cartKey) {
    change(d.cartKey, Number(d.by));
    return;
  }
  if (d.sponsorDog) {
    sponsor(d.sponsorNeed, d.sponsorDog);
    return;
  }
  if (d.dogView && openedDog) {
    navigate('/dogs/' + openedDog + (d.dogView === 'supporters' ? '?view=supporters' : ''), {
      scroll: false,
    });
    return;
  }
  if (d.allocation) {
    openAllocation(d.allocation);
    return;
  }
  if (d.openDog) {
    openDogMode(d.openDog, 'supporters');
    return;
  }
  if (d.careDog) {
    goCare(d.careDog);
    return;
  }
  if (d.careRecord) {
    const r = recordById(d.careRecord);
    if (r) goCare(r.dog, r);
    return;
  }
});
function resetDemo() {
  cart = {};
  pledge = {};
  records = copyData(seedRecords);
  careEvents = copyData(seedEvents);
  persist();
  savedImpact(records, careEvents);
  renderNeeds();
  renderSummary();
  renderImpact();
  refreshCare();
  renderDogCards();
  refreshDogPage();
  if (routeFor(location.pathname).page === 'badges') renderBadges();
  toast('Local example data reset');
}
