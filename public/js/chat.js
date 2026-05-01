let socket = null;
let currentNickname = null;
let typingTimeout = null;

const chatButton = document.getElementById('chatButton');
const chatModal = document.getElementById('chatModal');
const chatClose = document.getElementById('chatClose');
const nicknameContainer = document.getElementById('nicknameContainer');
const chatMessagesDiv = document.getElementById('chatMessages');
const nicknameInput = document.getElementById('nicknameInput');
const joinChatBtn = document.getElementById('joinChatBtn');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const fileInput = document.getElementById('fileInput');
const fileLabel = document.getElementById('fileLabel');
const messagesContainer = document.getElementById('messagesContainer');
const typingIndicator = document.getElementById('typingIndicator');

chatButton.addEventListener('mouseenter', function() {
    chatButton.classList.add('expanded');
});

chatButton.addEventListener('mouseleave', function() {
    chatButton.classList.remove('expanded');
});

chatButton.addEventListener('click', function(e) {
    e.stopPropagation();
    chatModal.classList.toggle('open');
    if (chatModal.classList.contains('open') && socket && currentNickname) {
        setTimeout(function() { messageInput.focus(); }, 100);
    }
});

chatClose.addEventListener('click', function() {
    chatModal.classList.remove('open');
});

function getFormattedDateTime() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return day + '.' + month + '.' + year + ' ' + hours + ':' + minutes;
}

function addSystemMessage(text) {
    const systemDiv = document.createElement('div');
    systemDiv.className = 'system-message';
    systemDiv.textContent = text;
    messagesContainer.appendChild(systemDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addMessage(data) {
    const messageDiv = document.createElement('div');
    const isOwn = (data.nickname === currentNickname);
    messageDiv.className = 'message ' + (isOwn ? 'message-own' : 'message-other');
    
    let content = '';
    content += '<div class="message-nickname">' + escapeHtml(data.nickname) + '</div>';
    
    if (data.type === 'file') {
        const ext = data.originalName.split('.').pop().toLowerCase();
        const isImage = (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'gif' || ext === 'webp');
        let displayName = data.originalName;
        if (displayName.length > 30) {
            displayName = displayName.substring(0, 27) + '...';
        }
        
        content += '<div class="message-text file-message">';
        content += '<a href="' + data.url + '" target="_blank" class="file-link">📎 ' + escapeHtml(displayName) + '</a>';
        if (isImage) {
            content += '<div><img src="' + data.url + '" class="file-preview" alt="' + escapeHtml(displayName) + '"></div>';
        }
        content += '</div>';
    } else {
        content += '<div class="message-text">' + escapeHtml(data.text) + '</div>';
    }
    
    content += '<div class="message-time">' + (data.timestamp || getFormattedDateTime()) + '</div>';
    messageDiv.innerHTML = content;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

joinChatBtn.addEventListener('click', function() {
    const nickname = nicknameInput.value.trim();
    if (nickname === '') {
        alert('Введите никнейм');
        return;
    }
    
    currentNickname = nickname;
    socket = io();
    
    socket.on('connect', function() {
        socket.emit('setNickname', currentNickname);
    });
    
    socket.on('chatHistory', function(history) {
        messagesContainer.innerHTML = '';
        if (history && history.length > 0) {
            for (let i = 0; i < history.length; i++) {
                addMessage(history[i]);
            }
        }
        setTimeout(function() {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 100);
    });
    
    socket.on('chatMessage', function(data) {
        addMessage(data);
    });
    
    socket.on('fileMessage', function(data) {
        addMessage(data);
    });
    
    socket.on('userJoined', function(msg) {
        addSystemMessage(msg);
    });
    
    socket.on('userLeft', function(msg) {
        addSystemMessage(msg);
    });
    
    socket.on('userTyping', function(nickname) {
        if (nickname !== currentNickname) {
            typingIndicator.textContent = nickname + ' печатает...';
            if (typingTimeout) clearTimeout(typingTimeout);
            typingTimeout = setTimeout(function() {
                typingIndicator.textContent = '';
            }, 2000);
        }
    });
    
    socket.on('userStopTyping', function(nickname) {
        if (nickname !== currentNickname) {
            typingIndicator.textContent = '';
        }
    });
    
    nicknameContainer.style.display = 'none';
    chatMessagesDiv.style.display = 'flex';
    messageInput.disabled = false;
    fileInput.disabled = false;
    sendBtn.disabled = false;
    fileLabel.style.opacity = '1';
    fileLabel.style.cursor = 'pointer';
    
    setTimeout(function() { messageInput.focus(); }, 100);
});

sendBtn.addEventListener('click', function() {
    const text = messageInput.value.trim();
    if (text === '') return;
    
    if (socket && currentNickname) {
        socket.emit('chatMessage', { text: text });
        messageInput.value = '';
        messageInput.focus();
    }
});

messageInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && sendBtn.disabled === false && messageInput.value.trim() !== '') {
        e.preventDefault();
        sendBtn.click();
    }
});

messageInput.addEventListener('input', function() {
    if (socket && currentNickname) {
        socket.emit('typing');
        if (typingTimeout) clearTimeout(typingTimeout);
        typingTimeout = setTimeout(function() {
            if (socket) socket.emit('stopTyping');
        }, 1000);
    }
});

fileLabel.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();
    if (socket && currentNickname && fileInput.disabled === false) {
        fileInput.click();
    }
    return false;
});

fileInput.addEventListener('click', function(e) {
    e.stopPropagation();
});

fileInput.addEventListener('change', function(e) {
    e.stopPropagation();
    const file = fileInput.files[0];
    if (!file) return;
    
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        alert('Файл слишком большой. Максимум 5MB');
        fileInput.value = '';
        return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    const originalName = file.name;
    
    fetch('/upload', {
        method: 'POST',
        body: formData
    }).then(function(response) {
        if (!response.ok) {
            return response.json().then(function(errData) {
                throw new Error(errData.error || 'Ошибка загрузки');
            });
        }
        return response.json();
    }).then(function(data) {
        if (socket && currentNickname) {
            socket.emit('fileMessage', {
                filename: data.filename,
                originalName: originalName,
                url: data.url
            });
        }
        fileInput.value = '';
    }).catch(function(error) {
        console.error('Ошибка:', error);
        alert('Ошибка загрузки файла: ' + error.message);
        fileInput.value = '';
    });
});

document.addEventListener('click', function(e) {
    if (chatModal && chatButton) {
        if (!chatModal.contains(e.target) && !chatButton.contains(e.target) && chatModal.classList.contains('open')) {
            chatModal.classList.remove('open');
        }
    }
});

document.addEventListener('DOMContentLoaded', function() {
    if (messageInput) {
        messageInput.disabled = true;
        sendBtn.disabled = true;
        fileInput.disabled = true;
    }
});