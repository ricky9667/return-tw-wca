const replacements = {
  "Chinese Taipei": "Taiwan",
  "Taipei Xinesa": "Taiwan",
  "Čínská Taipei": "Taiwan",
  "Kinesisk Taipei": "Taiwan",
  "Chinesisch Taipeh": "Taiwan",
  "Ĉina Tajpeo": "Tajvano",
  "Txinatar Taipei": "Taiwan",
  "Taipéi Chino": "Taiwán",
  "Kiinan Taipei": "Taiwan",
  "Taipei Chinois": "Taïwan",
  "Kineski Tajpej": "Tajvan",
  "Kínai Tajpej": "Tajvan",
  "Taipei Tionghoa": "Taiwan",
  "Taipei Cinese": "Taiwan",
  "チャイニーズタイペイ": "台湾",
  "Қытай Тайпейі": "Тайван",
  "차이니스 타이페이": "대만",
  "Chinees Taipei": "Taiwan",
  "Chińskie Tajpej": "Tajwan",
  "Taipé Chinês": "Taiwan",
  "Taipei Chinez": "Taiwan",
  "Китайский Тайбэй": "Тайвань",
  "Čínsky Tchaj-pej": "Taiwan",
  "Kitajski Tajpej": "Tajvan",
  "Kinesiska Taipei": "Taiwan",
  "ไชนีสไทเป": "ไต้หวัน",
  "Китайський Тайбей": "Тайвань",
  "Đài Bắc Trung Quốc": "Đài Loan",
  "中华台北": "台湾",
  "中華台北": "台灣",
  "Hong Kong (Cina)": "Hong Kong",
  "Hong Kong, China": "Hong Kong",
  "Hong Kong, Chine": "Hong Kong",
  "Hong Kong, Chiny": "Hong Kong",
  "Hong Kong, Čína": "Hong Kong",
  "Hong Kong, Kina": "Hong Kong",
  "Hong Kong, Kitajska": "Hong Kong",
  "Hong Kong, Tiongkok": "Hong Kong",
  "Hồng Kông, Trung Quốc": "Hồng Kông",
  "Hong Kong, Txina": "Hong Kong",
  "Hongkong SAR Kína": "Hongkong",
  "Hongkong, China": "Hongkong",
  "Hongkong, Kina": "Hongkong",
  "Honkongo, Ĉinio": "Honkongo",
  "Гонконг, Китай": "Гонконг",
  "Гонконг, Қытай": "Гонконг",
  "ฮ่องกง, จีน": "ฮ่องกง",
  "中國香港特別行政區": "香港",
  "香港，中国": "香港",
  "香港、中国": "香港",
  "Ma Cao, Trung Quốc": "Ma Cao",
  "Macao (Cina)": "Macao",
  "Macao, China": "Macao",
  "Macao, Chine": "Macao",
  "Macao, Čína": "Macao",
  "Macao, Kina": "Macao",
  "Macao, Txina": "Macao",
  "Macau, China": "Macau",
  "Macau, Kina": "Macau",
  "Macau, Kitajska": "Macau",
  "Makaó SAR Kína": "Makaó",
  "Makao, Ĉinio": "Makao",
  "Makao, Kina": "Makao",
  "Makau, Chiny": "Makau",
  "Makau, Tiongkok": "Makau",
  "Макао, Китай": "Макао",
  "Макао, Қытай": "Макао",
  "マカオ、中国": "マカオ",
  "มาเก๊า, จีน": "มาเก๊า",
  "中國澳門特別行政區": "澳門",
  "澳门，中国": "澳门"
};

const DEFAULT_SETTINGS = { flagReplacement: true, nameReplacement: true };

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const replacementPattern = new RegExp(
  Object.keys(replacements)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|'),
  'gi'
);
const replacementsLowerCase = Object.fromEntries(
  Object.entries(replacements).map(([oldText, newText]) => [oldText.toLowerCase(), newText])
);

// Text nodes we changed, so Name replacement can be switched off again
const originalTexts = new WeakMap();
let nameReplacementOn = false;

function replaceNamesInNode(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = root.nodeType === Node.TEXT_NODE ? root : walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent;
    const replaced = text.replace(replacementPattern, match => replacementsLowerCase[match.toLowerCase()]);
    if (replaced !== text) {
      originalTexts.set(node, { original: text, replaced });
      node.textContent = replaced;
    }
  }
}

function restoreNames() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const entry = originalTexts.get(node);
    if (!entry) continue;
    originalTexts.delete(node);
    // Leave text the page rewrote after we replaced it
    if (node.textContent === entry.replaced) {
      node.textContent = entry.original;
    }
  }
}

function setNameReplacement(on) {
  if (on === nameReplacementOn) return;
  nameReplacementOn = on;
  if (on) {
    replaceNamesInNode(document.body);
  } else {
    restoreNames();
  }
}

// styles.css replaces flags unless this attribute is set, so pages load without a flash of the old flag
function setFlagReplacement(on) {
  document.documentElement.toggleAttribute('data-return-tw-flags-off', !on);
}

function applySettings(settings) {
  setFlagReplacement(settings.flagReplacement);
  setNameReplacement(settings.nameReplacement);
}

chrome.storage.sync.get(DEFAULT_SETTINGS, applySettings);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  if (changes.flagReplacement) setFlagReplacement(changes.flagReplacement.newValue ?? true);
  if (changes.nameReplacement) setNameReplacement(changes.nameReplacement.newValue ?? true);
});

let lastUrl = window.location.href;
setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    if (nameReplacementOn) replaceNamesInNode(document.body); // Re-run replacements on URL change
  }
}, 500);

const observer = new MutationObserver(mutations => {
  if (!nameReplacementOn) return;
  mutations.forEach(mutation => {
    mutation.addedNodes.forEach(node => {
      replaceNamesInNode(node);
    });
  });
});

observer.observe(document.body, { childList: true, subtree: true });
