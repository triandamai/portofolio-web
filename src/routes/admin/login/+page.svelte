<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Card, Icon, Shape } from '$lib/v2';

  let { data, form } = $props();

  let showPassword = $state(false);
  let submitting = $state(false);
</script>

<svelte:head>
  <title>Admin Sign In · Trian Damai</title>
</svelte:head>

<Card variant="filled" radius="var(--r-xxl) var(--r-xxl) var(--r-xxl) var(--r-md)" class="login-card">
  <div class="head">
    <Shape name="clover4" size="48px" color="var(--grad)">
      <span class="lock-ico"><Icon name="lock" size={22} /></span>
    </Shape>
    <div>
      <h1>Admin</h1>
      <p>Sign in to view analytics and manage blog posts.</p>
    </div>
  </div>

  {#if !data.configured}
    <div class="alert error" role="alert">
      <Icon name="error" size={20} />
      <span>Set the <code>ADMIN_PASSWORD</code> environment variable on the server to enable admin sign-in.</span>
    </div>
  {:else}
    {#if data.isUsingDefaultPassword}
      <div class="alert info" role="status">
        <Icon name="info" size={20} />
        <span>Dev mode: default password is <code>admin</code>.</span>
      </div>
    {/if}

    {#if form?.error}
      <div class="alert error" role="alert">
        <Icon name="error" size={20} />
        <span>{form.error}</span>
      </div>
    {/if}

    <form
      method="POST"
      use:enhance={() => {
        submitting = true;
        return async ({ update }) => {
          submitting = false;
          await update();
        };
      }}
    >
      <input type="hidden" name="next" value={data.next} />

      <div class="field">
        <label for="admin-password">Password <span aria-hidden="true">*</span></label>
        <div class="pw-wrap">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autocomplete="current-password"
            required
            aria-invalid={form?.error ? 'true' : undefined}
            enterkeyhint="done"
          />
          <button
            type="button"
            class="pw-toggle"
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onclick={() => (showPassword = !showPassword)}
          >
            <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={20} />
          </button>
        </div>
      </div>

      <Button type="submit" variant="filled" size="md" icon="login" disabled={submitting} class="submit-btn">
        {submitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  {/if}

  <a class="back" href="/"><Icon name="arrow_back" size={18} /> Back to portfolio</a>
</Card>

<style>
  :global(.login-card) {
    width: min(100%, 440px);
    padding: clamp(24px, 4vw, 40px);
    gap: 24px;
  }
  .head { display: flex; align-items: center; gap: 16px; }
  .lock-ico { display: grid; place-items: center; color: var(--hero-ink); }
  h1 {
    font-family: var(--font-display); font-size: clamp(2rem, 5vw, 2.8rem);
    line-height: 1; letter-spacing: -.03em; font-weight: 850;
    font-variation-settings: 'wdth' 55, 'wght' 850, 'opsz' 72;
  }
  .head p { color: var(--on-surface-v); font-size: 14.5px; margin-top: 4px; }

  .alert {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 12px 14px; border-radius: var(--r-md); font-size: 13.5px; line-height: 1.45;
  }
  .alert.error { background: var(--tertiary-c); color: var(--on-tertiary-c); }
  .alert.info { background: var(--primary-c); color: var(--on-primary-c); }
  .alert code {
    font-family: var(--font-mono); font-size: 12.5px;
    background: color-mix(in srgb, currentColor 12%, transparent);
    padding: 1px 6px; border-radius: var(--r-xs);
  }

  form { display: flex; flex-direction: column; gap: 20px; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  label { font-size: 14px; font-weight: 600; color: var(--on-surface); }
  .pw-wrap { position: relative; display: flex; align-items: center; }
  input {
    width: 100%; min-height: 52px; font: 400 max(1rem, 1em)/1.5 var(--font-body);
    color: var(--on-surface); background: var(--surface);
    border: 0; border-radius: var(--r-md);
    box-shadow: inset 0 0 0 1px var(--outline);
    padding: 12px 48px 12px 16px;
    transition: box-shadow .2s, border-radius .35s var(--spring-fast);
  }
  input:hover { box-shadow: inset 0 0 0 1px var(--on-surface); }
  input:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--primary); }
  input:user-invalid { box-shadow: inset 0 0 0 2px var(--tertiary); }
  .pw-toggle {
    position: absolute; right: 6px; width: 40px; height: 40px;
    display: grid; place-items: center; border: 0; background: transparent;
    color: var(--on-surface-v); border-radius: var(--r-full); cursor: pointer;
  }
  .pw-toggle:hover { background: color-mix(in srgb, var(--on-surface) 8%, transparent); color: var(--on-surface); }

  :global(.submit-btn) { width: 100%; }
  .back {
    display: inline-flex; align-items: center; gap: 6px; width: fit-content;
    font-size: 14px; font-weight: 500; color: var(--on-surface-v); text-decoration: none;
  }
  .back:hover { color: var(--primary); }
</style>
