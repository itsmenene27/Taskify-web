const togglemode = document.getElementById("themeToggle");
const modeText = document.getElementById("modeText");
// Drag
let dragging = null;
// Counter to track original add order for Reset
let addCounter = 0;

togglemode.addEventListener("change", function () {
  if (this.checked) {
    document.body.classList.add("dark-mode");
    modeText.textContent = "Dark Mode";
    console.log("Dark mode activated");
  } else {
    document.body.classList.remove("dark-mode");
    modeText.textContent = "Light Mode";
    console.log("Light mode activated");
  }
});

function addTask() {
  const input = document.getElementById("Bar");
  const taskText = input.value.trim();

  if (taskText === "") return;

  // Check for duplicate tasks
  const existingTasks = Array.from(document.querySelectorAll('.taskText'));
  const isDuplicate = existingTasks.some(task => 
    task.textContent.trim().toLowerCase() === taskText.toLowerCase()
  );

  if (isDuplicate) {
    alert(`Task "${taskText}" already exists. Please enter a different task.`);
    input.value = "";
    return;
  }

  const li = document.createElement("li");
  li.className = "taskItem";
  // for saving order
  li.dataset.id = 'task-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
  // record original add-order index for reset
  li.dataset.addIndex = addCounter++;
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "taskCheckbox";
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
      li.classList.add("selected");
      li.classList.add('completed');
      span.classList.add('completed');
    } else {
      li.classList.remove("selected");
      li.classList.remove('completed');
      span.classList.remove('completed');
    }
    updateStats();
  });

  const span = document.createElement("span");
  span.textContent = taskText;
  span.className = "taskText";

  const buttons = document.createElement("div");
  buttons.className = "taskButtons";

  const completeBtn = document.createElement("button");
  completeBtn.textContent = "✔";
  completeBtn.className = "completeBtn";
  completeBtn.onclick = () => {
    if (!span.classList.contains("completed")) {
      span.classList.add("completed");
      li.classList.add('completed');
    } else {
      span.classList.remove("completed");
      li.classList.remove('completed');
    }
    updateStats();
  };

  const deleteBtn = document.createElement("button");
  deleteBtn.textContent = "X";
  deleteBtn.className = "deleteBtn";
  deleteBtn.onclick = () => {
    const confirmed = confirm(`Are you sure you want to delete "${span.textContent}"?`);
    if (confirmed) {
      if (span.classList.contains("completed")) {
        completed--;
      }
      li.remove();
      deleted++;
      total--;
      updateStats();
      saveOrder();
    }
  };

  buttons.append(completeBtn, deleteBtn);
  li.append(checkbox, span, buttons);

  // Enable dragging on the task
  li.draggable = true;
  li.addEventListener('dragstart', (e) => {
    dragging = li;
    li.classList.add('dragging');
    try { e.dataTransfer.setData('text/plain', ''); } catch (err) { }
    e.dataTransfer.effectAllowed = 'move';
  });
  li.addEventListener('dragend', () => {
    li.classList.remove('dragging');
    dragging = null;
    updateStats();
    saveOrder();
  });

  // double-click
  span.addEventListener('dblclick', () => startEdit(li, span, deleteBtn));
  span.addEventListener('touchstart', (e) => {
    span._touchTimer = setTimeout(() => startEdit(li, span, deleteBtn), 600);
  });
  span.addEventListener('touchend', (e) => {
    if (span._touchTimer) { clearTimeout(span._touchTimer); span._touchTimer = null; }
    const now = Date.now();
    if (now - (span._lastTap || 0) < 300) startEdit(li, span, deleteBtn);
    span._lastTap = now;
  });

  document.getElementById("taskList").appendChild(li);

  total++;
  sortState = "none";
  updateStats();
  saveOrder();
  input.value = "";
}

// Persist the order of tasks
function saveOrder() {
  try {
    const taskList = document.getElementById('taskList');
    const ids = Array.from(taskList.children).map(li => ({id: li.dataset.id || null, text: li.querySelector('.taskText')?.textContent || '', completed: li.querySelector('.taskText')?.classList.contains('completed')||false}));
    localStorage.setItem('taskOrder', JSON.stringify(ids));
  } catch (e) {
    console.warn('saveOrder failed', e);
  }
}

// Try to apply a previously-saved order
function loadOrder() {
  try {
    const raw = localStorage.getItem('taskOrder');
    if (!raw) return;
    const saved = JSON.parse(raw);
    const taskList = document.getElementById('taskList');
    const current = Array.from(taskList.children);
    const map = new Map(current.map(el => [el.dataset.id, el]));
    saved.forEach(item => {
      if (!item || !item.id) return;
      const el = map.get(item.id);
      if (el) taskList.appendChild(el);
    });
    // Update stats after reordering
    updateStats();
  } catch (e) {
    console.warn('loadOrder failed', e);
  }
}

// Toggle delete-button availability when editing is active
function setEditingState(isEditing) {
  try {
    window.__editingActive = !!isEditing;
    const delButtons = document.querySelectorAll('.deleteBtn');
    delButtons.forEach(b => b.disabled = !!isEditing);

    if (isEditing) document.body.setAttribute('data-editing', 'true');
    else document.body.removeAttribute('data-editing');
  } catch (e) {
    console.warn('setEditingState failed', e);
  }
}

function sortTasksAZ() {
  const taskList = document.getElementById("taskList");
  const tasks = Array.from(taskList.children);
  
  tasks.sort((a, b) => {
    const textA = a.querySelector(".taskText").textContent.toLowerCase();
    const textB = b.querySelector(".taskText").textContent.toLowerCase();
    return textA.localeCompare(textB);
  });
  
  tasks.forEach(task => taskList.appendChild(task));
  sortState = "A-Z";
}

function sortTasksZA() {
  const taskList = document.getElementById("taskList");
  const tasks = Array.from(taskList.children);
  
  tasks.sort((a, b) => {
    const textA = a.querySelector(".taskText").textContent.toLowerCase();
    const textB = b.querySelector(".taskText").textContent.toLowerCase();
    return textB.localeCompare(textA);
  });
  
  tasks.forEach(task => taskList.appendChild(task));
  sortState = "Z-A";
}

function resetSort() {
  const taskList = document.getElementById("taskList");
  const tasks = Array.from(taskList.children);

  // Ensure tasks have an addIndex
  tasks.forEach((t, i) => {
    if (!t.dataset.addIndex) t.dataset.addIndex = i;
  });

  tasks.sort((a, b) => (parseInt(a.dataset.addIndex, 10) || 0) - (parseInt(b.dataset.addIndex, 10) || 0));
  tasks.forEach(task => taskList.appendChild(task));
  sortState = "none";
  // Persist the restored original order
  saveOrder();
}

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("button").addEventListener("click", addTask);
  document.getElementById("Bar").addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      addTask();
    }
  });
  document.getElementById("sortAZ").addEventListener("click", sortTasksAZ);
  document.getElementById("sortZA").addEventListener("click", sortTasksZA);
  document.getElementById("Reset").addEventListener("click", resetSort);
  document.getElementById("markComplete").addEventListener("click", () => markSelectedComplete());
  
  // Delete all selected tasks when user presses the Delete key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Delete') {
      // Do not allow delete while any task is being edited
      if (window.__editingActive || document.querySelector('.taskItem.editing')) {
        alert('Finish editing before deleting tasks.');
        return;
      }
      const checked = Array.from(document.querySelectorAll('.taskCheckbox:checked'));
      const count = checked.length;
      if (count === 0) return;
      const confirmed = confirm(`Are you sure you want to delete ${count} selected task${count > 1 ? 's' : ''}?`);
      if (!confirmed) return;
      checked.forEach(cb => {
        const li = cb.closest('.taskItem');
        if (!li) return;
        const span = li.querySelector('.taskText');
        if (span && span.classList.contains('completed')) completed--;
        li.remove();
        deleted++;
        total--;
      });
      updateStats();
    }
    // Press 'c'
    if (e.key.toLowerCase() === 'c') {
      markSelectedComplete();
    }
  });
  // Container-level dragover to handle reordering
  const taskListContainer = document.getElementById('taskList');
  taskListContainer.addEventListener('dragover', (e) => {
    e.preventDefault();
    const afterElement = getDragAfterElement(taskListContainer, e.clientY);
    const draggingEl = document.querySelector('.dragging');
    if (!draggingEl) return;
    if (afterElement == null) taskListContainer.appendChild(draggingEl);
    else taskListContainer.insertBefore(draggingEl, afterElement);
  });
  // finalize drop and persist
  taskListContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    const draggingEl = document.querySelector('.dragging');
    if (draggingEl) draggingEl.classList.remove('dragging');
    saveOrder();
  });

  // load saved order (if any)
  loadOrder();
});

function markSelectedComplete() {
  const checked = Array.from(document.querySelectorAll('.taskCheckbox:checked'));
  const count = checked.length;
  if (count === 0) return;
  // Confirm the action
  const confirmed = confirm(`Mark ${count} selected task${count > 1 ? 's' : ''} as completed?`);
  if (!confirmed) return;
  checked.forEach(cb => {
    const li = cb.closest('.taskItem');
    if (!li) return;
    const span = li.querySelector('.taskText');
    if (!span) return;
    if (!span.classList.contains('completed')) {
      span.classList.add('completed');
      completed++;
    }
  });
  updateStats();
}

// Find the element after which the dragged item should be inserted
function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.taskItem:not(.dragging)')];

  let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
  for (const child of draggableElements) {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      closest = { offset, element: child };
    }
  }
  return closest.element;
}

// Start inline editing for a task
function startEdit(li, span, deleteBtn) {
  if (!li || li.classList.contains('editing')) return;
  li.classList.add('editing');
  // disable all delete buttons while any task is being edited
  setEditingState(true);

  const prevText = span.textContent;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'editInput';
  input.value = prevText;
  // Replace span with input
  span.replaceWith(input);
  input.focus();
  input.setSelectionRange(0, input.value.length);

  let done = false;
  function finish(save) {
    if (done) return;
    
    let newText = prevText;
    let shouldFinish = true;
    
    if (save) {
      const candidate = input.value.trim();
      if (candidate === '') {
        newText = prevText;
      } else if (candidate.toLowerCase() === prevText.toLowerCase()) {
        // Allow keeping the same name
        newText = candidate;
      } else {
        // Prevent duplicates among other tasks
        const otherSpans = Array.from(document.querySelectorAll('.taskText')).filter(el => el !== span);
        const exists = otherSpans.some(el => el.textContent.trim().toLowerCase() === candidate.toLowerCase());
        if (exists) {
          alert('A task with this name already exists. Please choose a different name.');
          // Allow user to continue editing
          shouldFinish = false;
          input.focus();
          input.select();
          return;
        }
        newText = candidate;
      }
    }
    
    if (!shouldFinish) return;
    
    done = true;
    span.textContent = newText;
    input.replaceWith(span);
    li.classList.remove('editing');
    // Recompute whether any editing remains and update delete-button state
    setEditingState(document.querySelectorAll('.taskItem.editing').length > 0);
    if (newText !== prevText) {
      edited = edited + 1;
    }
    updateStats();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finish(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    }
  });
  input.addEventListener('blur', () => {
    // Only finish if done is not already set
    if (!done) finish(true);
  });
}

let total = 0;
let completed = 0;
let edited = 0;
let deleted = 0;
let sortState = "none";

function updateStats() {
  // Recompute total and completed from the DOM to keep counts accurate
  const allTasks = document.querySelectorAll('.taskItem');
  const completedTasks = document.querySelectorAll('.taskText.completed');
  total = allTasks.length;
  completed = completedTasks.length;

  document.getElementById("total").textContent = total;
  document.getElementById("completed").textContent = completed;
  document.getElementById("edited").textContent = edited;
  document.getElementById("deleted").textContent = deleted;
}
  
(async function runManualVerification() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const btn = document.getElementById('button');
  const input = document.getElementById('Bar');
  const lg = msg => console.log('[VERIF]', msg);

  function add(text) { input.value = text; btn.click(); }

  // 1) Add tasks
  add('Task A'); await wait(120);
  add('Task B'); await wait(120);
  add('Task C'); await wait(120);
  lg('Added 3 tasks → total=' + document.querySelectorAll('.taskItem').length);

  // 2) Mark second task complete (click complete button)
  document.querySelectorAll('.taskItem')[1].querySelector('.completeBtn').click();
  await wait(120);
  lg('Completed count=' + document.querySelectorAll('.taskText.completed').length);

  // 3) Select first and last and press Delete key (bulk delete)
  const checks = document.querySelectorAll('.taskCheckbox');
  checks[0].checked = true; checks[0].dispatchEvent(new Event('change'));
  checks[2].checked = true; checks[2].dispatchEvent(new Event('change'));
  await wait(120);
  lg('Selected for deletion=' + document.querySelectorAll('.taskCheckbox:checked').length);

  // Dispatch Delete key
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }));
  await wait(300);
  lg('After Delete → total=' + document.querySelectorAll('.taskItem').length +
     ', deleted counter=' + document.getElementById('deleted').textContent);

  // 4) Duplicate-edit validation: add tasks and attempt editing to duplicate
  add('DuplicateTest'); await wait(120);
  add('Another'); await wait(120);
  const items = document.querySelectorAll('.taskItem');
  const target = items[1]; // pick second item for edit
  const span = target.querySelector('.taskText');
  // Start inline edit
  startEdit(target, span, target.querySelector('.deleteBtn'));
  await wait(200);
  const inp = target.querySelector('.editInput');
  if (!inp) { lg('Edit input not found (FAILED)'); return; }
  // Try to set duplicate name
  inp.value = 'DuplicateTest';
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  // Wait for user to dismiss alert
  await wait(500);
  const stillEditing = !!target.querySelector('.editInput');
  lg(stillEditing ? 'Duplicate prevented — still editing (expected)' : 'Duplicate allowed (ERROR)');

  if (stillEditing) {
    // Complete edit
    const stillInp = target.querySelector('.editInput');
    stillInp.value = 'UniqueName';
    stillInp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await wait(200);
    lg('Saved new name → ' + target.querySelector('.taskText').textContent);
  }

  // Final counts
  await wait(120);
  lg('Final totals: total=' + document.querySelectorAll('.taskItem').length +
     ', completed=' + document.querySelectorAll('.taskText.completed').length +
     ', edited=' + document.getElementById('edited').textContent +
     ', deleted=' + document.getElementById('deleted').textContent);
})();