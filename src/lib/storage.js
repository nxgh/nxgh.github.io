export const SETTINGS_KEY = "poe2-story-settings-v1";
export const PROGRESS_KEY = "poe2-story-progress-v1";

export function prefersLight() {
  return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
}

export function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        lang: settings.lang,
        theme: settings.theme,
        showSteps: settings.showSteps,
        collapsed: Array.from(settings.collapsed || []),
      })
    );
  } catch {
    /* 隐私模式下忽略 */
  }
}

export function loadProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function saveProgress(ids) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    /* 隐私模式下忽略 */
  }
}
