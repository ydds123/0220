// 获取待办事项列表
let todos = JSON.parse(localStorage.getItem('todos')) || [];

// 更新任务计数
function updateTaskCount() {
    const pendingTasks = todos.filter(todo => !todo.completed).length;
    document.getElementById('taskCount').textContent = `You have ${pendingTasks} pending tasks`;
}

// 渲染待办事项列表
function renderTodos() {
    const todoList = document.getElementById('todoList');
    todoList.innerHTML = '';

    todos.forEach((todo, index) => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = todo.completed;
        checkbox.onchange = () => toggleTodo(index);

        const span = document.createElement('span');
        span.textContent = todo.text;

        const deleteButton = document.createElement('button');
        deleteButton.className = 'delete-btn';
        deleteButton.textContent = '🗑️';
        deleteButton.onclick = () => deleteTodo(index);

        li.appendChild(checkbox);
        li.appendChild(span);
        li.appendChild(deleteButton);
        todoList.appendChild(li);
    });

    // 更新任务计数
    updateTaskCount();

    // 保存到本地存储
    localStorage.setItem('todos', JSON.stringify(todos));
}

// 添加待办事项
function addTodo() {
    const input = document.getElementById('todoInput');
    const text = input.value.trim();

    if (text) {
        todos.push({
            text,
            completed: false
        });
        input.value = '';
        renderTodos();
    }
}

// 删除待办事项
function deleteTodo(index) {
    todos.splice(index, 1);
    renderTodos();
}

// 切换待办事项状态
function toggleTodo(index) {
    todos[index].completed = !todos[index].completed;
    renderTodos();
}

// 清除所有待办事项
function clearAll() {
    todos = [];
    renderTodos();
}

// 监听回车键添加待办事项
document.getElementById('todoInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

// 初始化渲染
renderTodos();