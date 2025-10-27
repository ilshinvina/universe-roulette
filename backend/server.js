const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('📦 MongoDB 연결 성공!'))
    .catch(err => console.error('❌ MongoDB 연결 실패:', err));
}

// 게임 세션 저장소
let gameSessions = new Map();

// 전체 통계
let globalStats = {
  totalGames: 0,
  totalSessions: 0,
  activeUsers: 0,
  allTimePredictions: 0,
  allTimeHits: 0
};

// 게임 세션 클래스
class GameSession {
  constructor(sessionId, startDateTime, previousResults = []) {
    this.sessionId = sessionId;
    this.startDateTime = startDateTime;
    this.previousResults = previousResults;
    this.predictions = [];
    this.actualResults = [];
    this.userProfile = {
      feeling: 5,
      luckyWord: '',
      luckyNumber: null,
      luckyColor: ''
    };
    this.stats = {
      totalPredictions: 0,
      hits: 0,
      accuracy: 0
    };
    this.heatmap = Array(37).fill(0).map((_, i) => ({ number: i, count: 0 }));
  }

  addPrediction(predictedNumber, cosmicScore, energyBreakdown) {
    this.predictions.push({
      number: predictedNumber,
      cosmicScore,
      energyBreakdown,
      timestamp: new Date()
    });
    this.stats.totalPredictions++;
  }

  addActualResult(number) {
    this.actualResults.push({
      number,
      timestamp: new Date()
    });
    
    this.heatmap[number].count++;
    
    const lastPrediction = this.predictions[this.predictions.length - 1];
    if (lastPrediction && lastPrediction.number === number) {
      this.stats.hits++;
    }
    
    this.stats.accuracy = this.stats.totalPredictions > 0 
      ? (this.stats.hits / this.stats.totalPredictions * 100) 
      : 0;
    
    globalStats.totalGames++;
    if (lastPrediction && lastPrediction.number === number) {
      globalStats.allTimeHits++;
    }
    globalStats.allTimePredictions++;
  }

  updateUserProfile(profile) {
    this.userProfile = { ...this.userProfile, ...profile };
  }

  getStats() {
    return {
      sessionId: this.sessionId,
      startDateTime: this.startDateTime,
      previousResults: this.previousResults,
      totalPredictions: this.stats.totalPredictions,
      hits: this.stats.hits,
      accuracy: this.stats.accuracy,
      recentPredictions: this.predictions.slice(-10),
      recentResults: this.actualResults.slice(-10)
    };
  }
}

// 우주의 계산 알고리즘 (업그레이드 버전)
function calculateCosmicPrediction(data) {
  const { date, time, feeling, luckyWord, luckyNumber, luckyColor, previousResults } = data;
  
  const dateEnergy = date.split('-').reduce((sum, n) => sum + parseInt(n), 0);
  const [hour, minute, second] = time.split(':').map(Number);
  const timeBiorhythm = (hour * 60 + minute) * 2.71828;
  const emotionalFrequency = feeling * 137.5;
  const luckyWordPower = luckyWord.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const luckyNumberBoost = luckyNumber ? luckyNumber * 42 : 0;
  
  const colorValues = {
    'red': 255, 'blue': 200, 'green': 150, 'yellow': 180,
    'purple': 220, 'orange': 190, 'pink': 210, 'black': 0, 'white': 255
  };
  const luckyColorPower = colorValues[luckyColor?.toLowerCase()] || 100;
  
  const now = new Date();
  const cosmicPhase = now.getMilliseconds() * now.getSeconds() * 0.001;
  const biorhythm = Math.sin(now.getTime() / 100000) * 100;
  
  let patternAnalysis = 0;
  if (previousResults && previousResults.length > 0) {
    const recentNumbers = previousResults.slice(-10);
    patternAnalysis = recentNumbers.reduce((sum, n) => sum + n, 0) / recentNumbers.length;
  }
  
  let cosmicScore = dateEnergy + timeBiorhythm + emotionalFrequency + 
                    luckyWordPower + luckyNumberBoost + luckyColorPower +
                    cosmicPhase + biorhythm + patternAnalysis;
  
  const predictedNumber = Math.abs(Math.floor(cosmicScore)) % 37;
  
  return {
    predictedNumber,
    cosmicScore,
    energyBreakdown: {
      dateEnergy,
      timeBiorhythm: timeBiorhythm.toFixed(2),
      emotionalFrequency,
      luckyWordPower,
      luckyNumberBoost,
      luckyColorPower,
      cosmicPhase: cosmicPhase.toFixed(2),
      biorhythm: biorhythm.toFixed(2),
      patternAnalysis: patternAnalysis.toFixed(2)
    }
  };
}

// API 라우트
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: '서버가 정상 작동 중입니다!' });
});

app.get('/api/stats', (req, res) => {
  const allSessions = Array.from(gameSessions.values());
  const totalAccuracy = allSessions.reduce((sum, s) => sum + s.stats.accuracy, 0) / (allSessions.length || 1);
  
  res.json({
    totalGames: globalStats.totalGames,
    totalSessions: globalStats.totalSessions,
    activeUsers: globalStats.activeUsers,
    predictionAccuracy: totalAccuracy,
    allTimePredictions: globalStats.allTimePredictions,
    allTimeHits: globalStats.allTimeHits
  });
});

app.get('/api/session/:sessionId', (req, res) => {
  const session = gameSessions.get(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ error: '세션을 찾을 수 없습니다.' });
  }
  res.json(session.getStats());
});

app.get('/api/heatmap/:sessionId?', (req, res) => {
  if (req.params.sessionId) {
    const session = gameSessions.get(req.params.sessionId);
    if (session) {
      return res.json(session.heatmap);
    }
  }
  
  const combinedHeatmap = Array(37).fill(0).map((_, i) => ({ number: i, count: 0 }));
  gameSessions.forEach(session => {
    session.heatmap.forEach((item, idx) => {
      combinedHeatmap[idx].count += item.count;
    });
  });
  res.json(combinedHeatmap);
});

// Socket.io 이벤트
io.on('connection', (socket) => {
  console.log('👤 새 사용자 연결:', socket.id);
  globalStats.activeUsers++;
  io.emit('stats:update', {
    activeUsers: globalStats.activeUsers
  });

  socket.on('session:create', (data) => {
    const { startDateTime, previousResults } = data;
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const session = new GameSession(sessionId, startDateTime, previousResults || []);
    gameSessions.set(sessionId, session);
    globalStats.totalSessions++;
    
    socket.emit('session:created', {
      sessionId,
      session: session.getStats()
    });
    
    console.log('🎮 새 게임 세션 생성:', sessionId);
  });

  socket.on('session:update-profile', (data) => {
    const { sessionId, profile } = data;
    const session = gameSessions.get(sessionId);
    
    if (session) {
      session.updateUserProfile(profile);
      socket.emit('profile:updated', { success: true });
    }
  });

  socket.on('predict', (data) => {
    const { sessionId, date, time, feeling, luckyWord, luckyNumber, luckyColor } = data;
    const session = gameSessions.get(sessionId);
    
    if (!session) {
      return socket.emit('error', { message: '세션을 찾을 수 없습니다.' });
    }

    const prediction = calculateCosmicPrediction({
      date,
      time,
      feeling,
      luckyWord,
      luckyNumber,
      luckyColor,
      previousResults: [...session.previousResults, ...session.actualResults.map(r => r.number)]
    });
    
    session.addPrediction(prediction.predictedNumber, prediction.cosmicScore, prediction.energyBreakdown);
    
    socket.emit('prediction:result', prediction);
    io.emit('prediction:new', {
      sessionId,
      prediction: prediction.predictedNumber
    });
    
    console.log('🔮 예측:', prediction.predictedNumber);
  });

  socket.on('result:submit', (data) => {
    const { sessionId, number } = data;
    const session = gameSessions.get(sessionId);
    
    if (!session) {
      return socket.emit('error', { message: '세션을 찾을 수 없습니다.' });
    }
    
    session.addActualResult(number);
    
    const lastPrediction = session.predictions[session.predictions.length - 1];
    const isHit = lastPrediction && lastPrediction.number === number;
    
    socket.emit('result:recorded', {
      number,
      isHit,
      stats: session.getStats()
    });
    
    io.emit('stats:update', {
      totalGames: globalStats.totalGames,
      activeUsers: globalStats.activeUsers
    });
    
    console.log('🎲 실제 결과:', number, isHit ? '✅ 적중!' : '❌ 불발');
  });

  socket.on('spin', (data) => {
    const rouletteNumbers = Array.from({ length: 37 }, (_, i) => i);
    const randomNumber = rouletteNumbers[Math.floor(Math.random() * rouletteNumbers.length)];
    
    const redNumbers = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const blackNumbers = [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35];
    
    let color = 'green';
    if (redNumbers.includes(randomNumber)) color = 'red';
    if (blackNumbers.includes(randomNumber)) color = 'black';
    
    setTimeout(() => {
      socket.emit('spin:result', {
        number: randomNumber,
        color: color
      });
      
      io.emit('game:new-result', {
        number: randomNumber,
        color: color
      });
    }, 2000);
  });

  socket.on('disconnect', () => {
    console.log('👋 사용자 연결 해제:', socket.id);
    globalStats.activeUsers = Math.max(0, globalStats.activeUsers - 1);
    io.emit('stats:update', {
      activeUsers: globalStats.activeUsers
    });
  });
});

const PORT = process.env.PORT || 6001;
server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════╗
║   🎰 Universe Roulette Server       ║
╚═══════════════════════════════════════╝
  
  🌐 서버 주소: http://localhost:${PORT}
  🏥 Health: http://localhost:${PORT}/health
  📊 Stats: http://localhost:${PORT}/api/stats
  🔥 Socket.io: 활성화
  
  🚀 서버가 성공적으로 시작되었습니다!
  `);
});

