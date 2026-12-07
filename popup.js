const DEFAULT_SETTINGS = { flagReplacement: true, nameReplacement: true };

document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;

chrome.storage.sync.get(DEFAULT_SETTINGS, settings => {
  for (const [key, on] of Object.entries(settings)) {
    const toggle = document.getElementById(key);
    toggle.checked = on;
    toggle.addEventListener('change', () => chrome.storage.sync.set({ [key]: toggle.checked }));
  }
});
