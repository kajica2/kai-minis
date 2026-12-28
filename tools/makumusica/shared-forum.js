import { requestStudio, studioSignInPath } from "./account.js";

const topicsPath = "/api/v1/forum/topics";
const forumHash = "#/community/forum";
const categories = new Map([
  ["learning", "Learning"],
  ["plateaus", "Practice plateaus"],
  ["gear", "Gear"],
  ["feedback", "Studio feedback"],
]);
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function node(tag, label, className) {
  const element = document.createElement(tag);
  if (label !== undefined) element.textContent = label;
  if (className) element.className = className;
  return element;
}

function link(label, href, className) {
  const element = node("a", label, className);
  element.href = href;
  return element;
}

function threadHash(id) {
  return `${forumHash}/${encodeURIComponent(id)}`;
}

function postMeta(post, category) {
  const meta = node("div", undefined, "shared-forum-meta");
  if (category) {
    meta.append(node("span", categories.get(category) || "Discussion", "scene-tag"));
    if (category === "feedback") meta.append(node("span", "Private", "shared-forum-private"));
  }

  const name = post.author?.displayName || post.author?.handle || "Studio member";
  meta.append(node("span", name));

  const date = new Date(post.createdAt);
  if (post.createdAt && Number.isFinite(date.valueOf())) {
    const time = node("time", dateFormat.format(date));
    time.dateTime = date.toISOString();
    meta.append(time);
  }
  return meta;
}

function topicCard(topic) {
  const article = node("article", undefined, "scene-card shared-forum-topic-card");
  const title = node("h3");
  title.append(link(topic.title, threadHash(topic.id)));
  const body = topic.body.length > 180 ? `${topic.body.slice(0, 177).trimEnd()}…` : topic.body;
  article.append(postMeta(topic, topic.category), title, node("p", body, "scene-post-text"));
  return article;
}

function renderGate(container, account, returnTo) {
  if (!account) {
    container.append(node("p", "Checking your studio account…"));
  } else if (account.error) {
    container.append(node("p", "The studio account service could not be reached."), link("Open account", "#/account", "shared-forum-link"));
  } else if (!account.authenticated) {
    const signIn = link("Sign in with ChatGPT", studioSignInPath(returnTo), "scene-button scene-primary");
    signIn.target = "_top";
    container.append(node("p", "Sign in to join the discussion or share private feedback."), signIn);
  } else if (!account.profile) {
    container.append(node("p", "Create your public studio name before contributing."), link("Set up your profile", "#/account", "scene-button scene-primary"));
  }
}

function addFeedback(form, message) {
  const output = form.querySelector("[data-submit-status]");
  output.textContent = message;
}

function bindSubmit(form, { signal, path, makeBody, onSuccess, fallback }) {
  const submit = form.querySelector("button[type=submit]");
  let pending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;

    pending = true;
    submit.disabled = true;
    addFeedback(form, "Sending…");
    try {
      const result = await requestStudio(path, { method: "POST", body: makeBody(new FormData(form)), signal });
      if (!signal.aborted) onSuccess(result, form);
    } catch (error) {
      if (!signal.aborted) addFeedback(form, error?.message || fallback);
    } finally {
      pending = false;
      submit.disabled = false;
    }
  }, { signal });
}

function topicComposer(account, signal, toast) {
  const section = node("section", undefined, "scene-section scene-card shared-forum-compose");
  section.setAttribute("aria-labelledby", "shared-forum-compose-heading");
  const title = node("h2", "Start a thread");
  title.id = "shared-forum-compose-heading";
  section.append(title);

  if (!account?.profile) {
    renderGate(section, account, `/${forumHash}`);
    return section;
  }

  const options = [...categories].map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  const form = node("form", undefined, "scene-form");
  form.innerHTML = `
    <label>Category <select name="category">${options}</select></label>
    <p class="shared-forum-form-note" id="shared-forum-visibility"></p>
    <label>Title <input name="title" maxlength="160" required></label>
    <label>Message <textarea name="body" maxlength="4000" rows="5" required></textarea></label>
    <p role="status" data-submit-status></p>
    <div class="scene-actions">
      <button class="scene-button scene-primary" type="submit" aria-describedby="shared-forum-visibility">Publish thread</button>
    </div>
  `;
  const choice = form.querySelector("select");
  const visibility = form.querySelector(".shared-forum-form-note");
  function describeVisibility() {
    const feedback = choice.value === "feedback";
    visibility.textContent = feedback
      ? "Only you and studio moderators can read this feedback."
      : "Anyone can read this discussion after you publish it.";
    form.querySelector("button[type=submit]").textContent = feedback ? "Send private feedback" : "Publish thread";
  }
  choice.addEventListener("change", describeVisibility, { signal });
  describeVisibility();
  section.append(form);
  bindSubmit(form, {
    signal, path: topicsPath,
    makeBody: (data) => ({ category: data.get("category"), title: data.get("title"), body: data.get("body") }),
    fallback: "Your thread could not be sent.",
    onSuccess: ({ topic }) => {
      toast(topic.category === "feedback" ? "Private feedback sent." : "Thread published.");
      location.hash = threadHash(topic.id);
    },
  });
  return section;
}

function loadError(status, retry, error, missingMessage) {
  status.replaceChildren(node("p", error?.status === 404 ? missingMessage : error?.message || "The forum could not be loaded."));
  retry.hidden = error?.status === 404;
}

function mountList(content, accountRequest, controller, toast) {
  content.innerHTML = `
    <div class="shared-forum-columns">
      <section class="scene-section shared-forum-browser" aria-labelledby="shared-forum-topics-heading">
        <h2 id="shared-forum-topics-heading">Discussions</h2>
        <div class="scene-filters">
          <label>Category <select data-forum-category>
            <option value="">All categories</option>
            <option value="learning">Learning</option>
            <option value="plateaus">Practice plateaus</option>
            <option value="gear">Gear</option>
          </select></label>
        </div>
        <div class="shared-forum-loading" role="status" data-forum-status></div>
        <div class="shared-forum-list" data-forum-list></div>
        <div class="scene-actions shared-forum-list-actions">
          <button class="scene-button" type="button" data-forum-retry hidden>Retry</button>
          <button class="scene-button" type="button" data-forum-next hidden>Load more</button>
        </div>
      </section>
      <div data-forum-gate></div>
    </div>`;
  const signal = controller.signal;
  const filter = content.querySelector("[data-forum-category]");
  const list = content.querySelector("[data-forum-list]");
  const status = content.querySelector("[data-forum-status]");
  const retry = content.querySelector("[data-forum-retry]");
  const next = content.querySelector("[data-forum-next]");
  const gate = content.querySelector("[data-forum-gate]");
  let listRequest;
  let pageCursor;

  async function load(cursor) {
    listRequest?.abort();
    const request = new AbortController();
    listRequest = request;
    const query = new URLSearchParams();
    if (filter.value) query.set("category", filter.value);
    if (cursor) query.set("cursor", cursor);
    if (!cursor) {
      list.replaceChildren();
      pageCursor = undefined;
    }
    status.textContent = "Loading discussions…";
    list.setAttribute("aria-busy", "true");
    retry.hidden = true;
    next.hidden = true;
    try {
      const result = await requestStudio(`${topicsPath}?${query}`, { signal: request.signal });
      if (request.signal.aborted) return;
      pageCursor = result.nextCursor;
      list.append(...result.topics.map(topicCard));
      if (!list.childElementCount) status.textContent = "There are no discussions in this category yet.";
      else status.textContent = `${list.childElementCount} ${list.childElementCount === 1 ? "discussion" : "discussions"} shown.`;
      next.hidden = !pageCursor;
    } catch (error) {
      if (!request.signal.aborted) loadError(status, retry, error, "Discussions are unavailable.");
    } finally {
      if (listRequest === request) list.removeAttribute("aria-busy");
    }
  }

  signal.addEventListener("abort", () => listRequest?.abort(), { once: true });
  filter.addEventListener("change", () => void load(), { signal });
  retry.addEventListener("click", () => void load(pageCursor), { signal });
  next.addEventListener("click", () => void load(pageCursor), { signal });
  gate.append(topicComposer(null, signal, toast));
  void accountRequest.then((account) => {
    if (signal.aborted) return;
    gate.replaceChildren(topicComposer(account, signal, toast));
    if (account.profile) filter.add(new Option(categories.get("feedback"), "feedback"));
  });
  void load();
}

function replyList(replies, truncated) {
  const section = node("section", undefined, "scene-section shared-forum-replies");
  const header = node("h2", "Replies");
  header.id = "shared-forum-replies-heading";
  section.setAttribute("aria-labelledby", header.id);
  section.append(header);

  if (truncated) section.append(node("p", "Showing the 100 latest replies."));
  if (!replies.length) {
    section.append(node("p", "No replies yet."));
    return section;
  }
  const replyCards = node("div", undefined, "shared-forum-list");
  for (const reply of replies) {
    const article = node("article", undefined, "scene-card");
    article.append(postMeta(reply), node("p", reply.body, "scene-post-text"));
    replyCards.append(article);
  }
  section.append(replyCards);
  return section;
}

function replyComposer(account, topic, signal, toast, refresh) {
  const section = node("section", undefined, "scene-section scene-card shared-forum-compose");
  section.setAttribute("aria-labelledby", "shared-forum-reply-heading");
  const title = node("h2", "Join the discussion");
  title.id = "shared-forum-reply-heading";
  section.append(title);

  if (topic.locked) {
    section.append(node("p", "This thread is closed to new replies."));
    return section;
  }

  if (!account?.profile) {
    renderGate(section, account, `/${threadHash(topic.id)}`);
    return section;
  }

  const form = node("form", undefined, "scene-form");
  form.innerHTML = `
    <label>Reply <textarea name="body" maxlength="2000" rows="4" required></textarea></label>
    <p role="status" data-submit-status></p>
    <div class="scene-actions"><button class="scene-button scene-primary" type="submit">Send reply</button></div>
  `;
  section.append(form);
  bindSubmit(form, {
    signal, path: `${topicsPath}/${encodeURIComponent(topic.id)}/replies`,
    makeBody: (data) => ({ body: data.get("body") }),
    fallback: "Your reply could not be sent.",
    onSuccess: (result) => {
      form.reset();
      addFeedback(form, "Reply sent.");
      toast("Reply sent.");
      refresh(result.reply);
    },
  });
  return section;
}

function mountDetail(content, accountRequest, signal, topicId, toast) {
  const back = link("All discussions", forumHash, "shared-forum-link");
  const status = node("div", undefined, "shared-forum-loading");
  status.setAttribute("role", "status");
  const retry = node("button", "Retry", "scene-button");
  retry.type = "button";
  const detail = node("div", undefined, "shared-forum-detail");
  content.append(back, status, retry, detail);
  let account;
  let current;

  async function load() {
    status.textContent = "Loading thread…";
    retry.hidden = true;
    try {
      const data = await requestStudio(`${topicsPath}/${encodeURIComponent(topicId)}`, { signal });
      if (signal.aborted) return;
      current = data;
      status.textContent = "";
      const article = node("article", undefined, "scene-card shared-forum-topic-detail");
      article.append(postMeta(data.topic, data.topic.category), node("h2", data.topic.title), node("p", data.topic.body, "scene-post-text"));
      if (data.topic.category === "feedback") {
        article.append(node("p", "The author and studio moderators can read and reply to this feedback.", "shared-forum-form-note"));
      }
      detail.replaceChildren(article, replyList(data.replies, data.repliesTruncated));
      renderReplyGate();
    } catch (error) {
      if (!signal.aborted) loadError(status, retry, error, "This thread is unavailable.");
    }
  }

  function renderReplyGate() {
    if (!current) return;
    const previous = detail.querySelector(".shared-forum-compose");
    const replacement = replyComposer(account, current.topic, signal, toast, (reply) => {
      current.replies.push(reply);
      const truncated = current.repliesTruncated || current.replies.length > 100;
      if (truncated) current.replies = current.replies.slice(-100);
      detail.querySelector(".shared-forum-replies").replaceWith(replyList(current.replies, truncated));
    });
    if (previous) previous.replaceWith(replacement);
    else detail.append(replacement);
  }

  retry.addEventListener("click", () => void load(), { signal });
  void accountRequest.then((value) => {
    if (signal.aborted) return;
    account = value;
    renderReplyGate();
  });
  void load();
}

export function createSharedForum({ root, toast = () => {}, topicId }) {
  const controller = new AbortController();
  root.innerHTML = `
    <div class="scene-panel shared-forum">
      <header class="scene-header">
        <h1>The Forum</h1>
        <p>Talk through your practice, swap gear ideas, and share feedback with the studio.</p>
      </header>
      <nav class="scene-community-nav" aria-label="Community sections">
        <a href="#/community">Overview</a>
        <a href="#/community/forum" aria-current="page">The Forum</a>
        <a href="#/community/walls">Walls</a>
        <a href="#/community/competitions">Competitions</a>
        <a href="#/community/forum/drafts">Drafts on this device</a>
      </nav>
      <div class="shared-forum-content"></div>
    </div>`;
  const content = root.querySelector(".shared-forum-content");
  const account = requestStudio("/api/v1/account", { signal: controller.signal }).catch(() => ({ error: true }));
  if (topicId) mountDetail(content, account, controller.signal, topicId, toast);
  else mountList(content, account, controller, toast);
  return () => controller.abort();
}
