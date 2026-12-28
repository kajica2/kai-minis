import { careerTracks } from "./careers.js";

export const sourceGigs = [
  {
    id: "the-blue-room",
    venue: "The Blue Room",
    city: "Porto",
    type: "Jazz trio",
    schedule: "Sat 14 Dec",
    rate: "€180 / player",
    source: "Reference examples",
  },
  {
    id: "kolarac-hall",
    venue: "Kolarac Hall",
    city: "Belgrade",
    type: "Function band",
    schedule: "Fri 20 Dec",
    rate: "€240 / player",
    source: "Reference examples",
  },
  {
    id: "sunset-deck",
    venue: "Sunset Deck",
    city: "Split",
    type: "Solo piano",
    schedule: "sunset sets",
    rate: "€95 / set",
    source: "Reference examples",
  },
];

const studioGigs = [
  {
    id: "blue-hour",
    venue: "Blue Hour Room",
    city: "Porto",
    type: "Jazz trio",
    schedule: "Saturday evening",
    rate: "€180 per player",
    description: "Two sets of straight-ahead standards, with room for originals in the second set.",
    source: "Studio examples",
  },
  {
    id: "north-terrace",
    venue: "North Terrace",
    city: "Belgrade",
    type: "Function band",
    schedule: "Friday evening",
    rate: "€240 per player",
    description: "A dance set with a vocalist. Bring a small setup and a flexible list of soul and pop covers.",
    source: "Studio examples",
  },
  {
    id: "salt-pavilion",
    venue: "Salt Pavilion",
    city: "Split",
    type: "Solo keys",
    schedule: "Sunday afternoon",
    rate: "€95 per set",
    description: "A relaxed outdoor set with a digital piano provided. Jazz and instrumental arrangements welcome.",
    source: "Studio examples",
  },
  {
    id: "silver-tape",
    venue: "Silver Tape Studio",
    city: "Belgrade",
    type: "Session work",
    schedule: "Tuesday afternoon",
    rate: "€120 per session",
    description: "Record bass for three tracks on an indie EP. Charts and guide tracks are supplied.",
    source: "Studio examples",
  },
];

const listings = [...sourceGigs, ...studioGigs];

const cities = [
  { name: "Belgrade", query: "Belgrade, Serbia" },
  { name: "Porto", query: "Porto, Portugal" },
  { name: "Split", query: "Split, Croatia" },
];

const storageKey = "maku-studio.community.v1";

function readData() {
  const data = JSON.parse(localStorage.getItem(storageKey));
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
}

function readDrafts(data) {
  return data.drafts && typeof data.drafts === "object" && !Array.isArray(data.drafts)
    ? data.drafts
    : {};
}

function createStorage(toast) {
  let data = {};
  try {
    data = readData();
  } catch {
    // The board remains usable without browser storage.
  }

  return {
    get track() {
      return data.track;
    },
    draft(id) {
      const note = readDrafts(data)[id];
      return typeof note === "string" ? note : "";
    },
    update(change, message) {
      try {
        const latest = readData();
        data = { ...latest, ...change(latest) };
        localStorage.setItem(storageKey, JSON.stringify(data));
        toast(message);
      } catch {
        data = { ...data, ...change(data) };
        toast("Browser storage is unavailable. This change lasts until you leave the page.");
      }
    },
  };
}

function trackAction(track, selected) {
  return `<button class="scene-button scene-primary" type="button" data-track="${track.id}" aria-pressed="${selected}">
    ${selected ? "Remove track" : "Save track"}
  </button>`;
}

function milestones(track) {
  return `<ol>${track.milestones.map((name) => `<li>${name}</li>`).join("")}</ol>`;
}

function renderTracks(section, storage) {
  section.innerHTML = careerTracks.map((track) => {
    const selected = storage.track === track.id;
    return `
      <article class="scene-card">
        <div class="scene-card-meta"><span>${track.duration}</span><strong>${selected ? "Saved track" : ""}</strong></div>
        <h3>${track.title}</h3>
        <p>${track.description}</p>
        <details ${selected ? "open" : ""}>
          <summary>View studio milestones</summary>
          ${milestones(track)}
        </details>
        <div class="scene-actions gigs-actions">
          <a class="scene-button" href="#/gigs/tracks/${track.id}">Open track<span class="gigs-visually-hidden">: ${track.title}</span></a>
          ${trackAction(track, selected)}
        </div>
      </article>`;
  }).join("");
}

function renderTrack(root, track, storage) {
  if (!track) {
    root.innerHTML = `
      <div class="scene-panel gigs-panel">
        <header class="scene-header">
          <h1 tabindex="-1" data-track-heading>Career track unavailable</h1>
          <p><a href="#/gigs">Browse career tracks</a></p>
        </header>
      </div>`;
    return;
  }

  const selected = storage.track === track.id;
  root.innerHTML = `
    <div class="scene-panel gigs-panel">
      <header class="scene-header">
        <a class="gigs-back" href="#/gigs">← Gigs & career tracks</a>
        <h1 tabindex="-1" data-track-heading>${track.title}</h1>
        <p>${track.description}</p>
      </header>
      <section class="scene-card gigs-track-detail" aria-label="Track details">
        <div class="scene-card-meta"><span>${track.duration}</span><strong>${selected ? "Saved track" : ""}</strong></div>
        <h2>Studio milestones</h2>
        ${milestones(track)}
        <h2>Related library drills</h2>
        <ul>
          ${track.drills.map((drill) => `<li><a href="#/library/drills/${drill.id}">${drill.title}</a></li>`).join("")}
        </ul>
        ${trackAction(track, selected)}
      </section>
    </div>`;
}

function renderBoard(root, storage, signal) {
  root.innerHTML = `
    <div class="scene-panel gigs-panel">
      <header class="scene-header">
        <h1>Gigs & career tracks</h1>
        <p>Find a path into live and studio work and rehearse writing an application to a venue.</p>
      </header>
      <section class="scene-section" aria-labelledby="scene-track-title">
        <div class="scene-section-head"><h2 id="scene-track-title">Career tracks</h2></div>
        <p>Choose a track to see its milestones and related library drills.</p>
        <div class="scene-grid" data-tracks></div>
      </section>
      <section class="scene-section" aria-labelledby="scene-gig-title">
        <div class="scene-section-head"><h2 id="scene-gig-title">Gig board</h2></div>
        <p>These example listings are for practice. Reference dates appear as published without a year. Application drafts are saved in this browser.</p>
        <div class="scene-filters">
          <label>City <select data-filter="city"><option value="">All cities</option></select></label>
          <label>Ensemble <select data-filter="type"><option value="">All ensembles</option></select></label>
          <label>Source <select data-filter="source"><option value="">All examples</option></select></label>
        </div>
        <div class="gigs-map-links" aria-label="City maps">
          <span>OpenStreetMap</span>
          ${cities.map((city) => `
            <a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(city.query)}" target="_blank" rel="noopener noreferrer"
              aria-label="Map of ${city.name} (opens in a new tab)">${city.name} ↗</a>`).join("")}
        </div>
        <p class="scene-result" role="status" data-gig-result></p>
        <div class="scene-grid" data-gig-list></div>
      </section>
      <dialog class="scene-dialog" aria-labelledby="scene-draft-title">
        <form class="scene-form" data-draft-form>
          <h2 id="scene-draft-title">Application draft</h2>
          <p data-draft-context></p>
          <label>Your note
            <textarea name="note" rows="5" maxlength="2000" required placeholder="Introduce yourself or your band and tell the venue about your set."></textarea>
          </label>
          <div class="scene-actions">
            <button class="scene-button scene-primary" type="submit">Save draft</button>
            <button class="scene-button" type="button" data-close>Cancel</button>
            <button class="scene-button scene-quiet" type="button" data-delete-draft hidden>Delete draft</button>
          </div>
        </form>
      </dialog>
    </div>`;

  const filters = [...root.querySelectorAll("[data-filter]")];
  const result = root.querySelector("[data-gig-result]");
  const list = root.querySelector("[data-gig-list]");
  const dialog = root.querySelector(".scene-dialog");
  const form = root.querySelector("[data-draft-form]");
  const note = form.elements.note;
  const removeDraft = form.querySelector("[data-delete-draft]");
  let currentGig;

  function renderResults() {
    const visible = listings.filter((listing) => filters.every(
      (filter) => !filter.value || listing[filter.dataset.filter] === filter.value,
    ));
    result.textContent = visible.length
      ? `${visible.length} ${visible.length === 1 ? "listing" : "listings"}`
      : "No listings match these filters.";
    list.innerHTML = visible.map((listing) => {
      const action = storage.draft(listing.id) ? "Edit" : "Start";
      const label = listing.source === "Reference examples" ? "Reference example" : "Studio example";
      return `
        <article class="scene-card">
          <div class="scene-card-meta"><span>${listing.city}</span><strong>${listing.rate}</strong></div>
          <h3>${listing.venue}</h3>
          <p class="scene-subtitle">${listing.type} · ${listing.schedule}</p>
          ${listing.description ? `<p>${listing.description}</p>` : ""}
          <span class="scene-tag">${label}</span>
          <button class="scene-button" type="button" data-draft="${listing.id}" aria-label="${action} draft for ${listing.venue}">
            ${action} draft
          </button>
        </article>`;
    }).join("");
  }

  for (const filter of filters) {
    const options = [...new Set(listings.map((listing) => listing[filter.dataset.filter]))].sort();
    for (const option of options) filter.add(new Option(option));
    filter.addEventListener("change", renderResults, { signal });
  }

  list.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-draft]");
    if (!button) return;
    currentGig = listings.find((listing) => listing.id === button.dataset.draft);
    form.querySelector("[data-draft-context]").textContent = `${currentGig.venue} · ${currentGig.city}`;
    note.value = storage.draft(currentGig.id);
    note.setCustomValidity("");
    removeDraft.hidden = !note.value;
    dialog.showModal();
  }, { signal });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = note.value.trim();
    if (!value) {
      note.setCustomValidity("Enter a note before saving this draft.");
      note.reportValidity();
      return;
    }
    const id = currentGig.id;
    storage.update((latest) => ({ drafts: { ...readDrafts(latest), [id]: value } }), "Application draft saved on this device.");
    renderResults();
    dialog.close();
  }, { signal });

  removeDraft.addEventListener("click", () => {
    const id = currentGig.id;
    storage.update((latest) => {
      const drafts = { ...readDrafts(latest) };
      delete drafts[id];
      return { drafts };
    }, "Application draft deleted.");
    renderResults();
    dialog.close();
  }, { signal });

  note.addEventListener("input", () => note.setCustomValidity(""), { signal });
  form.querySelector("[data-close]").addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("close", () => {
    if (currentGig) list.querySelector(`[data-draft="${currentGig.id}"]`)?.focus();
    currentGig = undefined;
  }, { signal });

  renderResults();
}

export function createGigs({ root, toast = () => {}, trackId }) {
  const controller = new AbortController();
  const { signal } = controller;
  const storage = createStorage(toast);
  const detail = Boolean(trackId);
  const track = detail ? careerTracks.find((entry) => entry.id === trackId) : null;
  let trackList;

  if (detail) {
    renderTrack(root, track, storage);
    requestAnimationFrame(() => {
      if (!signal.aborted) root.querySelector("[data-track-heading]")?.focus({ preventScroll: true });
    });
  } else {
    renderBoard(root, storage, signal);
    trackList = root.querySelector("[data-tracks]");
    renderTracks(trackList, storage);
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-track]");
    if (!button) return;
    const id = button.dataset.track;
    const selected = storage.track === id;
    storage.update(() => ({ track: selected ? "" : id }), selected
      ? "Career track removed."
      : "Career track saved on this device.");
    if (detail) renderTrack(root, track, storage);
    else renderTracks(trackList, storage);
    root.querySelector(`button[data-track="${id}"]`)?.focus();
  }, { signal });

  return () => controller.abort();
}
