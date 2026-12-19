export type SchemeId = 'reef' | 'dusk' | 'phantom' | 'canopy' | 'senja';
export type Mode = 'light' | 'dark';

export interface Scheme {
  id: SchemeId;
  name: string;
  stops: [string, string, string, string];
}

export const SCHEMES: Scheme[] = [
  { id: 'reef', name: 'Coral reef', stops: ['#8EF0D2', '#6FD3F2', '#A9B8FF', '#FFB1C4'] },
  { id: 'dusk', name: 'Borneo dusk', stops: ['#7AD6C6', '#C6E08F', '#FFC062', '#FF8A62'] },
  { id: 'phantom', name: 'Phantom', stops: ['#D59CFF', '#FF9BC9', '#FFB27A', '#FFD36E'] },
  { id: 'canopy', name: 'Canopy', stops: ['#E6F77A', '#A3E68C', '#5FD1B4', '#56B4E0'] },
  { id: 'senja', name: 'Senja Jakarta', stops: ['#FFD6A0', '#FFA79E', '#F68DB6', '#B58FF2'] }
];

export const DEFAULT_SCHEME: SchemeId = 'reef';
const SCHEME_KEY = 'v2-scheme';
const MODE_KEY = 'v2-mode';

/**
 * Builds the inline <head> prepaint script using the admin-configured default theme & scheme
 * so visitors immediately get the configured look with zero FOUC, while still honoring any
 * explicit preference a returning visitor toggled in localStorage.
 */
export function buildPrepaintScript(
  defaultTheme: 'light' | 'dark' | 'system' = 'light',
  defaultScheme: SchemeId = DEFAULT_SCHEME
): string {
  const safeScheme = SCHEMES.some((s) => s.id === defaultScheme) ? defaultScheme : DEFAULT_SCHEME;
  const safeTheme = defaultTheme === 'light' || defaultTheme === 'dark' || defaultTheme === 'system' ? defaultTheme : 'light';
  const defaultThemeFallback = safeTheme === 'system' ? '' : `else{d.dataset.theme='${safeTheme}';}`;
  return `(function(){try{var d=document.documentElement;var s=localStorage.getItem('${SCHEME_KEY}');d.dataset.scheme=s||'${safeScheme}';var m=localStorage.getItem('${MODE_KEY}');if(m==='light'||m==='dark'){d.dataset.theme=m;}${defaultThemeFallback}}catch(e){document.documentElement.dataset.scheme='${safeScheme}';}})();`;
}

/**
 * Default prepaint script (used in admin or when no site settings override is passed).
 */
export const PREPAINT_SCRIPT = buildPrepaintScript('system', DEFAULT_SCHEME);

function createAppearance() {
  let scheme = $state<SchemeId>(DEFAULT_SCHEME);
  let mode = $state<Mode>('light');

  const systemDark = () =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    get scheme() { return scheme; },
    get schemeName() { return SCHEMES.find((s) => s.id === scheme)?.name ?? ''; },
    get mode() { return mode; },
    get dark() { return mode === 'dark'; },

    init(defaults?: { defaultTheme?: 'light' | 'dark' | 'system'; defaultScheme?: SchemeId }) {
      const fallbackScheme =
        defaults?.defaultScheme && SCHEMES.some((s) => s.id === defaults.defaultScheme)
          ? defaults.defaultScheme
          : DEFAULT_SCHEME;
      const fallbackTheme = defaults?.defaultTheme ?? 'system';

      const root = document.documentElement;
      let savedScheme: string | null = null;
      let savedMode: string | null = null;
      try {
        savedScheme = localStorage.getItem(SCHEME_KEY);
        savedMode = localStorage.getItem(MODE_KEY);
      } catch {}

      scheme =
        savedScheme && SCHEMES.some((s) => s.id === savedScheme)
          ? (savedScheme as SchemeId)
          : fallbackScheme;
      root.dataset.scheme = scheme;

      if (savedMode === 'dark' || savedMode === 'light') {
        mode = savedMode;
        root.dataset.theme = savedMode;
      } else if (fallbackTheme === 'dark' || fallbackTheme === 'light') {
        mode = fallbackTheme;
        root.dataset.theme = fallbackTheme;
      } else {
        delete root.dataset.theme;
        mode = systemDark() ? 'dark' : 'light';
      }

      const mq = matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => {
        if (!root.dataset.theme) mode = mq.matches ? 'dark' : 'light';
      };
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    },

    setScheme(id: SchemeId) {
      scheme = id;
      document.documentElement.dataset.scheme = id;
      try { localStorage.setItem(SCHEME_KEY, id); } catch {}
    },

    toggleMode() {
      mode = mode === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = mode;
      try { localStorage.setItem(MODE_KEY, mode); } catch {}
    },

    /** Applies updated site defaults only when the visitor has not saved an explicit override. */
    syncDefaults(defaults: { defaultTheme?: 'light' | 'dark' | 'system'; defaultScheme?: SchemeId }) {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      let savedScheme: string | null = null;
      let savedMode: string | null = null;
      try {
        savedScheme = localStorage.getItem(SCHEME_KEY);
        savedMode = localStorage.getItem(MODE_KEY);
      } catch {}

      if (!savedScheme && defaults.defaultScheme && SCHEMES.some((s) => s.id === defaults.defaultScheme)) {
        scheme = defaults.defaultScheme;
        root.dataset.scheme = scheme;
      }

      if (!savedMode) {
        if (defaults.defaultTheme === 'dark' || defaults.defaultTheme === 'light') {
          mode = defaults.defaultTheme;
          root.dataset.theme = defaults.defaultTheme;
        } else if (defaults.defaultTheme === 'system') {
          delete root.dataset.theme;
          mode = systemDark() ? 'dark' : 'light';
        }
      }
    },

    /** Clears any saved browser override and immediately previews the newly saved site defaults. */
    applyDefaults(defaults: { defaultTheme?: 'light' | 'dark' | 'system'; defaultScheme?: SchemeId }) {
      if (typeof document === 'undefined') return;
      try {
        localStorage.removeItem(SCHEME_KEY);
        localStorage.removeItem(MODE_KEY);
      } catch {}
      this.syncDefaults(defaults);
    }
  };
}

export const appearance = createAppearance();
