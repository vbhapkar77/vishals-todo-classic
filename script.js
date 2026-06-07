// Where the Express + Render API lives.
const API_URL = "https://vishals-todo-api.onrender.com";

const $ = (id) => document.getElementById(id);
const list = $("list");
const stateLoading = $("state-loading");
const stateWarming = $("state-warming");
const stateEmpty = $("state-empty");
const stateError = $("state-error");
const errorMsg = $("error-msg");
const addForm = $("add-form");
const addInput = $("add-input");
const template = $("todo-template");

let todos = [];
let filter = "all";
let warmingTimer = null;

// ---- API ----
const api = {
  list: () => fetch(`${API_URL}/api/todos`).then(handle),
  create: (text) =>
    fetch(`${API_URL}/api/todos`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    }).then(handle),
  update: (id, patch) =>
    fetch(`${API_URL}/api/todos/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(patch),
    }).then(handle),
  remove: (id) =>
    fetch(`${API_URL}/api/todos/${id}`, { method: "DELETE" }).then(handle),
};

async function handle(res) {
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const j = await res.json();
      if (j.error) msg = j.error;
    } catch {}
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

// ---- render ----
function visibleTodos() {
  if (filter === "active") return todos.filter((t) => !t.done);
  if (filter === "done") return todos.filter((t) => t.done);
  return todos;
}

function render() {
  const visible = visibleTodos();
  list.innerHTML = "";
  visible.forEach((todo) => list.appendChild(buildItem(todo)));

  $("count-all").textContent = todos.length;
  $("count-active").textContent = todos.filter((t) => !t.done).length;
  $("count-done").textContent = todos.filter((t) => t.done).length;

  stateLoading.hidden = true;
  stateWarming.hidden = true;
  stateError.hidden = true;
  if (visible.length === 0) {
    stateEmpty.hidden = false;
    if (filter === "all") {
      $("empty-title").textContent = "All clear.";
      $("empty-sub").textContent =
        "Add your first todo above to get started.";
    } else if (filter === "active") {
      $("empty-title").textContent = "Nothing left to do.";
      $("empty-sub").textContent = "Either done or empty — both are wins.";
    } else {
      $("empty-title").textContent = "Nothing finished yet.";
      $("empty-sub").textContent = "Knock something off the list above.";
    }
  } else {
    stateEmpty.hidden = true;
  }
}

function buildItem(todo) {
  const node = template.content.cloneNode(true).querySelector(".todo");
  node.dataset.id = todo.id;
  if (todo.done) node.classList.add("is-done");
  node.querySelector(".todo__text").textContent = todo.text;
  const checkbox = node.querySelector('input[type="checkbox"]');
  checkbox.checked = todo.done;

  checkbox.addEventListener("change", async () => {
    const newDone = checkbox.checked;
    node.classList.toggle("is-done", newDone);
    try {
      const updated = await api.update(todo.id, { done: newDone });
      Object.assign(todo, updated);
      render();
    } catch (e) {
      checkbox.checked = !newDone;
      node.classList.toggle("is-done", !newDone);
      alert("Couldn't update todo: " + e.message);
    }
  });

  node.querySelector(".todo__delete").addEventListener("click", async () => {
    node.classList.add("is-removing");
    try {
      await api.remove(todo.id);
      todos = todos.filter((t) => t.id !== todo.id);
      setTimeout(render, 220);
    } catch (e) {
      node.classList.remove("is-removing");
      alert("Couldn't delete todo: " + e.message);
    }
  });

  return node;
}

// ---- handlers ----
addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = addInput.value.trim();
  if (!text) return;
  const btn = addForm.querySelector("button");
  btn.disabled = true;
  try {
    const created = await api.create(text);
    todos.unshift(created);
    addInput.value = "";
    render();
  } catch (err) {
    alert("Couldn't add todo: " + err.message);
  } finally {
    btn.disabled = false;
    addInput.focus();
  }
});

document.querySelectorAll(".filter").forEach((b) => {
  b.addEventListener("click", () => {
    filter = b.dataset.filter;
    document
      .querySelectorAll(".filter")
      .forEach((x) => x.classList.toggle("is-active", x === b));
    render();
  });
});

$("retry-btn").addEventListener("click", load);

// ---- boot ----
async function load() {
  stateLoading.hidden = false;
  stateWarming.hidden = true;
  stateEmpty.hidden = true;
  stateError.hidden = true;
  list.innerHTML = "";

  // If the first fetch takes >2.5s, show the "waking server" message
  warmingTimer = setTimeout(() => {
    stateLoading.hidden = true;
    stateWarming.hidden = false;
  }, 2500);

  try {
    todos = await api.list();
    clearTimeout(warmingTimer);
    render();
  } catch (err) {
    clearTimeout(warmingTimer);
    stateLoading.hidden = true;
    stateWarming.hidden = true;
    stateError.hidden = false;
    errorMsg.textContent = err.message;
  }
}

load();
