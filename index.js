const STORAGE_KEY = 'todo';

const form = document.getElementById('form');
const input = document.getElementById('input');
const dueDateInput = document.getElementById('due-date');
const todoList = document.getElementById('todo');
const emptyState = document.getElementById('empty-state');
const totalCount = document.getElementById('total-count');
const activeCount = document.getElementById('active-count');
const completedCount = document.getElementById('completed-count');
const statusText = document.getElementById('status-text');
const clearCompletedButton = document.getElementById('clear-completed');
const filterButtons = Array.from(document.querySelectorAll('.filter-button'));

const state = {
	todos: loadTodos(),
	filter: 'all',
	editingIndex: null,
};

form.addEventListener('submit', handleFormSubmit);
todoList.addEventListener('click', handleTodoListClick);
todoList.addEventListener('dblclick', handleTodoListDoubleClick);
todoList.addEventListener('keydown', handleTodoListKeydown);
clearCompletedButton.addEventListener('click', clearCompletedTodos);

filterButtons.forEach((button) => {
	button.addEventListener('click', () => {
		state.filter = button.dataset.filter;
		state.editingIndex = null;
		render();
	});
});

render();

function handleFormSubmit(event) {
	event.preventDefault();

	const text = input.value.trim();
	if (!text) {
		input.focus();
		return;
	}

	state.todos.unshift({
		text,
		completed: false,
		dueAt: normalizeDueAt(dueDateInput.value),
	});

	input.value = '';
	dueDateInput.value = '';
	state.filter = 'all';
	state.editingIndex = null;
	saveTodos();
	render();
	input.focus();
}

function handleTodoListClick(event) {
	const actionButton = event.target.closest('button[data-action]');
	if (!actionButton) {
		return;
	}

	const index = Number(actionButton.dataset.index);
	const action = actionButton.dataset.action;

	if (!Number.isInteger(index) || !state.todos[index]) {
		return;
	}

	if (action === 'toggle') {
		state.todos[index].completed = !state.todos[index].completed;
		state.editingIndex = null;
		saveTodos();
		render();
		return;
	}

	if (action === 'delete') {
		state.todos.splice(index, 1);
		state.editingIndex = null;
		saveTodos();
		render();
		return;
	}

	if (action === 'edit') {
		state.editingIndex = index;
		render();
		return;
	}

	if (action === 'save') {
		const editInput = todoList.querySelector(`.todo-edit-input[data-index="${index}"]`);
		const editDateInput = todoList.querySelector(`.todo-edit-date-input[data-index="${index}"]`);
		if (!editInput || !editDateInput) {
			return;
		}

		commitEdit(index, editInput.value, editDateInput.value);
		return;
	}

	if (action === 'cancel') {
		state.editingIndex = null;
		render();
	}
}

function handleTodoListDoubleClick(event) {
	const textElement = event.target.closest('.todo-text');
	if (!textElement) {
		return;
	}

	const index = Number(textElement.dataset.index);
	if (!Number.isInteger(index) || !state.todos[index]) {
		return;
	}

	state.editingIndex = index;
	render();
}

function handleTodoListKeydown(event) {
	const editField = event.target.closest('.todo-edit-input, .todo-edit-date-input');
	if (!editField) {
		return;
	}

	const index = Number(editField.dataset.index);
	if (!Number.isInteger(index) || !state.todos[index]) {
		return;
	}

	if (event.key === 'Enter') {
		event.preventDefault();
		const editInput = todoList.querySelector(`.todo-edit-input[data-index="${index}"]`);
		const editDateInput = todoList.querySelector(`.todo-edit-date-input[data-index="${index}"]`);
		if (!editInput || !editDateInput) {
			return;
		}

		commitEdit(index, editInput.value, editDateInput.value);
	}

	if (event.key === 'Escape') {
		state.editingIndex = null;
		render();
	}
}

function commitEdit(index, nextText, nextDueAt) {
	const trimmedText = nextText.trim();
	if (!trimmedText) {
		const editInput = todoList.querySelector(`.todo-edit-input[data-index="${index}"]`);
		if (editInput) {
			editInput.focus();
			editInput.select();
		}
		return;
	}

	state.todos[index].text = trimmedText;
	state.todos[index].dueAt = normalizeDueAt(nextDueAt);
	state.editingIndex = null;
	saveTodos();
	render();
}

function clearCompletedTodos() {
	const hasCompletedTodos = state.todos.some((todo) => todo.completed);
	if (!hasCompletedTodos) {
		return;
	}

	state.todos = state.todos.filter((todo) => !todo.completed);
	state.editingIndex = null;
	saveTodos();
	render();
}

function loadTodos() {
	const storedTodos = localStorage.getItem(STORAGE_KEY);
	if (!storedTodos) {
		return [];
	}

	try {
		const parsedTodos = JSON.parse(storedTodos);
		if (!Array.isArray(parsedTodos)) {
			console.error('Stored todos are not an array.');
			return [];
		}

		return parsedTodos
			.map(normalizeTodo)
			.filter(Boolean);
	} catch (error) {
		console.error('Failed to parse stored todos.', error);
		return [];
	}
}

function normalizeTodo(todo) {
	if (!todo || typeof todo.text !== 'string') {
		return null;
	}

	const trimmedText = todo.text.trim();
	if (!trimmedText) {
		return null;
	}

	return {
		text: trimmedText,
		completed: Boolean(todo.completed),
		dueAt: normalizeDueAt(todo.dueAt),
	};
}

function saveTodos() {
	const todosToStore = state.todos.map((todo) => {
		const storedTodo = {
			text: todo.text,
			completed: todo.completed,
		};

		if (todo.dueAt) {
			storedTodo.dueAt = todo.dueAt;
		}

		return storedTodo;
	});

	localStorage.setItem(STORAGE_KEY, JSON.stringify(todosToStore));
}

function render() {
	const indexedTodos = state.todos.map((todo, index) => ({ todo, index }));
	const visibleTodos = indexedTodos.filter(({ todo }) => matchesFilter(todo));
	const completedTodos = state.todos.filter((todo) => todo.completed).length;
	const activeTodos = state.todos.length - completedTodos;

	todoList.innerHTML = '';

	visibleTodos.forEach(({ todo, index }) => {
		todoList.appendChild(createTodoItem(todo, index));
	});

	totalCount.textContent = String(state.todos.length);
	activeCount.textContent = String(activeTodos);
	completedCount.textContent = String(completedTodos);
	statusText.textContent = buildStatusText(activeTodos, completedTodos);
	clearCompletedButton.disabled = completedTodos === 0;
	emptyState.hidden = visibleTodos.length > 0;

	filterButtons.forEach((button) => {
		button.classList.toggle('is-active', button.dataset.filter === state.filter);
	});

	if (state.editingIndex !== null) {
		const editInput = todoList.querySelector(`.todo-edit-input[data-index="${state.editingIndex}"]`);
		if (editInput) {
			editInput.focus();
			editInput.select();
		}
	}
}

function matchesFilter(todo) {
	if (state.filter === 'active') {
		return !todo.completed;
	}

	if (state.filter === 'completed') {
		return todo.completed;
	}

	return true;
}

function buildStatusText(activeTodos, completedTodos) {
	const scheduledTodos = state.todos.filter((todo) => todo.dueAt).length;

	if (state.todos.length === 0) {
		return 'まだタスクはありません。';
	}

	if (activeTodos === 0) {
		return `すべて完了しました。完了済みは ${completedTodos} 件、日時設定は ${scheduledTodos} 件です。`;
	}

	return `進行中 ${activeTodos} 件、完了 ${completedTodos} 件、日時設定は ${scheduledTodos} 件です。`;
}

function createTodoItem(todo, index) {
	const isEditing = state.editingIndex === index;
	const item = document.createElement('li');
	item.className = `todo-item${todo.completed ? ' completed' : ''}${isEditing ? ' editing' : ''}`;

	if (isEditing) {
		const editWrap = document.createElement('div');
		editWrap.className = 'todo-edit-row';

		const editInput = document.createElement('input');
		editInput.className = 'todo-edit-input';
		editInput.type = 'text';
		editInput.value = todo.text;
		editInput.dataset.index = String(index);
		editInput.setAttribute('aria-label', 'タスクを編集');

		const editDateInput = document.createElement('input');
		editDateInput.className = 'todo-edit-input todo-edit-date-input';
		editDateInput.type = 'datetime-local';
		editDateInput.value = todo.dueAt || '';
		editDateInput.dataset.index = String(index);
		editDateInput.setAttribute('aria-label', '日時を編集');

		const editActions = document.createElement('div');
		editActions.className = 'todo-actions';
		editActions.appendChild(createActionButton('保存', 'save', index, 'primary'));
		editActions.appendChild(createActionButton('取消', 'cancel', index));

		editWrap.appendChild(editInput);
		editWrap.appendChild(editDateInput);
		editWrap.appendChild(editActions);
		item.appendChild(editWrap);
		return item;
	}

	const toggleButton = document.createElement('button');
	toggleButton.className = 'todo-toggle';
	toggleButton.type = 'button';
	toggleButton.dataset.action = 'toggle';
	toggleButton.dataset.index = String(index);
	toggleButton.setAttribute('aria-label', todo.completed ? '未完了に戻す' : '完了にする');
	toggleButton.innerHTML = '<span class="toggle-indicator"></span>';

	const content = document.createElement('div');
	content.className = 'todo-content';

	const text = document.createElement('span');
	text.className = 'todo-text';
	text.textContent = todo.text;
	text.dataset.index = String(index);

	const meta = document.createElement('span');
	meta.className = 'todo-meta';
	meta.textContent = buildMetaText(todo);

	content.appendChild(text);
	content.appendChild(meta);

	const actions = document.createElement('div');
	actions.className = 'todo-actions';
	actions.appendChild(createActionButton('編集', 'edit', index));
	actions.appendChild(createActionButton('削除', 'delete', index, 'danger'));

	item.appendChild(toggleButton);
	item.appendChild(content);
	item.appendChild(actions);

	return item;
}

function createActionButton(label, action, index, tone) {
	const button = document.createElement('button');
	button.className = `action-button${tone ? ` ${tone}` : ''}`;
	button.type = 'button';
	button.textContent = label;
	button.dataset.action = action;
	button.dataset.index = String(index);
	return button;
}

function normalizeDueAt(value) {
	if (typeof value !== 'string') {
		return '';
	}

	const trimmedValue = value.trim();
	if (!trimmedValue) {
		return '';
	}

	const date = new Date(trimmedValue);
	if (Number.isNaN(date.getTime())) {
		console.error('Invalid todo date value.', trimmedValue);
		return '';
	}

	return trimmedValue;
}

function buildMetaText(todo) {
	const statusLabel = todo.completed ? '完了済み' : '進行中';
	const dueLabel = formatDueDate(todo.dueAt);

	if (!dueLabel) {
		return statusLabel;
	}

	return `${statusLabel} | ${dueLabel}`;
}

function formatDueDate(dueAt) {
	if (!dueAt) {
		return '';
	}

	const date = new Date(dueAt);
	if (Number.isNaN(date.getTime())) {
		console.error('Failed to format todo date.', dueAt);
		return '';
	}

	return `予定: ${new Intl.DateTimeFormat('ja-JP', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	}).format(date)}`;
}
