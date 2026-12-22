/* Shared catalog, dialogs and fundraising widgets. */
const readCart = () => Object(PawsStore.read('pog-cart', {}));
let cart = readCart(),
  cartSaved = true,
  pledge = {}; // Units donated per need, counted from the donation records in impact.js.
PawsStore.remove('pog-pledge'); // Saved separately by earlier versions of the demo.
let filter = 'all',
  fameTab = 'volunteers',
  priorFocus = null,
  toastTimer;
const q = s => document.querySelector(s);
const fmt = n => '$' + n.toLocaleString('en-US');
const count = (data, id) => Math.max(0, Math.min(10000, Math.floor(Number(data[id]) || 0)));
const sum = data => needs.reduce((t, n) => t + count(data, n.id) * n.usd, 0);
const persist = () => {
  cartSaved = PawsStore.write('pog-cart', cart);
};
function esc(s) {
  return String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
function renderNeeds() {
  q('#need-list').innerHTML = needs
    .filter(n => filter === 'all' || n.group === filter)
    .map(n => {
      const done = Math.min(n.target, n.done + count(pledge, n.id)),
        remaining = Math.max(0, n.target - done);
      return (
        '<article class="need"><div class="need-head"><div class="need-icon" aria-hidden="true">' +
        esc(n.icon) +
        '</div>' +
        (n.urgent ? '<span class="badge">' + tr('Urgent') + '</span>' : '') +
        '</div><h3>' +
        esc(tr(n.name)) +
        '</h3><p>' +
        esc(tr(n.desc)) +
        '</p><div class="amount">' +
        fmt(n.usd) +
        ' <span>· ' +
        esc(tr(n.gel)) +
        '</span></div><div class="track" aria-label="' +
        esc(tr('{done} of {target} funded', { done, target: n.target })) +
        '"><i style="width:' +
        (100 * done) / n.target +
        '%"></i></div><div class="progress-caption"><b>' +
        done +
        '/' +
        n.target +
        ' ' +
        esc(tr(n.unit)) +
        '</b><span>' +
        tr('{count} to go', { count: remaining }) +
        '</span></div><button class="btn" ' +
        (remaining === 0
          ? 'disabled style="opacity:.6;cursor:default"'
          : 'data-action="add-need" data-need="' + esc(n.id) + '"') +
        '>' +
        (remaining === 0 ? tr('Mission funded') : tr('Add to basket') + ' +') +
        '</button></article>'
      );
    })
    .join('');
}
function toast(s) {
  q('#toast').textContent = s;
  q('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => q('#toast').classList.remove('show'), 2600);
}
function showDialog() {
  priorFocus = document.activeElement;
  q('#overlay').classList.add('show');
  document.body.style.overflow = 'hidden';
  q('#dialog').focus();
}
function closeDialog() {
  q('#overlay').classList.remove('show');
  document.body.style.overflow = '';
  if (priorFocus) priorFocus.focus();
  priorFocus = null;
}
q('#overlay').addEventListener('click', e => {
  if (e.target === q('#overlay')) closeDialog();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && q('#overlay').classList.contains('show')) closeDialog();
  if (e.key === 'Tab' && q('#overlay').classList.contains('show')) {
    const f = [
      ...q('#dialog').querySelectorAll('button:not([disabled]),a[href],input:not([disabled])'),
    ];
    if (!f.length) return;
    if (
      e.shiftKey &&
      (document.activeElement === f[0] || document.activeElement === q('#dialog'))
    ) {
      e.preventDefault();
      f.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
      e.preventDefault();
      f[0].focus();
    }
  }
});
function renderFame() {
  const f = fame[fameTab];
  q('#fame-title').textContent = tr(f.title);
  q('#fame-desc').textContent = tr(f.desc);
  q('#fame-winner').textContent = tr(f.highlight[0]);
  q('#fame-winner-detail').textContent = tr(f.highlight[1]);
  q('#fame-list').innerHTML = f.rows
    .map(
      (r, i) =>
        '<div class="rankrow"><span class="rank">' +
        (i + 1) +
        '</span><span class="avatar">' +
        esc(
          r[0] === 'Anonymous'
            ? '♡'
            : tr(r[0])
                .split(' ')
                .map(x => x[0])
                .join(''),
        ) +
        '</span><span><strong>' +
        esc(tr(r[0])) +
        '</strong><small>' +
        esc(tr(r[1])) +
        '</small></span><span class="score">' +
        esc(tr(r[2])) +
        '</span></div>',
    )
    .join('');
}
q('#need-tabs').addEventListener('click', e => {
  const t = e.target.closest('[data-filter]');
  if (!t) return;
  filter = t.dataset.filter;
  q('#need-tabs')
    .querySelectorAll('button')
    .forEach(b => b.classList.toggle('active', b === t));
  renderNeeds();
});
q('#fame-tabs').addEventListener('click', e => {
  const t = e.target.closest('[data-fame]');
  if (!t) return;
  fameTab = t.dataset.fame;
  q('#fame-tabs')
    .querySelectorAll('button')
    .forEach(b => b.classList.toggle('active', b === t));
  renderFame();
});
q('#mission-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = q('#amb-name').value.trim() || tr('Friend');
  const url = new URL(location.origin + '/');
  url.searchParams.set('ambassador', name);
  url.searchParams.set('goal', q('#amb-goal').value);
  q('#mission-url').href = url.href;
  q('#mission-url').textContent = url.href;
  q('#mission-result').hidden = false;
  toast(tr('Your demonstration link is ready'));
});
/* Buttons declare their action in data-* attributes instead of inline onclick
   handlers, so the Content Security Policy can block all inline scripts. */
const clickActions = {
  'open-cart': () => openCart(),
  'close-dialog': () => closeDialog(),
  'confirm-pledge': () => confirmPledge(),
  'copy-mission': () => copyMission(),
  'reset-demo': () => {
    if (confirm(tr('Delete your demo donations, updates and basket from this device?'))) resetDemo();
  },
  'add-need': el => add(el.dataset.need),
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action],[data-navigate],[data-dog-link]');
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.navigate) {
    navigate(d.navigate);
    return;
  }
  if (d.dogLink) {
    openDogMode(d.dogLink, 'public');
    return;
  }
  if (Object.hasOwn(clickActions, d.action)) clickActions[d.action](el);
});
async function copyMission() {
  const l = q('#mission-url').href;
  try {
    await navigator.clipboard.writeText(l);
    toast(tr('Link copied'));
  } catch (e) {
    toast(tr('Select the link above to copy it'));
  }
}
const params = new URLSearchParams(location.search);
const ref = params.get('ambassador');
function renderReferral() {
  if (!ref) return;
  const goal = [100, 200, 500, 1000].includes(Number(params.get('goal')))
    ? Number(params.get('goal'))
    : 200;
  q('#ref-banner').textContent = tr(
    'You are exploring {name}’s example fundraising mission · Goal {goal}',
    { name: ref.slice(0, 40), goal: fmt(goal) },
  );
  q('#ref-banner').classList.add('show');
}
renderReferral();
