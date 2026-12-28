const storageKey = "maku-studio.community.v1";

const sections = [
  { id: "forum", title: "The Forum", topics: "Discussion · Feedback", detail: "Start a conversation about learning, plateaus, gear, or how the studio could work better." },
  { id: "walls", title: "Walls", topics: "Music · Listings", detail: "Keep practice notes, save a recording link, or draft an item listing." },
  { id: "competitions", title: "Competitions", topics: "Entries · Voting · Coins", detail: "Explore event formats and practise with a sample entry prompt." },
];

const categories = {
  learning: "Learning",
  plateaus: "Practice plateaus",
  gear: "Gear",
  feedback: "Studio feedback",
};

const examples = [
  { id: "sample-slow-practice", category: "learning", title: "What changes when you practise a phrase slowly?", body: "Choose four bars you know well. Slow them down enough to hear each attack, then write down something you missed at tempo." },
  { id: "sample-plateau", category: "plateaus", title: "Finding the next step after a plateau", body: "When a passage feels stuck, do you change the fingering, the rhythm, or the size of the passage first?" },
  { id: "sample-setup", category: "gear", title: "A setup you can practise with at home", body: "What is the smallest recording setup that still lets you hear your pitch and timing clearly?" },
  { id: "sample-feedback", category: "feedback", title: "What would help you plan two instruments?", body: "Think of one small change that would make it easier to switch instruments within the same practice week." },
];

const wallKinds = {
  note: "Practice note",
  link: "Recording link",
  listing: "Item listing",
};

const challenges = [
  { id: "slow-blues", title: "One chorus, slow blues", detail: "Record one chorus at 60 BPM and listen for where your phrases land." },
  { id: "three-four", title: "Three over four", detail: "Keep a quarter-note pulse while you play a repeating three-note phrase." },
];

function storedData() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

function records(value, isRecord) {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function hasBody(value) {
  return value && typeof value.id === "string" && typeof value.body === "string";
}

function readState() {
  const data = storedData();
  return {
    posts: records(data.posts, hasBody),
    bookmarks: records(data.bookmarks, (id) => typeof id === "string"),
    threads: records(data.threads, (thread) => hasBody(thread) && typeof thread.title === "string"),
    replies: records(data.replies, (reply) => hasBody(reply) && typeof reply.threadId === "string"),
    competitionEntries: records(data.competitionEntries, hasBody),
  };
}

function persist(fields, toast, message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...storedData(), ...fields }));
    toast(message);
  } catch {
    toast("Browser storage is unavailable. This change lasts until you leave the page.");
  }
}

function textElement(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function pressButton(label, className = "scene-button") {
  const button = textElement("button", label, className);
  button.type = "button";
  return button;
}

function timeLabel(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.valueOf())) return null;
  const label = textElement("time", new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date), "scene-post-date");
  label.dateTime = date.toISOString();
  return label;
}

function safeLink(value) {
  if (!value || typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function fieldValue(field, requiredMessage) {
  const value = field.value.trim();
  if (!value && requiredMessage) {
    field.setCustomValidity(requiredMessage);
    field.reportValidity();
    return null;
  }
  return value;
}

function linkValue(field) {
  const value = field.value.trim();
  if ((value && !safeLink(value)) || (!value && field.required)) {
    field.setCustomValidity("Enter a link that begins with https:// or http://.");
    field.reportValidity();
    return null;
  }
  return value;
}

function clearValidation(event) {
  event.target.setCustomValidity?.("");
}

function newEntry(body) {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  return { id, body, date: new Date().toISOString() };
}

function communityShell(root, section) {
  const current = sections.find((item) => item.id === section);
  const forumDrafts = section === "forum";
  const description = {
    forum: "Discussion and feedback drafts stay in this browser.",
    walls: "Save practice notes, music links, and items for sale in this browser.",
    competitions: "Try a sample challenge and save a practice entry in this browser.",
  }[current?.id] || "Nobody learns an instrument alone for long.";
  root.innerHTML = `
    <div class="scene-panel">
      <header class="scene-header">
        <h1>${forumDrafts ? "Forum drafts" : current?.title || "Community"}</h1>
        <p>${description}</p>
      </header>
      <nav class="scene-community-nav" aria-label="Community sections">
        <a href="#/community" ${current ? "" : 'aria-current="page"'}>Overview</a>
        ${sections.map(({ id, title }) => `<a href="#/community/${id}" ${current?.id === id && !forumDrafts ? 'aria-current="page"' : ""}>${title}</a>`).join("")}
        ${forumDrafts ? '<a href="#/community/forum/drafts" aria-current="page">Drafts on this device</a>' : ""}
      </nav>
      <div class="scene-community-content"></div>
    </div>
  `;
  return root.querySelector(".scene-community-content");
}

function renderOverview(content) {
  content.innerHTML = `
    <div class="scene-grid scene-community-overview">
      ${sections.map(({ id, title, topics, detail }) => `
        <article class="scene-card">
          <h2><a class="scene-community-link" href="#/community/${id}">${title}</a></h2>
          <p class="scene-subtitle">${topics}</p>
          <p>${detail}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function renderForum(content, state, toast, signal) {
  const options = Object.entries(categories).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  content.innerHTML = `
    <section class="scene-section" aria-labelledby="scene-thread-heading">
      <h2 id="scene-thread-heading">Threads</h2>
      <div class="scene-filters">
        <label>Category <select data-thread-filter><option value="">All categories</option>${options}</select></label>
      </div>
      <div class="scene-thread-list" data-threads></div>
    </section>
    <section class="scene-section" aria-labelledby="scene-thread-draft-heading">
      <h2 id="scene-thread-draft-heading">Start a discussion</h2>
      <form class="scene-form" data-thread-form>
        <label>Category <select name="category">${options}</select></label>
        <label>Title <input name="title" maxlength="100" required></label>
        <label>Message <textarea name="body" rows="4" maxlength="1000" required></textarea></label>
        <div class="scene-actions"><button class="scene-button scene-primary" type="submit">Save thread draft</button></div>
      </form>
    </section>
  `;
  const list = content.querySelector("[data-threads]");
  const form = content.querySelector("[data-thread-form]");
  const filter = content.querySelector("[data-thread-filter]");

  function renderThreads(openId) {
    list.replaceChildren();
    const drafts = [...state.threads, ...examples];
    const visible = drafts.filter((thread) => !filter.value || filter.value === thread.category);
    if (visible.length === 0) list.append(textElement("p", "No saved or sample threads in this category."));

    for (const thread of visible) {
      const sample = examples.includes(thread);
      const replies = state.replies.filter((reply) => reply.threadId === thread.id);
      const detail = document.createElement("details");
      detail.className = "scene-card scene-thread";
      detail.dataset.thread = thread.id;
      detail.open = openId === thread.id;
      const summary = textElement("summary", thread.title, "scene-thread-title");
      const meta = textElement("span", `${categories[thread.category] || "Learning"} · ${sample ? "Sample topic" : "Local draft"}`, "scene-thread-meta");
      summary.append(meta);
      detail.append(summary, textElement("p", thread.body, "scene-post-text"));
      if (replies.length) {
        const replyList = document.createElement("ul");
        replyList.className = "scene-replies";
        for (const reply of replies) {
          const item = textElement("li", "", "scene-reply");
          const date = timeLabel(reply.date);
          if (date) item.append(date);
          item.append(textElement("p", reply.body, "scene-post-text"));
          const remove = pressButton("Delete reply", "scene-button scene-quiet");
          remove.dataset.deleteReply = reply.id;
          item.append(remove);
          replyList.append(item);
        }
        detail.append(replyList);
      }

      const replyForm = document.createElement("form");
      replyForm.className = "scene-form";
      replyForm.dataset.threadReply = "";
      replyForm.innerHTML = `
        <label>Reply draft <textarea name="body" rows="2" maxlength="800" required></textarea></label>
        <div class="scene-actions"><button type="submit" class="scene-button">Save reply</button></div>
      `;
      if (!sample) {
        const remove = pressButton("Delete thread draft", "scene-button scene-quiet");
        remove.dataset.deleteThread = "";
        replyForm.querySelector(".scene-actions").append(remove);
      }
      detail.append(replyForm);
      list.append(detail);
    }
  }

  function focusThread(id, selector) {
    [...list.querySelectorAll("[data-thread]")].find((thread) => thread.dataset.thread === id)?.querySelector(selector)?.focus();
  }

  filter.addEventListener("change", () => renderThreads(), { signal });
  content.addEventListener("input", clearValidation, { signal });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = fieldValue(form.elements.title, "Enter a title for this thread.");
    if (title === null) return;
    const body = fieldValue(form.elements.body, "Enter a message for this thread.");
    if (body === null) return;
    const thread = { ...newEntry(body), title, category: form.elements.category.value };
    state.threads.unshift(thread);
    persist({ threads: state.threads }, toast, "Thread draft saved on this device.");
    form.reset();
    filter.value = "";
    renderThreads(thread.id);
    focusThread(thread.id, "summary");
  }, { signal });

  list.addEventListener("submit", (event) => {
    const replyForm = event.target.closest("[data-thread-reply]");
    if (!replyForm) return;
    event.preventDefault();
    const body = fieldValue(replyForm.elements.body, "Enter a reply before saving.");
    if (body === null) return;
    const threadId = replyForm.closest("[data-thread]").dataset.thread;
    state.replies.push({ ...newEntry(body), threadId });
    persist({ replies: state.replies }, toast, "Reply draft saved on this device.");
    renderThreads(threadId);
    focusThread(threadId, "textarea");
  }, { signal });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-thread], [data-delete-reply]");
    if (!button) return;
    const threadId = button.closest("[data-thread]").dataset.thread;
    if (button.hasAttribute("data-delete-thread")) {
      state.threads = state.threads.filter((thread) => thread.id !== threadId);
      state.replies = state.replies.filter((reply) => reply.threadId !== threadId);
      persist({ threads: state.threads, replies: state.replies }, toast, "Thread and its reply drafts deleted.");
      renderThreads();
      form.elements.title.focus();
    } else {
      state.replies = state.replies.filter((reply) => reply.id !== button.dataset.deleteReply);
      persist({ replies: state.replies }, toast, "Reply draft deleted.");
      renderThreads(threadId);
      focusThread(threadId, "textarea");
    }
  }, { signal });

  renderThreads();
}

function renderWalls(content, state, toast, signal) {
  content.innerHTML = `
    <section class="scene-section" aria-labelledby="scene-wall-title">
      <h2 id="scene-wall-title">Your wall</h2>
      <form class="scene-form" data-wall-form>
        <label>Post type
          <select name="kind">
            <option value="note">Practice note</option>
            <option value="link">Recording link</option>
            <option value="listing">Item listing</option>
          </select>
        </label>
        <label data-wall-title hidden>Title <input name="title" maxlength="100" disabled></label>
        <label><span data-wall-body-label>Practice note</span><textarea name="body" rows="3" maxlength="600" required></textarea></label>
        <label data-wall-link><span>Recording link <span class="scene-optional" data-wall-optional>(optional)</span></span>
          <input type="url" name="link" maxlength="300" placeholder="https://">
        </label>
        <label data-wall-price hidden><span>Asking price <span class="scene-optional">(optional)</span></span>
          <input name="price" maxlength="40" disabled>
        </label>
        <div class="scene-actions">
          <button class="scene-button scene-primary" type="submit">Save to wall</button>
          <button class="scene-button" type="button" data-wall-cancel hidden>Cancel edit</button>
        </div>
      </form>
      <div class="scene-wall" data-wall></div>
    </section>
  `;
  const form = content.querySelector("[data-wall-form]");
  const wall = content.querySelector("[data-wall]");
  const fields = form.elements;
  let editingId;

  function updateFields() {
    const kind = fields.kind.value;
    const isNote = kind === "note";
    const isLink = kind === "link";
    const isListing = kind === "listing";
    form.querySelector("[data-wall-title]").hidden = isNote;
    fields.title.disabled = isNote;
    fields.title.required = !isNote;
    form.querySelector("[data-wall-body-label]").textContent = isNote ? "Practice note" : isLink ? "Description (optional)" : "Description";
    fields.body.required = !isLink;
    form.querySelector("[data-wall-link]").hidden = isListing;
    fields.link.disabled = isListing;
    fields.link.required = isLink;
    form.querySelector("[data-wall-optional]").hidden = isLink;
    form.querySelector("[data-wall-price]").hidden = !isListing;
    fields.price.disabled = !isListing;
    form.querySelector("[data-wall-cancel]").hidden = !editingId;
  }

  function renderWall() {
    wall.replaceChildren();
    if (state.posts.length === 0) wall.append(textElement("p", "Your saved posts will appear here."));
    for (const post of state.posts) {
      const card = textElement("article", "", "scene-card");
      const meta = textElement("div", "", "scene-card-meta");
      const date = timeLabel(post.date);
      meta.append(textElement("span", wallKinds[post.kind] || wallKinds.note));
      if (date) meta.append(date);
      card.append(meta);
      if (post.title) card.append(textElement("h3", post.title));
      if (post.body) card.append(textElement("p", post.body, "scene-post-text"));
      if (post.kind === "listing" && post.price) {
        card.append(textElement("p", `Asking price · ${post.price}`));
      }

      const url = safeLink(post.link);
      if (url) {
        const anchor = textElement("a", "Open recording", "scene-recording");
        anchor.href = url.href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        card.append(anchor);
      }

      const actions = textElement("div", "", "scene-actions");
      const edit = pressButton("Edit post");
      const remove = pressButton("Delete post", "scene-button scene-quiet");
      edit.dataset.editPost = post.id;
      remove.dataset.deletePost = post.id;
      actions.append(edit, remove);
      card.append(actions);
      wall.append(card);
    }
  }

  function resetForm() {
    editingId = undefined;
    form.reset();
    for (const field of fields) field.setCustomValidity?.("");
    updateFields();
  }

  fields.kind.addEventListener("change", () => {
    fields.body.setCustomValidity("");
    fields.link.setCustomValidity("");
    updateFields();
  }, { signal });
  form.addEventListener("input", clearValidation, { signal });
  form.querySelector("[data-wall-cancel]").addEventListener("click", resetForm, { signal });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const kind = fields.kind.value;
    const title = fieldValue(fields.title, kind === "note" ? "" : "Enter a title for this post.");
    if (title === null) return;
    const body = fieldValue(fields.body, fields.body.required ? "Enter a message before saving." : "");
    if (body === null) return;
    const link = fields.link.disabled ? "" : linkValue(fields.link);
    if (link === null) return;

    const price = kind === "listing" ? fields.price.value.trim() : "";
    const previous = state.posts.find((post) => post.id === editingId);
    const post = { ...(previous || newEntry(body)), kind, title: kind === "note" ? "" : title, body, link, price };
    state.posts = previous ? state.posts.map((entry) => entry.id === editingId ? post : entry) : [post, ...state.posts];
    persist({ posts: state.posts }, toast, "Wall post saved on this device.");
    resetForm();
    renderWall();
  }, { signal });

  wall.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-post], [data-edit-post]");
    if (!button) return;
    const post = state.posts.find(({ id }) => id === (button.dataset.editPost ?? button.dataset.deletePost));
    if (!post) return;
    if (button.hasAttribute("data-edit-post")) {
      resetForm();
      editingId = post.id;
      fields.kind.value = Object.hasOwn(wallKinds, post.kind) ? post.kind : "note";
      fields.title.value = post.title || "";
      fields.body.value = post.body;
      fields.link.value = post.link || "";
      fields.price.value = post.price || "";
      updateFields();
      fields.body.focus();
    } else {
      state.posts = state.posts.filter(({ id }) => id !== post.id);
      persist({ posts: state.posts }, toast, "Wall post deleted.");
      if (editingId === post.id) resetForm();
      renderWall();
      fields.body.focus();
    }
  }, { signal });

  renderWall();
}

function renderCompetitions(content, state, toast, signal) {
  content.innerHTML = `
    <section class="scene-section" aria-labelledby="scene-challenge-title">
      <h2 id="scene-challenge-title">Practice challenges</h2>
      <p>Record a take and prepare an entry for one of these sample prompts.</p>
      <div class="scene-grid" data-challenges></div>
    </section>
    <section class="scene-section" aria-labelledby="scene-event-title">
      <h2 id="scene-event-title">Planned event formats</h2>
      <div class="scene-grid">
        <article class="scene-card">
          <h3>Free events</h3>
          <p>Open entries, community voting, and rankings. The planned coin system rewards eligible participation.</p>
        </article>
        <article class="scene-card">
          <h3>Paid events</h3>
          <p>Entry fees, event rules, and judging by invited musicians. Awards and payouts would follow the event rules.</p>
        </article>
      </div>
    </section>
  `;
  const list = content.querySelector("[data-challenges]");

  function renderChallenges(openId) {
    list.innerHTML = challenges.map(({ id, title, detail }) => {
      const saved = state.bookmarks.includes(id);
      const entry = state.competitionEntries.find((item) => item.id === id);
      return `
        <article class="scene-card" data-challenge-card="${id}">
          <h3>${title}</h3>
          <p>${detail}</p>
          <div class="scene-actions">
            <button class="scene-button" type="button" data-challenge="${id}">${saved ? "Remove from saved" : "Save challenge"}</button>
            <a class="scene-community-link" href="#/practice">Open Practice</a>
          </div>
          <details class="scene-entry" ${openId === id ? "open" : ""}>
            <summary>${entry ? "Edit practice entry" : "Draft a practice entry"}</summary>
            <form class="scene-form" data-entry-form="${id}">
              <label>Entry notes <textarea name="body" rows="3" maxlength="600" required></textarea></label>
              <label><span>Recording link <span class="scene-optional">(optional)</span></span>
                <input name="link" type="url" maxlength="300" placeholder="https://">
              </label>
              <div class="scene-actions">
                <button class="scene-button scene-primary" type="submit">Save entry draft</button>
                ${entry ? '<button class="scene-button scene-quiet" type="button" data-delete-entry>Delete draft</button>' : ""}
              </div>
            </form>
          </details>
        </article>
      `;
    }).join("");

    for (const form of list.querySelectorAll("[data-entry-form]")) {
      const entry = state.competitionEntries.find((item) => item.id === form.dataset.entryForm);
      form.elements.body.value = entry?.body || "";
      form.elements.link.value = entry?.link || "";
    }
  }

  function focusChallenge(id, selector) {
    list.querySelector(`[data-challenge-card="${id}"]`)?.querySelector(selector)?.focus();
  }

  list.addEventListener("input", clearValidation, { signal });
  list.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-entry-form]");
    if (!form) return;
    event.preventDefault();
    const body = fieldValue(form.elements.body, "Enter notes for your practice entry.");
    if (body === null) return;
    const link = linkValue(form.elements.link);
    if (link === null) return;
    const id = form.dataset.entryForm;
    const entry = { ...newEntry(body), id, link };
    state.competitionEntries = [entry, ...state.competitionEntries.filter((item) => item.id !== id)];
    persist({ competitionEntries: state.competitionEntries }, toast, "Practice entry saved on this device.");
    renderChallenges(id);
    focusChallenge(id, "summary");
  }, { signal });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-challenge], [data-delete-entry]");
    if (!button) return;
    const id = button.closest("[data-challenge-card]").dataset.challengeCard;
    if (button.hasAttribute("data-delete-entry")) {
      state.competitionEntries = state.competitionEntries.filter((item) => item.id !== id);
      persist({ competitionEntries: state.competitionEntries }, toast, "Practice entry deleted.");
      renderChallenges(id);
      focusChallenge(id, "textarea");
    } else {
      const saved = state.bookmarks.includes(id);
      state.bookmarks = saved ? state.bookmarks.filter((bookmark) => bookmark !== id) : [...state.bookmarks, id];
      persist({ bookmarks: state.bookmarks }, toast, saved ? "Challenge removed from saved." : "Challenge saved on this device.");
      button.textContent = saved ? "Save challenge" : "Remove from saved";
    }
  }, { signal });

  renderChallenges();
}

export function createCommunity({ root, toast = () => {}, section }) {
  const controller = new AbortController();
  const state = readState();
  const content = communityShell(root, section);
  const render = { forum: renderForum, walls: renderWalls, competitions: renderCompetitions };
  const renderSection = Object.hasOwn(render, section) ? render[section] : renderOverview;
  renderSection(content, state, toast, controller.signal);
  return () => controller.abort();
}
