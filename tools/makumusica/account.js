const accountPath = '/api/v1/account';
const defaultReturnPath = '/#/account';
const signInEndpoint = '/signin-with-chatgpt';
const signOutEndpoint = '/signout-with-chatgpt';
const reservedAuthPaths = new Set([signInEndpoint, signOutEndpoint, '/callback']);
const handlePattern = /^[a-z0-9][a-z0-9_-]{2,31}$/;

function authPath(endpoint, returnTo) {
  let safePath = defaultReturnPath;

  if (typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')) {
    try {
      const internalOrigin = 'https://studio.invalid';
      const url = new URL(returnTo, internalOrigin);
      if (url.origin === internalOrigin && !reservedAuthPaths.has(url.pathname)) {
        safePath = `${url.pathname}${url.search}${url.hash}`;
      }
    } catch {
      // Use the Account route if the requested return path cannot be parsed.
    }
  }

  return `${endpoint}?return_to=${encodeURIComponent(safePath)}`;
}

export function studioSignInPath(returnTo = defaultReturnPath) {
  return authPath(signInEndpoint, returnTo);
}

export function studioSignOutPath(returnTo = defaultReturnPath) {
  return authPath(signOutEndpoint, returnTo);
}

function studioError(message, status, code) {
  const error = new Error(message);
  error.status = status;
  if (typeof code === 'string') error.code = code;
  return error;
}

export async function requestStudio(path, { method = 'GET', body, signal } = {}) {
  if (typeof path !== 'string' || !path.startsWith('/api/v1/')) {
    throw new TypeError('Expected a Studio API path.');
  }

  const url = new URL(path, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/v1/') || url.hash) {
    throw new TypeError('Expected a same-origin Studio API path.');
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const serialized = body === undefined ? undefined : JSON.stringify(body);
  let response;
  try {
    response = await fetch(url.pathname + url.search, {
      method,
      headers,
      body: serialized,
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'error',
      signal,
    });
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw error;
    throw studioError('Could not reach the Studio. Please try again.', 0);
  }

  let payload;
  const type = response.headers.get('content-type') || '';
  if (type.includes('/json') || type.includes('+json')) {
    try {
      payload = await response.json();
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error;
      throw studioError('The Studio returned an unreadable response.', response.ok ? 502 : response.status);
    }
  }

  if (!response.ok) {
    const message = payload?.error || payload?.message;
    const fallback = response.status === 401
      ? 'Sign in to continue.'
      : 'The Studio could not complete this request. Please try again.';
    throw studioError(typeof message === 'string' ? message : fallback, response.status, payload?.code);
  }
  if (payload === undefined) {
    throw studioError('This Studio feature is unavailable here.', 503);
  }
  return payload;
}

function readAccount(payload) {
  if (typeof payload?.authenticated !== 'boolean' ||
      (payload.profile !== null && (
        !payload.authenticated ||
        typeof payload.profile?.handle !== 'string' ||
        typeof payload.profile.displayName !== 'string'
      ))) {
    throw studioError('The Studio returned an unreadable account response.', 502);
  }
  return payload;
}

export function createAccount({ root }) {
  const controller = new AbortController();
  const { signal } = controller;
  root.innerHTML = `
    <section class="account-panel" aria-labelledby="studio-account-title">
      <header class="account-heading">
        <h1 id="studio-account-title">Account</h1>
        <p>Sign in to join shared discussions in the Studio.</p>
      </header>
      <div class="account-card">
        <p class="account-status" role="status"></p>
        <div data-account-body></div>
      </div>
    </section>
  `;

  const status = root.querySelector('.account-status');
  const content = root.querySelector('[data-account-body]');

  function link(label, path, className) {
    const anchor = document.createElement('a');
    anchor.textContent = label;
    anchor.href = path;
    anchor.target = '_top';
    anchor.className = className;
    return anchor;
  }

  function renderSignedOut() {
    status.textContent = '';
    content.innerHTML = `
      <h2>Sign in to the Studio</h2>
      <p>Use your ChatGPT account to create a Studio profile. You can still practise and browse public discussions without signing in.</p>
    `;
    content.append(link('Sign in with ChatGPT', studioSignInPath(), 'button button-primary'));
  }

  function renderProfile(profile) {
    status.textContent = '';
    content.innerHTML = `
      <h2 data-account-profile-title></h2>
      <p>Your display name and handle identify you in shared discussions.</p>
      <form class="account-form">
        <label>
          <span>Display name</span>
          <input name="displayName" type="text" autocomplete="nickname" maxlength="80" required>
        </label>
        <label>
          <span>Handle</span>
          <input name="handle" type="text" autocapitalize="none" autocomplete="username"
            spellcheck="false" minlength="3" maxlength="32" aria-describedby="studio-handle-help" required>
        </label>
        <p class="account-hint" id="studio-handle-help">Use 3–32 letters, numbers, underscores, or hyphens. Start with a letter or number.</p>
        <p class="account-error" role="alert"></p>
        <div class="account-actions">
          <button class="button button-primary" type="submit"></button>
        </div>
      </form>
    `;

    const heading = content.querySelector('[data-account-profile-title]');
    const form = content.querySelector('form');
    const name = form.elements.displayName;
    const handle = form.elements.handle;
    const errorMessage = form.querySelector('.account-error');
    const submit = form.querySelector('button[type="submit"]');
    const actions = form.querySelector('.account-actions');
    actions.append(link('Sign out', studioSignOutPath(), 'button button-outline'));

    function updateProfile(record) {
      heading.textContent = record ? 'Edit your profile' : 'Create your profile';
      name.value = record?.displayName ?? '';
      handle.value = record?.handle ?? '';
      submit.textContent = record ? 'Save changes' : 'Create profile';
    }

    updateProfile(profile);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submit.disabled) return;

      errorMessage.textContent = '';
      status.textContent = '';
      const displayName = name.value.trim();
      const normalizedHandle = handle.value.trim().toLowerCase();
      if (!displayName) {
        errorMessage.textContent = 'Enter a display name.';
        name.focus();
        return;
      }
      if (!handlePattern.test(normalizedHandle)) {
        errorMessage.textContent = 'Enter a handle with the format shown above.';
        handle.focus();
        return;
      }

      const buttonLabel = submit.textContent;
      submit.textContent = 'Saving…';
      for (const field of [name, handle, submit]) field.disabled = true;

      try {
        const saved = readAccount(await requestStudio(accountPath, {
          method: 'POST',
          body: { handle: normalizedHandle, displayName },
          signal,
        }));
        if (signal.aborted) return;
        updateProfile(saved.profile);
        status.textContent = 'Profile saved.';
      } catch (error) {
        if (signal.aborted) return;
        if (error.status === 401) {
          renderSignedOut();
          status.textContent = 'Your session expired. Sign in again to continue.';
          return;
        }
        submit.textContent = buttonLabel;
        errorMessage.textContent = error.message;
      } finally {
        for (const field of [name, handle, submit]) field.disabled = false;
      }
    }, { signal });
  }

  async function loadAccount() {
    status.textContent = 'Loading your account…';
    content.replaceChildren();
    try {
      const result = readAccount(await requestStudio(accountPath, { signal }));
      if (signal.aborted) return;
      if (result.authenticated) renderProfile(result.profile);
      else renderSignedOut();
    } catch (error) {
      if (signal.aborted) return;
      status.textContent = error.status === 404 || error.status === 503
        ? 'Studio accounts are unavailable here. Practice and local drafts are still available.'
        : error.message;
      const retry = document.createElement('button');
      retry.className = 'button button-outline';
      retry.type = 'button';
      retry.textContent = 'Retry';
      retry.addEventListener('click', loadAccount, { signal, once: true });
      content.append(retry);
    }
  }

  void loadAccount();
  return () => controller.abort();
}
