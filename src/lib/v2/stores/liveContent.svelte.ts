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

  hydrate(enabled: boolean) {
    if (!enabled || this.started || typeof window === 'undefined') return;
    this.started = true;

    const run = async () => {
      try {
        const res = await fetch('/api/content');
        if (!res.ok) return;
        const data = (await res.json()) as LiveContentPayload;
        if (!data.live) return;
        if (data.settings) this.settings = data.settings;
        if (Array.isArray(data.projects)) this.projects = data.projects;
        if (Array.isArray(data.experiences)) this.experiences = data.experiences;
        if (Array.isArray(data.trails)) this.trails = data.trails;
        if (Array.isArray(data.posts)) this.posts = data.posts;
      } catch {
        // Non-blocking background sync: silently keep SSR defaults on failure
      }
    };

    const schedule = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (typeof schedule === 'function') {
      schedule(() => {
        void run();
      });
    } else {
      window.setTimeout(() => {
        void run();
      }, 0);
    }
  }
}

export const liveContent = new LiveContentStore();
