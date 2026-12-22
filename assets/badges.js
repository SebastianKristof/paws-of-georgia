/* Achievement rules and shareable, privacy-safe demo cards.
   Production: derive from verified server events, not browser state. */
const badgeThemes = {
  supporter: { name: msg('Paws of Georgia Supporter'), icon: '♥', color: '#1d513b' },
  food: { name: msg('Food Hero'), icon: '🥣', color: '#855330' },
  foster: { name: msg('Foster Guardian'), icon: '🏠', color: '#1d513b' },
  medical: { name: msg('Care Champion'), icon: '✚', color: '#286a65' },
  travel: { name: msg('Journey Sponsor'), icon: '✈', color: '#375775' },
  adoption: { name: msg('Forever Home Hero'), icon: '♥', color: '#855330' },
  caregiver: { name: msg('Care Champion'), icon: '🐾', color: '#286a65' },
  coordinator: { name: msg('Impact Verifier'), icon: '✓', color: '#375775' },
};
function achievementsFor(account, allocations, events) {
  if (!account) return [];
  const result = [];
  const add = (kind, id, headline, detail, dog = null) => {
    const theme = badgeThemes[kind];
    result.push({ ...theme, name: tr(theme.name), id, headline, detail, dog: dogConfig[dog] ? dog : null });
  };
  const quantity = rs => rs.reduce((n, r) => n + Math.max(0, Number(r.units) || 0), 0);
  if (account.role === 'donor') {
    const mine = allocations.filter(
      r => r.donorId === account.id && r.stage >= 1 && r.amount > 0 && r.units > 0,
    );
    if (mine.length)
      add(
        'supporter',
        'supporter',
        tr('I support Georgia’s street dogs'),
        tr('Every contribution helps make rescue possible.'),
      );
    const food = mine.filter(r => r.need === 'food');
    if (food.length) {
      const bags = quantity(food);
      add(
        'food',
        'food',
        tr('I sponsored {weight} kg of dog food', { weight: bags * 20 }),
        tr(
          '{n} bag of food funded in the demo.|{n} bags of food funded in the demo.',
          { n: bags },
        ),
      );
    }
    for (const dog of Object.keys(dogConfig)) {
      const rs = mine.filter(r => r.dog === dog);
      if (!rs.length) continue;
      const name = dogLabel(dog),
        foster = rs.filter(r => r.need === 'foster'),
        med = rs.filter(r => ['exam', 'chip', 'neuter'].includes(r.need)),
        travel = rs.filter(r => r.need === 'passport');
      if (foster.length) {
        const nights = quantity(foster);
        add(
          'foster',
          'foster-' + dog,
          tr('I sponsored {n} safe night for {dog}|I sponsored {n} safe nights for {dog}', {
            n: nights,
            dog: name,
          }),
          tr('Foster care funded in the demo.'),
          dog,
        );
      }
      if (med.length)
        add(
          'medical',
          'medical-' + dog,
          tr('I sponsored {dog}’s veterinary care', { dog: name }),
          tr('Medical care funded in the demo.'),
          dog,
        );
      if (travel.length)
        add(
          'travel',
          'travel-' + dog,
          tr('I supported {dog}’s journey home', { dog: name }),
          tr('Travel preparation funded in the demo.'),
          dog,
        );
      if (
        events.some(
          e =>
            e.dog === dog &&
            e.type === 'milestone' &&
            e.milestone === 5 &&
            e.visibility === 'public',
        )
      )
        add(
          'adoption',
          'adoption-' + dog,
          tr('I was part of {dog}’s rescue journey', { dog: name }),
          tr('Adoption milestone recorded in the demo.'),
          dog,
        );
    }
  } else if (account.role === 'caregiver' || account.role === 'coordinator') {
    // Public shareable achievements must not expose private events, receipt/expense
    // details, exact counts derived from private records, or nonpublic photos.
    const mine = events.filter(e => e.createdBy === account.id && e.visibility === 'public');
    const dogs = [
      ...new Set(
        mine
          .filter(e => ['photo', 'milestone', 'need'].includes(e.type) && dogConfig[e.dog])
          .map(e => e.dog),
      ),
    ];
    if (dogs.length)
      add(
        'caregiver',
        'caregiver',
        tr('I shared care updates for {n} dog|I shared care updates for {n} dogs', {
          n: dogs.length,
        }),
        tr('Celebrating everyday volunteer care.'),
      );
    if (account.role === 'coordinator' && mine.some(e => e.type === 'verified'))
      add(
        'coordinator',
        'coordinator',
        tr('I helped verify a rescue outcome'),
        tr('Accountability matters in every rescue.'),
      );
  }
  return result;
}
const currentBadges = () => achievementsFor(PawsAuth.current(), records, careEvents);
const badgeFiles = new Map();
const badgeById = id => currentBadges().find(b => b.id === id);
function badgePublicUrl(b) {
  return new URL(b.dog ? '/dogs/' + b.dog : '/give', location.origin).href;
}
function badgeShareText(b) {
  return tr(
    'Paws of Georgia demo — {headline}. Illustrative achievement; no real donation or outcome claimed.',
    { headline: b.headline },
  );
}
function renderBadges() {
  badgeFiles.clear();
  const list = q('#badge-list'),
    account = PawsAuth.current(),
    badges = currentBadges();
  const fileShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    typeof File === 'function';
  q('#badge-count').textContent = account
    ? tr('{count} unlocked', { count: badges.length })
    : '';
  list.innerHTML = badges.length
    ? badges
        .map(b => {
          const photo = b.dog ? dogConfig[b.dog].photo : null;
          const url = badgePublicUrl(b),
            copy = badgeShareText(b);
          return (
            '<article class="achievement"><div class="badge-art" style="--badge-theme:' +
            esc(b.color) +
            '">' +
            (photo
              ? '<img class="badge-dog" src="' +
                esc(photo) +
                '" alt="' +
                esc(tr('Illustrative {dog}', { dog: dogLabel(b.dog) })) +
                '">'
              : '') +
            '<div class="badge-art-cover"><span class="badge-brand">PAWS OF GEORGIA</span><div class="badge-emblem">' +
            esc(b.icon) +
            '</div><div class="badge-award">' +
            esc(b.name) +
            '</div><h3>' +
            esc(b.headline) +
            '</h3><p>' +
            esc(b.detail) +
            '</p><small>' +
            tr('DEMO · Illustrative achievement') +
            '</small></div></div><div class="badge-actions"><div class="badge-buttons"><button class="btn small" data-badge-share="' +
            esc(b.id) +
            '">' +
            tr('Share link') +
            '</button><button class="btn sec small" data-badge-download="' +
            esc(b.id) +
            '">' +
            tr('Download PNG') +
            '</button>' +
            (fileShare
              ? '<button class="btn sec small" data-badge-image-share="' +
                esc(b.id) +
                '">' +
                tr('Share image') +
                '</button>'
              : '') +
            '</div><div class="badge-options"><label>' +
            tr('Image format') +
            ' <select aria-label="' +
            esc(tr('Image format for {badge}', { badge: b.name })) +
            '" data-badge-format="' +
            esc(b.id) +
            '"><option value="square">' +
            tr('Square post (1:1)') +
            '</option><option value="story">' +
            tr('Story (9:16)') +
            '</option></select></label></div><div class="badge-social"><a href="https://www.facebook.com/sharer/sharer.php?u=' +
            encodeURIComponent(url) +
            '" target="_blank" rel="noopener noreferrer">Facebook</a><a href="https://wa.me/?text=' +
            encodeURIComponent(copy + ' ' + url) +
            '" target="_blank" rel="noopener noreferrer">WhatsApp</a><a href="https://twitter.com/intent/tweet?text=' +
            encodeURIComponent(copy) +
            '&amp;url=' +
            encodeURIComponent(url) +
            '" target="_blank" rel="noopener noreferrer">X</a></div><small class="muted">' +
            tr('For Instagram, download the image and attach it to a post or story.') +
            '</small></div></article>'
          );
        })
        .join('')
    : '<div class="notice">' +
      (account?.role === 'donor'
        ? tr('Make a simulated pledge to unlock your first badge.')
        : tr(
            'Publish a public demo care update or verify a public outcome to unlock an achievement.',
          )) +
      '</div>';
}
function badgeCopyLink(b) {
  const text = badgeShareText(b) + ' ' + badgePublicUrl(b);
  if (navigator.clipboard?.writeText)
    navigator.clipboard
      .writeText(text)
      .then(() => toast(tr('Share text and link copied')))
      .catch(() => showBadgeLink(text));
  else showBadgeLink(text);
}
function showBadgeLink(text) {
  q('#badge-fallback-text').value = text;
  q('#badge-fallback').hidden = false;
  q('#badge-fallback-text').focus();
  q('#badge-fallback-text').select?.();
}
function shareBadge(b) {
  if (navigator.share) {
    navigator.share({ title: b.name, text: badgeShareText(b), url: badgePublicUrl(b) }).catch(e => {
      if (e.name !== 'AbortError') badgeCopyLink(b);
    });
  } else badgeCopyLink(b);
}
function loadBadgePhoto(b) {
  return new Promise(resolve => {
    if (!b.dog || !dogConfig[b.dog]) return resolve(null);
    const img = new Image(),
      timer = setTimeout(() => resolve(null), 2200);
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = dogConfig[b.dog].photo;
  });
}
function drawBadgeLines(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  let lines = [],
    line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + Math.min(lines.length, maxLines) * lineHeight;
}
function drawBadgePaw(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  // Consistent vector symbol: works even when emoji fonts are missing.
  for (const [cx, cy, rx, ry, rot] of [
    [-27, -11, 11, 15, -0.4],
    [-10, -28, 10, 15, -0.1],
    [10, -28, 10, 15, 0.1],
    [27, -11, 11, 15, 0.4],
  ]) {
    ctx.moveTo(cx + rx, cy);
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  }
  ctx.moveTo(-28, 25);
  ctx.bezierCurveTo(-35, 10, -14, -3, 0, 4);
  ctx.bezierCurveTo(14, -3, 35, 10, 28, 25);
  ctx.bezierCurveTo(22, 39, 8, 29, 0, 29);
  ctx.bezierCurveTo(-8, 29, -22, 39, -28, 25);
  ctx.fill();
  ctx.restore();
}
// Georgian normally has no capitals, and many fonts lack the capital letter shapes.
const badgeCapitals = text => (language === 'ka' ? text : text.toUpperCase());
async function createBadgePng(b, format) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = format === 'story' ? 1920 : 1080;
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    photo = await loadBadgePhoto(b);
  if (!ctx) throw new Error(tr('Image export is unavailable on this browser'));
  ctx.fillStyle = b.color;
  ctx.fillRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#172c24');
  grad.addColorStop(1, b.color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  if (photo) {
    const area = h * 0.43,
      scale = Math.max(w / photo.width, area / photo.height),
      iw = photo.width * scale,
      ih = photo.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, area);
    ctx.clip();
    ctx.drawImage(photo, (w - iw) / 2, (area - ih) / 2, iw, ih);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, 0, area);
    shade.addColorStop(0, '#14271b45');
    shade.addColorStop(1, b.color);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, area);
  }
  ctx.strokeStyle = '#fffdf55c';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fffdf5';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.fillText('PAWS OF GEORGIA', w / 2, 90);
  const center = photo ? h * 0.43 : format === 'story' ? h * 0.43 : h * 0.33;
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.arc(w / 2, center - 25, 77, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = b.color;
  drawBadgePaw(ctx, w / 2, center - 25, 1.45);
  ctx.fillStyle = '#e9dfca';
  ctx.font = '700 29px system-ui, sans-serif';
  ctx.fillText(badgeCapitals(b.name), w / 2, center + 92);
  ctx.fillStyle = '#fffdf5';
  ctx.font = '700 57px Georgia, serif';
  let next = drawBadgeLines(ctx, b.headline, w / 2, center + 165, w - 140, 70, 3);
  ctx.font = '30px system-ui, sans-serif';
  ctx.fillStyle = '#f4eddd';
  drawBadgeLines(ctx, b.detail, w / 2, next + 22, w - 180, 42, 2);
  ctx.fillStyle = '#fffdf5';
  ctx.font = '700 29px system-ui, sans-serif';
  drawBadgeLines(
    ctx,
    tr('Help more dogs') + '  •  ' + new URL(badgePublicUrl(b)).host,
    w / 2,
    h - 140,
    w - 100,
    38,
    2,
  );
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#e9dfca';
  ctx.fillText(badgeCapitals(tr('DEMO · Illustrative achievement')), w / 2, h - 49);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error(tr('Could not create PNG')))),
      'image/png',
    ),
  );
}
async function downloadBadge(b, format, button) {
  try {
    button.disabled = true;
    button.textContent = tr('Creating PNG…');
    const blob = await createBadgePng(b, format),
      url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = 'paws-of-georgia-' + b.id + '-' + format + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(tr('PNG ready. Attach it to your social post.'));
  } catch (error) {
    toast(error.message || tr('Could not export the image'));
  } finally {
    button.disabled = false;
    button.textContent = tr('Download PNG');
  }
}
async function shareBadgeImage(b, format, button) {
  const key = PawsAuth.current().id + '|' + b.id + '|' + b.headline + '|' + format;
  try {
    let file = badgeFiles.get(key);
    if (!file) {
      button.disabled = true;
      button.textContent = tr('Preparing image…');
      file = new File(
        [await createBadgePng(b, format)],
        'paws-of-georgia-' + b.id + '-' + format + '.png',
        { type: 'image/png' },
      );
      badgeFiles.set(key, file);
      // Canvas/image processing can outlive transient user activation.
      button.textContent = tr('Share prepared image');
      button.disabled = false;
      if (!navigator.canShare({ files: [file] })) {
        toast(tr('Your device cannot share image files here. Download the PNG instead.'));
        button.textContent = tr('Share image');
        return;
      }
      if (!navigator.userActivation?.isActive) {
        toast(tr('Image prepared. Tap Share prepared image.'));
        return;
      }
    }
    if (!navigator.canShare({ files: [file] })) {
      toast(tr('Download the PNG to attach to your post.'));
      return;
    }
    await navigator.share({
      files: [file],
      title: b.name,
      text: badgeShareText(b) + ' ' + badgePublicUrl(b),
    });
    button.textContent = tr('Share image');
  } catch (e) {
    if (e.name !== 'AbortError') {
      button.textContent = tr('Share prepared image');
      toast(tr('Tap again to share, or download the PNG.'));
    }
  } finally {
    button.disabled = false;
  }
}
document.addEventListener('click', e => {
  const button = e.target.closest(
    'button[data-badge-share],button[data-badge-download],button[data-badge-image-share]',
  );
  if (!button) return;
  const id =
      button.dataset.badgeShare || button.dataset.badgeDownload || button.dataset.badgeImageShare,
    b = badgeById(id);
  if (!b) return;
  if (button.dataset.badgeShare) shareBadge(b);
  else {
    const format =
      document.querySelector('[data-badge-format="' + id + '"]')?.value === 'story'
        ? 'story'
        : 'square';
    if (button.dataset.badgeImageShare) shareBadgeImage(b, format, button);
    else downloadBadge(b, format, button);
  }
});
