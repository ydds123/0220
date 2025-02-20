// 获取DOM元素
const messagesContainer = document.getElementById('messages');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');

// 自动调整输入框高度
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
});

// 创建加载指示器元素
function createLoadingIndicator() {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loading-indicator';
    
    // 创建三个点状动画元素
    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.className = 'loading-dot';
        loadingDiv.appendChild(dot);
    }
    
    return loadingDiv;
}

// 添加消息到界面
function appendMessage(type, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;

    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    return messageDiv;
}

// 发送消息处理
async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    // 添加用户消息到界面
    appendMessage('user', message);
    userInput.value = '';
    userInput.style.height = 'auto';

    // 添加加载指示器
    const loadingIndicator = createLoadingIndicator();
    messagesContainer.appendChild(loadingIndicator);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
        // 发送请求到后端
        const response = await fetch('http://localhost:3000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
        });

        if (!response.ok) throw new Error('网络请求失败');

        // 移除加载指示器
        loadingIndicator.remove();

        // 处理流式响应
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let aiResponse = '';
        let messageElement = null;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value);
            aiResponse += text;

            // 首次创建或更新AI消息元素
            if (!messageElement) {
                messageElement = appendMessage('ai', aiResponse);
            } else {
                messageElement.querySelector('.message-content').textContent = aiResponse;
            }

            // 滚动到最新消息
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    } catch (error) {
        // 移除加载指示器
        loadingIndicator.remove();
        
        console.error('Error:', error);
        appendMessage('ai', '抱歉，发生了一些错误，请稍后重试。');
    }
}

// 事件监听
sendButton.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});