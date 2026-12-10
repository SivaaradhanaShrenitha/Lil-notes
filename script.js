
/* ==========================================
   LITTLE NOTES — YOUR LITTLE WORLD
   Persistent browser storage + interactions
========================================== */

const KEY = "littleNotesWorld_v1";

const emptyData = {
  notes: [],
  journal: [],
  letters: [],
  tasks: [],
  events: [],
  unsent: [],
  victories: []
};

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return { ...emptyData, ...(saved || {}) };
  } catch {
    return { ...emptyData };
  }
}

let data = loadData();

function saveData() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    updateStats();
  } catch {
    toast("Your browser storage is full. Try removing some old items.");
  }
}

const $ = id => document.getElementById(id);

function id() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateText(value) {
  if (!value) return "";
  const d = new Date(value + "T12:00:00");
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
}

function empty(icon, title, message) {
  return `
    <div class="empty-state">
      <span>${icon}</span>
      <h3>${title}</h3>
      <p>${message}</p>
    </div>`;
}

/* ==========================================
   NAVIGATION
========================================== */

function go(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === page);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const renderers = {
    scrapbook: renderNotes,
    journal: renderJournal,
    garden: renderGarden,
    letters: renderLetters,
    todo: renderTasks,
    calendar: renderCalendar,
    private: renderUnsent,
    victories: renderVictories
  };

  if (renderers[page]) renderers[page]();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => go(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => go(button.dataset.go));
});

/* ==========================================
   HOME SCREEN
========================================== */

const now = new Date();

$("todayDate").textContent = now.toLocaleDateString("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
});

const hour = now.getHours();
$("greeting").textContent =
  hour < 12 ? "A lovely morning to be you" :
  hour < 17 ? "A lovely afternoon to be you" :
  "A peaceful evening to be you";

const prompts = [
  "What is one little thing that made you smile today?",
  "What do you wish you could tell your younger self?",
  "When did you last feel truly peaceful?",
  "What is something you are quietly proud of?",
  "What is a dream you still hold close?",
  "What would make tomorrow a little better?",
  "What is something you want to remember forever?",
  "What is one thing you wish people understood about you?",
  "Who made your life a little brighter recently?",
  "What are you learning to let go of?"
];

let promptIndex = Math.floor(Date.now() / 86400000) % prompts.length;

function showPrompt() {
  $("dailyPrompt").textContent = prompts[promptIndex % prompts.length];
  $("journalPrompt").textContent = prompts[promptIndex % prompts.length];
}

showPrompt();

$("newPromptBtn").addEventListener("click", () => {
  promptIndex = (promptIndex + 1) % prompts.length;
  showPrompt();
});

function updateHomeMemory() {
  const previous = data.journal.filter(entry => entry.date < today());

  if (!previous.length) {
    $("memoryTitle").textContent = "Your memories are waiting here ♡";
    $("memoryText").textContent = "Come back after writing your first diary entry.";
    return;
  }

  const entry = previous[Math.floor(Math.random() * previous.length)];
  $("memoryTitle").textContent = entry.title;
  $("memoryText").textContent =
    `${entry.mood} · ${dateText(entry.date)} · ${entry.text.slice(0, 85)}${entry.text.length > 85 ? "..." : ""}`;
}

function updateStats() {
  $("statNotes").textContent = data.notes.length;
  $("statEntries").textContent = data.journal.length;
  $("statLetters").textContent = data.letters.length;
  $("statTasks").textContent = data.tasks.filter(t => !t.done).length;

  $("gardenCount").textContent =
    data.journal.filter(entry => !entry.private).length;
}

function updateHome() {
  updateStats();
  updateHomeMemory();
}

/* ==========================================
   MODAL SYSTEM
========================================== */

const modal = $("modal");
const modalContent = $("modalContent");

function openModal(html) {
  modalContent.innerHTML = html;
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
  modalContent.innerHTML = "";
}

$("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", e => {
  if (e.target === modal) closeModal();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeModal();
});

/* ==========================================
   SCRAPBOOK
========================================== */

let selectedSticker = "🌷";

document.querySelectorAll("[data-sticker]").forEach(button => {
  button.addEventListener("click", () => {
    selectedSticker = button.dataset.sticker;

    document.querySelectorAll("[data-sticker]").forEach(item => {
      item.classList.toggle("selected", item === button);
    });

    $("stickerHint").textContent = `Selected ${selectedSticker} for your next note.`;
  });
});

$("addNoteBtn").addEventListener("click", () => {
  openModal(`
    <span class="eyebrow">A LITTLE PIECE OF YOU</span>
    <h3>Make a scrapbook note 🎀</h3>
    <form id="noteForm">
      <label>Title</label>
      <input id="noteTitle" maxlength="55" required placeholder="A little reminder...">
      <label>Your thought</label>
      <textarea id="noteText" rows="5" maxlength="1000" required placeholder="Write something lovely..."></textarea>
      <label>Paper colour</label>
      <select id="noteColor">
        <option value="#ffe2eb">Blush pink</option>
        <option value="#fff0c9">Butter yellow</option>
        <option value="#e9e1ff">Lavender</option>
        <option value="#e4f1df">Sage green</option>
        <option value="#ffe7d8">Peach</option>
        <option value="#e2f0f5">Baby blue</option>
      </select>
      <button class="primary-button full-button" type="submit">Pin it to my board ♡</button>
    </form>
  `);
});

function renderNotes() {
  const board = $("scrapNotes");

  if (!data.notes.length) {
    board.innerHTML = empty("🎀", "Your scrapbook is waiting", "Add a note and start decorating your little board.");
    return;
  }

  board.innerHTML = data.notes.map((note, index) => `
    <article class="scrap-note"
      data-note-id="${safe(note.id)}"
      style="
        background:${safe(note.color)};
        left:${Number(note.x) || 15 + (index % 3) * 210}px;
        top:${Number(note.y) || 75 + (index % 4) * 175}px;
        --tilt:${index % 2 ? "2deg" : "-2deg"};
      ">
      <button class="delete-note" data-delete-note="${safe(note.id)}" aria-label="Delete note">×</button>
      <span class="sticker">${safe(note.sticker)}</span>
      <h3>${safe(note.title)}</h3>
      <p>${safe(note.text)}</p>
      <small>${dateText(note.date)}</small>
    </article>
  `).join("");

  enableDragging();
}

function enableDragging() {
  const board = $("scrapboard");

  board.querySelectorAll(".scrap-note").forEach(note => {
    let startX, startY, originalX, originalY, moved = false;

    note.addEventListener("pointerdown", event => {
      if (event.target.closest("button")) return;

      moved = false;
      note.setPointerCapture(event.pointerId);
      note.classList.add("dragging");

      startX = event.clientX;
      startY = event.clientY;
      originalX = note.offsetLeft;
      originalY = note.offsetTop;
    });

    note.addEventListener("pointermove", event => {
      if (!note.hasPointerCapture(event.pointerId)) return;

      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;

      const maxX = board.clientWidth - note.offsetWidth;
      const maxY = board.clientHeight - note.offsetHeight;

      note.style.left = Math.max(0, Math.min(maxX, originalX + dx)) + "px";
      note.style.top = Math.max(55, Math.min(maxY, originalY + dy)) + "px";
    });

    note.addEventListener("pointerup", event => {
      if (!note.hasPointerCapture(event.pointerId)) return;

      note.releasePointerCapture(event.pointerId);
      note.classList.remove("dragging");

      const item = data.notes.find(n => n.id === note.dataset.noteId);

      if (item && moved) {
        item.x = parseFloat(note.style.left);
        item.y = parseFloat(note.style.top);
        saveData();
      }
    });

    note.addEventListener("pointercancel", () => {
      note.classList.remove("dragging");
    });
  });
}

$("scrapNotes").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-note]");
  if (!button) return;

  data.notes = data.notes.filter(n => n.id !== button.dataset.deleteNote);
  saveData();
  renderNotes();
  toast("Note taken down ♡");
});

/* ==========================================
   JOURNAL + MOODS
========================================== */

let selectedMood = "Happy";

$("moodPicker").addEventListener("click", event => {
  const button = event.target.closest("[data-mood]");
  if (!button) return;

  selectedMood = button.dataset.mood;

  document.querySelectorAll("#moodPicker button").forEach(item => {
    item.classList.toggle("selected", item === button);
  });
});

$("saveEntryBtn").addEventListener("click", () => {
  const title = $("entryTitle").value.trim();
  const text = $("entryText").value.trim();
  const isPrivate = $("makePrivate").checked;

  if (!title || !text) {
    toast("Give your memory a title and a little story ♡");
    return;
  }

  data.journal.unshift({
    id: id(),
    title,
    text,
    mood: selectedMood,
    date: today(),
    private: isPrivate
  });

  saveData();

  $("entryTitle").value = "";
  $("entryText").value = "";
  $("makePrivate").checked = false;

  renderJournal();
  updateHomeMemory();
  toast("Your memory has been planted! 🌷");
});

function renderJournal() {
  const list = $("journalList");

  if (!data.journal.length) {
    list.innerHTML = empty("📖", "Your first page is waiting", "Write a little something about today.");
    return;
  }

  list.innerHTML = data.journal.map(entry => `
    <article class="memory-entry">
      <h4>${safe(entry.title)}</h4>
      <div class="entry-meta">
        <span>${dateText(entry.date)}</span>
        <span>${safe(entry.mood)} ${entry.private ? "· Private" : ""}</span>
      </div>
      <p>${safe(entry.text)}</p>
      <div class="entry-actions">
        <button data-delete-entry="${safe(entry.id)}">Delete entry</button>
      </div>
    </article>
  `).join("");
}

$("journalList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-entry]");
  if (!button) return;

  data.journal = data.journal.filter(e => e.id !== button.dataset.deleteEntry);
  saveData();
  renderJournal();
  updateHomeMemory();
  renderGarden();
  toast("Memory removed.");
});

/* ==========================================
   MEMORY GARDEN
========================================== */

const moodFlowers = {
  Happy: "🌷",
  Loved: "🌸",
  Peaceful: "🌼",
  Hopeful: "🌻",
  Emotional: "🪻",
  Sad: "💜",
  Tired: "🌱"
};

function renderGarden() {
  const visible = data.journal.filter(entry => !entry.private);
  const moods = new Set(visible.map(entry => entry.mood));

  $("flowerTotal").textContent = visible.length;
  $("moodTotal").textContent = moods.size;
  $("gardenDays").textContent = new Set(visible.map(e => e.date)).size;

  const field = $("flowerField");

  if (!visible.length) {
    field.innerHTML = `<div style="align-self:center;text-align:center;color:#557b61;font-size:12px;line-height:2">Your garden is waiting for its first flower.<br>Write a journal entry to plant one. 🌱</div>`;
    return;
  }

  field.innerHTML = visible.map(entry => `
    <span class="garden-flower"
      title="${safe(entry.title)} — ${dateText(entry.date)}"
      data-flower="${safe(entry.id)}">${moodFlowers[entry.mood] || "🌷"}</span>
  `).join("");
}

$("flowerField").addEventListener("click", event => {
  const flower = event.target.closest("[data-flower]");
  if (!flower) return;

  const entry = data.journal.find(e => e.id === flower.dataset.flower);
  if (!entry) return;

  openModal(`
    <div style="text-align:center;font-size:35px">${moodFlowers[entry.mood] || "🌷"}</div>
    <span class="eyebrow">A FLOWER FROM YOUR MEMORY GARDEN</span>
    <h3>${safe(entry.title)}</h3>
    <p style="color:#ad8799;font-size:11px">${dateText(entry.date)} · ${safe(entry.mood)}</p>
    <p style="margin-top:18px;line-height:1.8;font-size:13px;white-space:pre-wrap">${safe(entry.text)}</p>
    <button class="primary-button full-button" id="gardenClose">Back to my garden ♡</button>
  `);

  $("gardenClose").addEventListener("click", closeModal);
});

/* ==========================================
   FUTURE LETTERS
========================================== */

$("writeLetterBtn").addEventListener("click", () => {
  openModal(`
    <span class="eyebrow">SEALED WITH LOVE</span>
    <h3>Dear future me... 💌</h3>
    <form id="letterForm">
      <label>Letter title</label>
      <input id="letterTitle" maxlength="65" required placeholder="For the girl I'll become...">
      <label>Your letter</label>
      <textarea id="letterText" rows="7" maxlength="5000" required placeholder="I hope you remember..."></textarea>
      <label>Open this letter on</label>
      <input id="letterOpenDate" type="date" min="${today()}" required>
      <button class="primary-button full-button" type="submit">Seal my letter 💌</button>
    </form>
  `);
});

function renderLetters() {
  const list = $("lettersList");

  if (!data.letters.length) {
    list.innerHTML = empty("💌", "No letters just yet", "Write something for a future version of you.");
    return;
  }

  list.innerHTML = data.letters.map(letter => {
    const unlocked = letter.openDate <= today();

    return `
      <article class="letter-card">
        <div class="envelope">${unlocked ? "💌" : "✉️"}</div>
        <h3>${safe(letter.title)}</h3>
        <p>Written on ${dateText(letter.created)}</p>
        <div class="letter-status">
          ${unlocked ? "♡ Ready to open" : "🔒 Opens on " + dateText(letter.openDate)}
        </div>
        <div class="letter-actions">
          <button data-open-letter="${safe(letter.id)}" ${unlocked ? "" : "disabled"}>
            ${unlocked ? "Open letter" : "Sealed"}
          </button>
          <button data-delete-letter="${safe(letter.id)}">Delete</button>
        </div>
      </article>
    `;
  }).join("");
}

/* ==========================================
   TO-DO LIST
========================================== */

let taskFilter = "all";

$("addTaskBtn").addEventListener("click", addTask);
$("taskInput").addEventListener("keydown", e => {
  if (e.key === "Enter") addTask();
});

function addTask() {
  const title = $("taskInput").value.trim();
  const due = $("taskDate").value;

  if (!title) {
    toast("Add a little task first ♡");
    return;
  }

  data.tasks.unshift({ id: id(), title, due, done: false });

  $("taskInput").value = "";
  $("taskDate").value = "";

  saveData();
  renderTasks();
  toast("One little plan added 🌸");
}

document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    taskFilter = button.dataset.filter;

    document.querySelectorAll("[data-filter]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderTasks();
  });
});

function renderTasks() {
  const total = data.tasks.length;
  const completed = data.tasks.filter(t => t.done).length;
  const remaining = total - completed;
  const percent = total ? Math.round(completed / total * 100) : 0;

  $("todoRemaining").textContent = remaining;
  $("todoProgress").style.width = percent + "%";
  $("todoPercent").textContent = percent + "% completed";

  let tasks = data.tasks;
  if (taskFilter === "active") tasks = tasks.filter(t => !t.done);
  if (taskFilter === "done") tasks = tasks.filter(t => t.done);

  $("taskList").innerHTML = tasks.length ? tasks.map(task => `
    <div class="task-item ${task.done ? "done" : ""}">
      <input type="checkbox" data-toggle-task="${safe(task.id)}"
        ${task.done ? "checked" : ""} aria-label="Complete task">
      <div class="task-detail">
        <strong>${safe(task.title)}</strong>
        <small>${task.due ? "Due " + dateText(task.due) : "Whenever you can ♡"}</small>
      </div>
      <button class="delete-button" data-delete-task="${safe(task.id)}">×</button>
    </div>
  `).join("") : empty("☁️", "A little breathing room", "No tasks in this list.");
}

/* ==========================================
   CALENDAR
========================================== */

let calendarDate = new Date();
let selectedDate = today();

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  $("monthTitle").textContent = `${months[month]} ${year}`;

  let html = weekdays.map(day =>
    `<div class="calendar-day weekday">${day}</div>`
  ).join("");

  const first = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < first; i++) {
    html += `<div class="calendar-day blank"></div>`;
  }

  for (let day = 1; day <= totalDays; day++) {
    const value = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const hasEvent = data.events.some(event => event.date === value);

    html += `
      <button class="calendar-day
        ${value === today() ? "today" : ""}
        ${value === selectedDate ? "selected" : ""}
        ${hasEvent ? "has-event" : ""}"
        data-calendar-date="${value}">${day}</button>`;
  }

  $("calendarGrid").innerHTML = html;
  renderEvents();
}

function renderEvents() {
  $("selectedDateTitle").textContent = dateText(selectedDate) + " ♡";

  const events = data.events.filter(event => event.date === selectedDate);

  $("eventList").innerHTML = events.length ? events.map(event => `
    <div class="event-item">
      <span>🌸</span>
      <strong>${safe(event.title)}</strong>
      <button data-delete-event="${safe(event.id)}">×</button>
    </div>
  `).join("") : `<p style="font-size:11px;color:#a58e99;margin:15px 0">No events on this day.</p>`;
}

/* ==========================================
   UNSENT THOUGHTS
========================================== */

$("saveUnsentBtn").addEventListener("click", () => {
  const title = $("unsentTitle").value.trim() || "An unsent thought";
  const text = $("unsentText").value.trim();

  if (!text) {
    toast("Write something first. Let it out ♡");
    return;
  }

  data.unsent.unshift({ id: id(), title, text, date: today() });
  saveData();

  $("unsentTitle").value = "";
  $("unsentText").value = "";

  renderUnsent();
  toast("Your thought is saved in your private corner 🤍");
});

function renderUnsent() {
  $("unsentList").innerHTML = data.unsent.length ? data.unsent.map(item => `
    <article class="unsent-card">
      <h3>${safe(item.title)}</h3>
      <small style="color:#b18d9e">${dateText(item.date)}</small>
      <p>${safe(item.text)}</p>
      <button class="text-button" data-delete-unsent="${safe(item.id)}">Delete thought</button>
    </article>
  `).join("") : empty("🤍", "A quiet little corner", "Your unsent thoughts will live here.");
}

/* ==========================================
   TINY VICTORIES
========================================== */

$("addVictoryBtn").addEventListener("click", addVictory);

$("victoryInput").addEventListener("keydown", e => {
  if (e.key === "Enter") addVictory();
});

function addVictory() {
  const text = $("victoryInput").value.trim();

  if (!text) {
    toast("Tell us about your little win ✨");
    return;
  }

  data.victories.unshift({ id: id(), text, date: today() });
  $("victoryInput").value = "";

  saveData();
  renderVictories();
  toast("You did that! Be proud of yourself ✨");
}

function renderVictories() {
  $("victoryList").innerHTML = data.victories.length
    ? data.victories.map(item => `
      <article class="victory-card">
        <span>🏆</span>
        <button data-delete-victory="${safe(item.id)}">×</button>
        <p>${safe(item.text)}</p>
        <small>${dateText(item.date)}</small>
      </article>
    `).join("")
    : empty("✨", "Your wins deserve a place", "Celebrate the little things here.");
}

/* ==========================================
   FORM SUBMISSIONS
========================================== */

modalContent.addEventListener("submit", event => {
  event.preventDefault();

  if (event.target.id === "noteForm") {
    const board = $("scrapboard");
    const color = $("noteColor").value;

    data.notes.unshift({
      id: id(),
      title: $("noteTitle").value.trim(),
      text: $("noteText").value.trim(),
      color,
      sticker: selectedSticker,
      date: today(),
      x: Math.max(8, Math.min(40, board.clientWidth / 2 - 90)),
      y: 75 + (data.notes.length % 3) * 180
    });

    saveData();
    closeModal();
    renderNotes();
    toast("A new little piece of you is pinned! 🎀");
  }

  if (event.target.id === "letterForm") {
    const openDate = $("letterOpenDate").value;

    if (openDate < today()) {
      toast("Choose today or a future date.");
      return;
    }

    data.letters.unshift({
      id: id(),
      title: $("letterTitle").value.trim(),
      text: $("letterText").value.trim(),
      openDate,
      created: today()
    });

    saveData();
    closeModal();
    renderLetters();
    toast("Your letter has been sealed! 💌");
  }
});

/* ==========================================
   LIST CLICK HANDLERS
========================================== */

$("lettersList").addEventListener("click", event => {
  const open = event.target.closest("[data-open-letter]");
  const remove = event.target.closest("[data-delete-letter]");

  if (open) {
    const letter = data.letters.find(l => l.id === open.dataset.openLetter);

    if (!letter || letter.openDate > today()) return;

    openModal(`
      <div style="text-align:center;font-size:35px">💌</div>
      <span class="eyebrow">A LETTER FROM YOUR PAST SELF</span>
      <h3>${safe(letter.title)}</h3>
      <p style="font-size:10px;color:#a88e9b">Written ${dateText(letter.created)}</p>
      <div style="margin-top:18px;background:#fff2e4;border-radius:12px;padding:20px;font-size:13px;line-height:1.9;white-space:pre-wrap;overflow-wrap:anywhere">${safe(letter.text)}</div>
      <button class="primary-button full-button" id="closeOpenedLetter">Keep this memory ♡</button>
    `);

    $("closeOpenedLetter").addEventListener("click", closeModal);
  }

  if (remove) {
    data.letters = data.letters.filter(l => l.id !== remove.dataset.deleteLetter);
    saveData();
    renderLetters();
    toast("Letter removed.");
  }
});

$("taskList").addEventListener("click", event => {
  const toggle = event.target.closest("[data-toggle-task]");
  const remove = event.target.closest("[data-delete-task]");

  if (toggle) {
    const task = data.tasks.find(t => t.id === toggle.dataset.toggleTask);
    if (task) task.done = toggle.checked;

    saveData();
    renderTasks();
  }

  if (remove) {
    data.tasks = data.tasks.filter(t => t.id !== remove.dataset.deleteTask);
    saveData();
    renderTasks();
    toast("Task removed.");
  }
});

$("calendarGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-calendar-date]");
  if (!button) return;

  selectedDate = button.dataset.calendarDate;
  $("eventDate").value = selectedDate;
  renderCalendar();
});

$("prevMonth").addEventListener("click", () => {
  calendarDate.setDate(1);
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
  calendarDate.setDate(1);
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});

$("saveEventBtn").addEventListener("click", () => {
  const title = $("eventName").value.trim();
  const date = $("eventDate").value;

  if (!title || !date) {
    toast("Give your event a name and a date ♡");
    return;
  }

  data.events.push({ id: id(), title, date });
  selectedDate = date;
  calendarDate = new Date(date + "T12:00:00");

  $("eventName").value = "";
  $("eventDate").value = "";

  saveData();
  renderCalendar();
  toast("Your special date is saved! 🌸");
});

$("eventList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-event]");
  if (!button) return;

  data.events = data.events.filter(e => e.id !== button.dataset.deleteEvent);
  saveData();
  renderCalendar();
  toast("Event removed.");
});

$("unsentList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-unsent]");
  if (!button) return;

  data.unsent = data.unsent.filter(e => e.id !== button.dataset.deleteUnsent);
  saveData();
  renderUnsent();
  toast("Thought removed.");
});

$("victoryList").addEventListener("click", event => {
  const button = event.target.closest("[data-delete-victory]");
  if (!button) return;

  data.victories = data.victories.filter(v => v.id !== button.dataset.deleteVictory);
  saveData();
  renderVictories();
  toast("Victory removed.");
});

/* ==========================================
   REMINDERS
========================================== */

function checkReminders() {
  const dueTasks = data.tasks.filter(t => !t.done && t.due === today());
  const todayEvents = data.events.filter(e => e.date === today());

  const messages = [];

  if (dueTasks.length) {
    messages.push(`${dueTasks.length} task${dueTasks.length > 1 ? "s" : ""} due today`);
  }

  if (todayEvents.length) {
    messages.push(`${todayEvents.length} special event${todayEvents.length > 1 ? "s" : ""} today`);
  }

  if (messages.length) {
    setTimeout(() => toast("A little reminder: " + messages.join(" · ")), 900);
  }
}

/* ==========================================
   INITIALIZE
========================================== */

$("eventDate").value = today();

renderNotes();
renderJournal();
renderGarden();
renderLetters();
renderTasks();
renderCalendar();
renderUnsent();
renderVictories();

updateHome();
checkReminders();

console.log("♡ Little Notes is ready. Welcome to your little world!");
