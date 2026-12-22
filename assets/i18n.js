/* Interface languages. The English text in the code is also the lookup key, so
   English needs no dictionary and a missing translation falls back to English.
   Georgian and Russian text lives in lang-ka.js and lang-ru.js. */
const languages = {
  en: { locale: 'en-US', text: {} },
  ka: { locale: 'ka-GE', text: langKa },
  ru: { locale: 'ru-RU', text: langRu },
};
let language = 'en';
const localeName = () => languages[language].locale;

/* Marks text that is stored in English and translated later, when it is shown. */
const msg = text => text;

/* Translate text and fill in {placeholders}. Text that depends on a number lists its
   forms with "|": two in English (1 bag|2 bags), three in Russian, one in Georgian. */
function tr(text, values = {}) {
  const table = languages[language].text;
  const known = Object.hasOwn(table, text);
  let result = known ? table[text] : text;
  if (Object.hasOwn(values, 'n') && text.includes('|')) {
    const forms = result.split('|');
    const rule = new Intl.PluralRules(known ? localeName() : 'en-US').select(values.n);
    const position = { one: 0, few: 1 }[rule] ?? forms.length - 1;
    result = forms[Math.min(position, forms.length - 1)];
  }
  return result.replace(/\{(\w+)\}/g, (whole, name) =>
    Object.hasOwn(values, name) ? values[name] : whole,
  );
}

/* Text written directly in index.html. The English original is remembered so the
   visitor can switch back. Icons, arrows and spaces around the text stay in place. */
const pageText = [];
function rememberPageText() {
  const remember = (original, write) => {
    const [, before, text, after] = /^([\s←📷·]*)(.*?)([\s→·]*)$/su.exec(original);
    if (/\p{L}/u.test(text)) pageText.push(() => write(before + tr(text) + after));
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const current = node;
    if (!current.parentElement.closest('[translate=no]'))
      remember(current.nodeValue, value => (current.nodeValue = value));
  }
  for (const name of ['aria-label', 'alt', 'placeholder'])
    document
      .querySelectorAll('[' + name + ']')
      .forEach(el => remember(el.getAttribute(name), value => el.setAttribute(name, value)));
}
function applyLanguage(code) {
  language = Object.hasOwn(languages, code) ? code : 'en';
  document.documentElement.lang = language;
  document.querySelector('#language').value = language;
  pageText.forEach(update => update());
}
function setLanguage(code) {
  applyLanguage(code);
  PawsStore.write('pog-language', language);
  renderNeeds();
  renderSummary();
  renderFame();
  renderReferral();
  setCareStatus('');
  renderRoute();
}
rememberPageText();
applyLanguage(PawsStore.read('pog-language', 'en'));
document
  .querySelector('#language')
  .addEventListener('change', e => setLanguage(e.target.value));
