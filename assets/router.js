/* Client-side routing and member access policy. Server authorization must replace
   these UI gates before real accounts, donations or evidence are introduced. */
const routePolicy = {
  '/': { page: 'home', title: msg('Emergency rescue') },
  '/give': { page: 'give', title: msg('Give') },
  '/dogs': { page: 'dogs', title: msg('Meet the dogs') },
  '/fundraise': { page: 'fundraise', title: msg('Fundraise') },
  '/hall-of-fame': { page: 'fame', title: msg('Hall of Fame') },
  '/transparency': { page: 'transparency', title: msg('Transparency') },
  '/members': { page: 'members', title: msg('Member access') },
  '/members/badges': {
    page: 'badges',
    title: msg('My badges'),
    roles: ['donor', 'caregiver', 'coordinator'],
  },
  '/members/impact': { page: 'impact', title: msg('My impact'), roles: ['donor'] },
  '/members/caregiver': {
    page: 'caregiver',
    title: msg('Caregiver studio'),
    roles: ['caregiver', 'coordinator'],
  },
};
const aliases = {
  '/needs': '/give',
  '/impact': '/members/impact',
  '/caregiver': '/members/caregiver',
  '/ambassador': '/fundraise',
  '/heroes': '/hall-of-fame',
};
const legacyHashes = {
  '#needs': '/give',
  '#dogs': '/dogs',
  '#impact': '/members/impact',
  '#caregiver': '/members/caregiver',
  '#ambassador': '/fundraise',
  '#heroes': '/hall-of-fame',
  '#transparency': '/transparency',
};
function routeFor(path) {
  const normalized = path.replace(/\/$/, '') || '/';
  const key = aliases[normalized] || normalized;
  const dog = key.match(/^\/dogs\/([a-z]+)$/);
  return dog && dogConfig[dog[1]]
    ? { page: 'dog', title: tr('{dog}’s journey', { dog: dogLabel(dog[1]) }), dog: dog[1], path: key }
    : { ...(routePolicy[key] || { page: 'notfound', title: msg('Not found') }), path: key };
}
function defaultMemberRoute(account) {
  return account.role === 'donor' ? '/members/impact' : '/members/caregiver';
}
function nextMemberRoute(raw, account) {
  if (!raw) return null;
  try {
    const target = new URL(raw, location.origin);
    const route = routeFor(target.pathname);
    return target.origin === location.origin &&
      (route.roles?.includes(account.role) ||
        (route.page === 'dog' && target.searchParams.get('view') === 'supporters'))
      ? route.path + target.search
      : null;
  } catch {
    return null;
  }
}
function requireMember(path, { checkout = false } = {}) {
  const params = new URLSearchParams({ next: path });
  if (checkout) params.set('checkout', '1');
  navigate('/members?' + params.toString());
}
function renderMemberBar() {
  const account = PawsAuth.current();
  q('#member-bar').hidden = !account;
  q('#account-link').textContent = account
    ? tr(account.name) + ' · ' + tr(account.label)
    : tr('Sign in');
  q('#member-name').textContent = account
    ? tr('{name}’s account', { name: tr(account.name) })
    : '';
  q('#member-role').textContent = account
    ? ' · ' + tr(account.label) + ' · ' + tr('Demo')
    : '';
  q('#member-impact-link').hidden = !PawsAuth.has('donor');
  q('#member-care-link').hidden = !PawsAuth.has('caregiver', 'coordinator');
  q('#member-current').innerHTML = account
    ? '<div class="notice">' +
      esc(tr('Signed in as {name}.', { name: tr(account.name) })) +
      ' <a href="' +
      defaultMemberRoute(account) +
      '">' +
      tr('Open your workspace') +
      ' →</a></div>'
    : '';
  q('#impact-view-label').textContent =
    (account?.role === 'donor' ? tr(account.name) + ' · ' : '') + tr('Demo donor account');
}
function renderRoute() {
  let url = new URL(location.href),
    route = routeFor(url.pathname);
  if (route.path === '/' && legacyHashes[url.hash]) {
    url.pathname = legacyHashes[url.hash];
    url.hash = '';
    route = routeFor(url.pathname);
  }
  if (route.path !== url.pathname) {
    url.pathname = route.path;
    history.replaceState({}, '', url.pathname + url.search + url.hash);
  } else if (url.href !== location.href) {
    history.replaceState({}, '', url.pathname + url.search + url.hash);
  }
  if (route.roles && !PawsAuth.has(...route.roles)) {
    const next = route.path + url.search;
    url = new URL('/members', location.origin);
    url.searchParams.set('next', next);
    history.replaceState({}, '', url.pathname + url.search);
    route = routeFor(url.pathname);
  }
  renderMemberBar();
  document.querySelectorAll('[data-pages]').forEach(el => {
    el.hidden = !el.dataset.pages.split(' ').includes(route.page);
  });
  document.querySelectorAll('.navlinks a').forEach(el => {
    const active =
      route.path === el.getAttribute('href') ||
      (route.page === 'dog' && el.getAttribute('href') === '/dogs');
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  document.title = tr(route.title) + ' | Paws of Georgia';
  if (route.page === 'members') {
    const requested = url.searchParams.get('next'),
      requestedRoute = requested ? routeFor(requested.split('?')[0]) : null;
    q('#member-intro-text').textContent = requestedRoute?.roles
      ? requestedRoute.page === 'badges'
        ? tr('This workspace requires a member account. Choose a demo role below.')
        : requestedRoute.roles.includes('donor')
          ? tr('This workspace requires a donor account. Choose a demo role below.')
          : tr(
              'This workspace requires a caregiver or coordinator account. Choose a demo role below.',
            )
      : tr(
          'Choose a role to explore how the platform works. No real account or credentials are required.',
        );
  }
  if (route.page === 'dog')
    renderDogDialog(
      route.dog,
      url.searchParams.get('view') === 'supporters' ? 'supporters' : 'public',
    );
  else {
    openedDog = null;
    q('#dog-detail-content').innerHTML = '';
  }
  renderImpact();
  renderDogCards();
  if (route.page === 'badges') {
    q('#badge-fallback').hidden = true;
    renderBadges();
  } else {
    q('#badge-list').innerHTML = '';
    // Prepared badge images are about 1 MB each; free them when leaving the page.
    badgeFiles.clear();
  }
  if (route.page === 'caregiver') {
    const dog = url.searchParams.get('dog'),
      allocation = recordById(url.searchParams.get('allocation'));
    if (dogConfig[dog] || dog === 'pooled') q('#care-dog').value = dog;
    if (allocation && PawsAuth.has('coordinator') && [1, 2].includes(allocation.stage)) {
      q('#care-dog').value = allocation.dog;
      q('#care-type').value = allocation.stage === 1 ? 'spent' : 'verified';
      refreshCare();
      q('#care-allocation').value = allocation.id;
      refreshCare();
    } else {
      refreshCare();
      if (allocation && !PawsAuth.has('coordinator'))
        setCareStatus(
          tr('Switch to the coordinator account to record expenses and verify outcomes.'),
        );
    }
  } else refreshCare();
}
function refreshDogPage() {
  const route = routeFor(location.pathname);
  if (route.page === 'dog')
    renderDogDialog(
      route.dog,
      new URLSearchParams(location.search).get('view') === 'supporters' ? 'supporters' : 'public',
    );
}
function navigate(path, { scroll = true, replace = false } = {}) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin) return;
  const current = new URL(location.href);
  for (const key of ['ambassador', 'goal'])
    if (current.searchParams.has(key) && !url.searchParams.has(key))
      url.searchParams.set(key, current.searchParams.get(key));
  if (q('#overlay').classList.contains('show')) closeDialog();
  history[replace ? 'replaceState' : 'pushState']({}, '', url.pathname + url.search + url.hash);
  renderRoute();
  if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
}
document.addEventListener('click', e => {
  const role = e.target.closest('[data-signin]');
  if (role) {
    const params = new URLSearchParams(location.search),
      account = PawsAuth.signIn(role.dataset.signin);
    if (!account) return;
    const next = nextMemberRoute(params.get('next'), account) || defaultMemberRoute(account);
    navigate(next);
    if (params.get('checkout') === '1' && account.role === 'donor' && cartRows().length) openCart();
    return;
  }
  const link = e.target.closest('a[href]');
  if (
    !link ||
    e.defaultPrevented ||
    e.button !== 0 ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.shiftKey ||
    link.target ||
    link.hasAttribute('download')
  )
    return;
  const url = new URL(link.href, location.origin);
  if (url.origin === location.origin && routeFor(url.pathname).page !== 'notfound') {
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
  }
});
q('#signout').addEventListener('click', () => {
  PawsAuth.signOut();
  setCareStatus('');
  q('#care-form').reset();
  navigate('/members');
});
window.addEventListener('popstate', renderRoute);
renderNeeds();
renderSummary();
renderFame();
renderRoute();
