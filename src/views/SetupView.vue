<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Password from 'primevue/password';
import Select from 'primevue/select';
import { setupApi } from '@/api/setup';
import SetupPluginsStep from '@/components/SetupPluginsStep.vue';
import { TIMEZONES } from '@/constants/timezones';
import { useAuthStore } from '@/stores/auth';
import { useThemeStore } from '@/stores/theme';
import { markSetupDone } from '@/router';
import logoPurpleDark from '@/assets/logo/ares-wordmark-purple-dark.svg';
import logoPurpleLight from '@/assets/logo/ares-wordmark-purple-light.svg';

const router = useRouter();
const auth = useAuthStore();
const theme = useThemeStore();
const logo = computed(() => (theme.theme === 'light' ? logoPurpleDark : logoPurpleLight));

const step = ref('1');
const STEPS = [
  { value: '1', label: 'Verify' },
  { value: '2', label: 'Administrator' },
  { value: '3', label: 'Platform' },
  { value: '4', label: 'Organization' },
  { value: '5', label: 'Plugins' },
];
const bootstrapToken = ref('');
const email = ref('');
const displayName = ref('');
const password = ref('');
const passwordRepeat = ref('');
const timezone = ref('UTC');
const publicUrl = ref('');
const orgName = ref('');
const orgSlug = ref('');
const orgSlugTouched = ref(false);
const warnings = ref<string[]>([]);

const busy = ref(false);
const error = ref<string | null>(null);

const MIN_PASSWORD = 12;
const emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()));
const adminValid = computed(
  () =>
    emailValid.value &&
    displayName.value.trim().length >= 2 &&
    password.value.length >= MIN_PASSWORD &&
    password.value === passwordRepeat.value,
);
const SLUG_RE = /^(?!new$)(?![0-9]+$)[a-z0-9][a-z0-9-]{1,62}$/;
function slugify(v: string) {
  return v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 63);
}
function onOrgName() {
  if (!orgSlugTouched.value) orgSlug.value = slugify(orgName.value);
}
// Both blank = skip the organization; one without the other, or a bad slug, blocks finishing.
const orgBlank = computed(() => !orgName.value.trim() && !orgSlug.value.trim());
const orgValid = computed(() => orgBlank.value || (!!orgName.value.trim() && SLUG_RE.test(orgSlug.value)));
const publicUrlValid = computed(() => !publicUrl.value.trim() || /^https?:\/\/\S+$/.test(publicUrl.value.trim()));

onMounted(async () => {
  try {
    const s = await setupApi.status();
    timezone.value = TIMEZONES.includes(s.suggestedTimezone) ? s.suggestedTimezone : 'UTC';
    publicUrl.value = s.suggestedPublicUrl ?? '';
    warnings.value = s.warnings ?? [];
  } catch {
    // Keep the defaults; the final call reports any connectivity problem.
  }
});

function message(e: unknown, fallback: string): string {
  const data = (e as any)?.response?.data;
  return data?.message ?? data?.detail ?? data?.title ?? fallback;
}

async function verifyToken() {
  error.value = null;
  busy.value = true;
  try {
    await setupApi.verify(bootstrapToken.value.trim());
    step.value = '2';
  } catch (e) {
    error.value = (e as any)?.response?.status === 403
      ? 'That token is not valid. Copy it again from the server log.'
      : message(e, 'Could not verify the token.');
  } finally {
    busy.value = false;
  }
}

async function finish() {
  error.value = null;
  busy.value = true;
  try {
    const session = await setupApi.complete({
      bootstrapToken: bootstrapToken.value.trim(),
      admin: { email: email.value.trim(), displayName: displayName.value.trim(), password: password.value },
      timezone: timezone.value,
      publicUrl: publicUrl.value.trim(),
      organization: orgBlank.value ? undefined : { name: orgName.value.trim(), slug: orgSlug.value },
    });
    auth.applySession(session);
    markSetupDone();
    // The administrator now exists and is signed in, so the plugin step can use the normal,
    // authenticated plugin endpoints.
    step.value = '5';
  } catch (e) {
    error.value = message(e, 'Setup failed.');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="setup-page">
    <div class="setup-card">
      <div class="setup-logo-row">
        <img class="setup-logo" :src="logo" alt="ARES" />
        <span class="ares-beta-badge">Beta</span>
      </div>
      <h1 class="setup-title">Welcome to Ares</h1>
      <p class="setup-sub">Let’s set up this instance. It takes a minute.</p>

      <ol class="setup-steps">
        <li v-for="s in STEPS" :key="s.value" :class="{ active: step === s.value, done: step > s.value }">
          <span class="setup-step-dot">{{ s.value }}</span>{{ s.label }}
        </li>
      </ol>

      <div>
          <template v-if="step === '1'">
            <form class="setup-form" @submit.prevent="verifyToken">
              <p class="setup-hint">
                To make sure only you can set up this instance, Ares printed a one-time bootstrap token
                in its server log when it started. Look for “Ares has not been set up yet” (for Docker:
                <code>docker compose logs ares-api</code>).
              </p>
              <div class="form-field">
                <label for="token">Bootstrap token</label>
                <InputText id="token" v-model="bootstrapToken" autocomplete="off" spellcheck="false" class="w-full" />
              </div>
              <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
              <div class="setup-actions">
                <Button type="submit" label="Continue" :loading="busy" :disabled="!bootstrapToken.trim()" />
              </div>
            </form>
          </template>

          <template v-else-if="step === '2'">
            <form class="setup-form" @submit.prevent="step = '3'">
              <p class="setup-hint">The first administrator has full control of the platform.</p>
              <div class="form-field">
                <label for="name">Name</label>
                <InputText id="name" v-model="displayName" autocomplete="name" class="w-full" />
              </div>
              <div class="form-field">
                <label for="email">Email</label>
                <InputText id="email" v-model="email" type="email" autocomplete="email" class="w-full" />
              </div>
              <div class="form-field">
                <label for="pw">Password</label>
                <Password input-id="pw" v-model="password" :feedback="false" toggle-mask class="w-full" input-class="w-full" />
                <small class="setup-note">At least {{ MIN_PASSWORD }} characters.</small>
              </div>
              <div class="form-field">
                <label for="pw2">Repeat password</label>
                <Password input-id="pw2" v-model="passwordRepeat" :feedback="false" toggle-mask class="w-full" input-class="w-full" />
                <small v-if="passwordRepeat && password !== passwordRepeat" class="setup-error">Passwords do not match.</small>
              </div>
              <div class="setup-actions">
                <Button type="button" label="Back" severity="secondary" @click="step = '1'" />
                <Button type="submit" label="Continue" :disabled="!adminValid" />
              </div>
            </form>
          </template>

          <template v-else-if="step === '3'">
            <form class="setup-form" @submit.prevent="step = '4'">
              <div class="form-field">
                <label>Timezone</label>
                <Select v-model="timezone" :options="TIMEZONES" filter filterPlaceholder="Search timezone…" class="w-full" />
                <small class="setup-note">Used for scheduled task windows and cron expressions.</small>
              </div>
              <div class="form-field">
                <label for="url">Public URL</label>
                <InputText id="url" v-model="publicUrl" placeholder="https://ares.example.com" class="w-full" />
                <small v-if="!publicUrlValid" class="setup-error">Must start with http:// or https://.</small>
                <small v-else class="setup-note">
                  Where users reach Ares. Used in notification links and agent installers. Optional.
                </small>
              </div>
              <div class="setup-actions">
                <Button type="button" label="Back" severity="secondary" @click="step = '2'" />
                <Button type="submit" label="Continue" :disabled="!publicUrlValid || !timezone" />
              </div>
            </form>
          </template>
          <template v-else-if="step === '4'">
            <form class="setup-form" @submit.prevent="finish">
              <p class="setup-hint">
                Optionally create your first customer organization now. Leave it empty to do it later.
              </p>
              <div class="form-field">
                <label for="org-name">Organization name</label>
                <InputText id="org-name" v-model="orgName" class="w-full" @input="onOrgName" />
              </div>
              <div class="form-field">
                <label for="org-slug">Code</label>
                <InputText id="org-slug" v-model="orgSlug" class="w-full" @input="orgSlugTouched = true" />
                <small v-if="orgSlug && !SLUG_RE.test(orgSlug)" class="setup-error">
                  Lowercase letters, digits and hyphens, 2-63 characters, not only digits.
                </small>
                <small v-else class="setup-note">Short identifier used in URLs and codes, e.g. acme.</small>
              </div>
              <Message v-for="w in warnings" :key="w" severity="warn" :closable="false">{{ w }}</Message>
              <Message v-if="error" severity="error" :closable="false">{{ error }}</Message>
              <div class="setup-actions">
                <Button type="button" label="Back" severity="secondary" :disabled="busy" @click="step = '3'" />
                <Button type="submit" label="Complete setup" icon="pi pi-check" :loading="busy" :disabled="!orgValid" />
              </div>
            </form>
          </template>
          <SetupPluginsStep v-else @done="router.replace('/dashboard')" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.setup-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ares-bg);
  padding: 2rem;
}
.setup-card {
  width: 100%;
  max-width: 38rem;
  background: var(--ares-surface);
  border: 1px solid var(--ares-border);
  border-radius: var(--ares-radius);
  padding: 2rem 2.25rem;
}
.setup-logo-row { display: flex; align-items: flex-start; gap: 0.5rem; margin-bottom: 1.25rem; }
.setup-logo { height: 44px; width: auto; }
.setup-title { font-size: 1.5rem; font-weight: 700; color: var(--ares-text); margin: 0 0 0.25rem; }
.setup-sub { color: var(--ares-text-muted); margin: 0 0 1.5rem; font-size: 0.9rem; }
.setup-steps { display: flex; flex-wrap: wrap; gap: 0.5rem 1.1rem; list-style: none; padding: 0; margin: 0 0 0.5rem; font-size: 0.85rem; color: var(--ares-text-muted); }
.setup-steps li { display: flex; align-items: center; gap: 0.5rem; }
.setup-step-dot { display: inline-flex; align-items: center; justify-content: center; width: 1.6rem; height: 1.6rem; border-radius: 50%; border: 1px solid var(--ares-border); font-size: 0.75rem; }
.setup-steps li.active { color: var(--ares-text); font-weight: 600; }
.setup-steps li.active .setup-step-dot { background: #4141a2; border-color: #4141a2; color: #fff; }
.setup-steps li.done .setup-step-dot { border-color: #4141a2; color: #4141a2; }
.setup-form { display: flex; flex-direction: column; gap: 1.1rem; padding-top: 1rem; }
.setup-hint { font-size: 0.85rem; line-height: 1.5; color: var(--ares-text-2); margin: 0; }
.form-field { display: flex; flex-direction: column; gap: 0.35rem; }
.form-field label { font-size: 0.83rem; font-weight: 500; color: var(--ares-text-2); }
.setup-note { color: var(--ares-text-muted); font-size: 0.75rem; }
.setup-error { color: var(--ares-error); font-size: 0.75rem; }
.setup-actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
</style>
