const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    },
    transports: ['websocket', 'polling']
});
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const MAX_HISTORY = 100;
const chatHistoryFile = path.join(__dirname, 'chat-history.json');

function loadChatHistory() {
    try {
        if (fs.existsSync(chatHistoryFile)) {
            const data = fs.readFileSync(chatHistoryFile, 'utf8');
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed) && parsed.length > 0) {
                console.log('Загружено сообщений из файла:', parsed.length);
                return parsed.slice(-MAX_HISTORY);
            }
        }
    } catch (err) {
        console.error('Ошибка загрузки истории чата:', err);
    }
    console.log('Новый файл истории будет создан');
    return [];
}

function saveChatHistory(history) {
    try {
        const toSave = history.slice(-MAX_HISTORY);
        fs.writeFileSync(chatHistoryFile, JSON.stringify(toSave, null, 2));
        console.log('История сохранена, записей:', toSave.length);
    } catch (err) {
        console.error('Ошибка сохранения истории чата:', err);
    }
}

let chatHistory = loadChatHistory();
console.log('Текущая история содержит записей:', chatHistory.length);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const cleanName = file.originalname.replace(/[^a-zA-Zа-яА-Я0-9._-]/g, '_');
        cb(null, uniqueSuffix + '-' + cleanName);
    }
});

const upload = multer({ storage: storage, limits: { fileSize: 5 * 1024 * 1024 } });

const restRouter = require('./routes/rest');
app.use('/api', restRouter);

app.get('/', (req, res) => {
    res.render('layout', { 
        title: 'Фитнес-клуб "Атлант"',
        pageTitle: 'Управление тренировками',
        body: 'index'
    });
});

app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Файл не загружен' });
    }
    res.json({ 
        filename: req.file.filename,
        originalName: req.file.originalname,
        url: `/uploads/${req.file.filename}`
    });
});

io.on('connection', (socket) => {
    console.log('Пользователь подключен:', socket.id);
    
    let currentNickname = 'Аноним';
    
    socket.emit('chatHistory', chatHistory);
    
    socket.on('setNickname', (nickname) => {
        currentNickname = nickname.substring(0, 30);
        socket.broadcast.emit('userJoined', `${currentNickname} присоединился к чату`);
    });
    
    socket.on('chatMessage', (data) => {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const timestamp = `${day}.${month}.${year} ${hours}:${minutes}`;
        
        const messageData = {
            id: Date.now() + '-' + socket.id,
            nickname: currentNickname,
            text: data.text.substring(0, 500),
            timestamp: timestamp,
            type: 'text'
        };
        
        chatHistory.push(messageData);
        if (chatHistory.length > MAX_HISTORY) {
            chatHistory = chatHistory.slice(-MAX_HISTORY);
        }
        saveChatHistory(chatHistory);
        
        io.emit('chatMessage', messageData);
    });
    
    socket.on('fileMessage', (data) => {
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = now.getFullYear();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const timestamp = `${day}.${month}.${year} ${hours}:${minutes}`;
        
        const fileMessageData = {
            id: Date.now() + '-' + socket.id,
            nickname: currentNickname,
            filename: data.filename,
            originalName: data.originalName,
            url: data.url,
            timestamp: timestamp,
            type: 'file'
        };
        
        chatHistory.push(fileMessageData);
        if (chatHistory.length > MAX_HISTORY) {
            chatHistory = chatHistory.slice(-MAX_HISTORY);
        }
        saveChatHistory(chatHistory);
        
        io.emit('fileMessage', fileMessageData);
    });
    
    socket.on('typing', () => {
        socket.broadcast.emit('userTyping', currentNickname);
    });
    
    socket.on('stopTyping', () => {
        socket.broadcast.emit('userStopTyping', currentNickname);
    });
    
    socket.on('disconnect', () => {
        console.log('Пользователь отключен:', socket.id);
        io.emit('userLeft', `${currentNickname} покинул чат`);
    });
});

app.use((req, res) => {
    res.status(404).render('layout', { 
        title: 'Ошибка 404',
        message: 'Страница не найдена',
        error: { status: 404 },
        body: 'error'
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('layout', { 
        title: 'Ошибка 500',
        message: 'Внутренняя ошибка сервера',
        error: { status: 500 },
        body: 'error'
    });
});

server.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log('REST API доступен по адресу: http://localhost:3000/api/items');
    console.log('Загружено сообщений истории:', chatHistory.length);
});