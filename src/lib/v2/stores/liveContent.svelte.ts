import type { Post } from '$lib/content/blog';
import type {
  ManagedExperience,
  ManagedProject,
  ManagedTrail,
  SiteSettings
} from '$lib/content/portfolio-types';

interface LiveContentPayload {
  live?: boolean;
  settings?: SiteSettings;
  projects?: ManagedProject[];
  experiences?: ManagedExperience[];
  trails?: ManagedTrail[];
  posts?: Post[];
}

class LiveContentStore {
  settings = $state<SiteSettings | null>(null);
  projects = $state<ManagedProject[] | null>(null);
  experiences = $state<ManagedExperience[] | null>(null);
  trails = $state<ManagedTrail[] | null>(null);
  posts = $state<Post[] | null>(null);

  private started = false;
  private inFlight = false;

  clear() {
    this.settings = null;
    this.projects = null;
    this.experiences = null;
    this.trails = null;
    this.posts = null;
    this.started = false;
  }

  hydrate(enabled: boolean, options: { force?: boolean } = {}) {
    if (!enabled || typeof window === 'undefined') return;
    const force = Boolean(options.force);
    if (force) {
      this.clear();
    } else if (this.started || this.inFlight) {
      return;
    }
    this.started = true;

    const run = async () => {
      if (this.inFlight) return;
      this.inFlight = true;
      try {
        const url = force ? `/api/content?fresh=${Date.now()}` : '/api/content';
        const res = await fetch(url, force ? { cache: 'no-store' } : undefined);
        if (!res.ok) return;
        const data = (await res.json()) as LiveContentPayload;
        if (!data.live) return;
        if (data.settings) this.settings = data.settings;
        if (Array.isArray(data.projects)) this.projects = data.projects;
        if (Array.isArray(data.experiences)) this.experiences = data.experiences;
        if (Array.isArray(data.trails)) this.trails = data.trails;
        if (Array.isArray(data.posts)) this.posts = data.posts;
      } catch {
        // Non-blocking background sync: silently keep SSR data on failure
      } finally {
        this.inFlight = false;
      }
    };

    if (force) {
      void run();
      return;
    }

    const schedule = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    if (typeof schedule === 'function') {
      schedule(
        () => {
          void run();
        },
        { timeout: 1000 }
      );
    } else {
      window.setTimeout(() => {
        void run();
      }, 0);
    }
  }
}

export const liveContent = new LiveContentStore();
