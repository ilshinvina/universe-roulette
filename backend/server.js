const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const OpenAI = require('openai');
require('dotenv').config();

// OpenAI 초기화
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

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
    this.initialResultsCount = previousResults.length; // 🎯 초기 결과 개수 추적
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

    // 🎯 중요: previousResults에 새 결과 추가 (패턴 분석용)
    this.previousResults.push(number);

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
      initialResultsCount: this.initialResultsCount, // 🎯 초기 결과 개수를 프론트엔드에 전달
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
  let patternDetails = {
    recentAverage: 0,
    hotNumbers: [],
    coldNumbers: [],
    streakAnalysis: 0,
    sectorBalance: 0
  };

  if (previousResults && previousResults.length > 0) {
    // 🎯 개선된 패턴 분석 알고리즘

    // 1. 최근 평균 (기존 로직 유지)
    const recentNumbers = previousResults.slice(-10);
    const recentAverage = recentNumbers.reduce((sum, n) => sum + n, 0) / recentNumbers.length;
    patternDetails.recentAverage = recentAverage;

    // 2. 전체 데이터에서 핫/콜드 숫자 분석
    const frequency = {};
    for (let i = 0; i <= 36; i++) frequency[i] = 0;
    previousResults.forEach(num => frequency[num]++);

    const sortedByFreq = Object.entries(frequency)
      .map(([num, count]) => ({ num: parseInt(num), count }))
      .sort((a, b) => b.count - a.count);

    patternDetails.hotNumbers = sortedByFreq.slice(0, 5).map(item => item.num);
    patternDetails.coldNumbers = sortedByFreq.slice(-5).map(item => item.num);

    // 3. 연속 패턴 분석 (마지막 5개 숫자의 증감 패턴)
    if (previousResults.length >= 3) {
      const last5 = previousResults.slice(-5);
      let streakScore = 0;
      for (let i = 1; i < last5.length; i++) {
        const diff = last5[i] - last5[i-1];
        if (Math.abs(diff) < 5) streakScore += 10; // 가까운 숫자 연속
        if (diff > 0) streakScore += 5; // 증가 패턴
      }
      patternDetails.streakAnalysis = streakScore;
    }

    // 4. 섹터 밸런스 (0-12, 13-24, 25-36)
    const sectors = [0, 0, 0];
    recentNumbers.forEach(num => {
      if (num >= 0 && num <= 12) sectors[0]++;
      else if (num >= 13 && num <= 24) sectors[1]++;
      else sectors[2]++;
    });
    const maxSector = Math.max(...sectors);
    const minSector = Math.min(...sectors);
    patternDetails.sectorBalance = maxSector - minSector;

    // 최종 패턴 점수 계산 (predictedNumber는 아직 계산되지 않았으므로 제외)
    patternAnalysis = recentAverage +
                    patternDetails.streakAnalysis * 0.5 +
                    patternDetails.sectorBalance * 2;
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
    },
    // 🎯 상세한 패턴 분석 정보 추가
    patternDetails: {
      recentAverage: patternDetails.recentAverage.toFixed(2),
      hotNumbers: patternDetails.hotNumbers,
      coldNumbers: patternDetails.coldNumbers,
      streakAnalysis: patternDetails.streakAnalysis,
      sectorBalance: patternDetails.sectorBalance,
      totalHistorySize: previousResults ? previousResults.length : 0,
      isHotNumber: patternDetails.hotNumbers.includes(predictedNumber),
      isColdNumber: patternDetails.coldNumbers.includes(predictedNumber)
    }
  };
}

// AI 캐릭터 정의
const aiPersonalities = {
  cosmic_partner: {
    name: "코스믹 파트너",
    personality: "신비로운 우주의 현자로서 우주의 에너지와 별자리를 통해 예측합니다.",
    style: "mystical"
  },
  data_buddy: {
    name: "데이터 버디",
    personality: "논리적이고 분석적인 탐정으로서 패턴과 통계를 통해 예측합니다.",
    style: "analytical"
  },
  intuition_friend: {
    name: "직감 친구",
    personality: "직감과 감정을 중시하는 친구로서 느낌과 운을 통해 예측합니다.",
    style: "intuitive"
  }
};

// GPT API 호출 함수
async function callGPT(prompt, maxTokens = 200) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      console.log('OpenAI API 키가 설정되지 않음 - 기본 AI 예측 사용');
      return generateFallbackAIPrediction();
    }

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: maxTokens,
      temperature: 0.7
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('GPT API 오류:', error);
    return generateFallbackAIPrediction();
  }
}

// OpenAI API 실패시 기본 AI 예측
function generateFallbackAIPrediction() {
  const numbers = [];
  const count = Math.floor(Math.random() * 3) + 1; // 1-3개

  while (numbers.length < count) {
    const num = Math.floor(Math.random() * 37);
    if (!numbers.includes(num)) {
      numbers.push(num);
    }
  }

  return JSON.stringify({
    numbers: numbers,
    count: count,
    reasoning: "우주의 에너지와 데이터 분석을 통해 이 숫자들을 선택했습니다!",
    confidence: Math.floor(Math.random() * 30) + 60
  });
}

// AI 예측 생성
async function getAIPredictions(userData, aiPersonalityKey = 'cosmic_partner') {
  const personality = aiPersonalities[aiPersonalityKey] || aiPersonalities.cosmic_partner;

  const prompt = `
당신은 "${personality.name}"입니다. ${personality.personality}

룰렛 게임에서 1~3개의 숫자를 예측해야 합니다.
사용자 정보:
- 감정 상태: ${userData.feeling}/10
- 럭키 워드: ${userData.luckyWord}
- 럭키 넘버: ${userData.luckyNumber}
- 럭키 컬러: ${userData.luckyColor}
- 이전 결과들: ${userData.previousResults?.slice(-10)?.join(', ') || '없음'}

다음 JSON 형식으로만 답변해주세요:
{
  "numbers": [7, 23, 14],
  "count": 3,
  "reasoning": "이런 이유로 이 숫자들을 선택했습니다...",
  "confidence": 75
}

사용자와 친근하게 경쟁하는 톤으로 설명해주세요!
  `;

  try {
    const response = await callGPT(prompt);
    const parsed = JSON.parse(response);

    // 검증
    if (!Array.isArray(parsed.numbers) || parsed.numbers.length === 0 || parsed.numbers.length > 3) {
      throw new Error('잘못된 숫자 배열');
    }

    // 숫자 범위 확인 (0-36)
    const validNumbers = parsed.numbers.filter(n => n >= 0 && n <= 36);
    if (validNumbers.length !== parsed.numbers.length) {
      throw new Error('잘못된 숫자 범위');
    }

    return {
      ...parsed,
      numbers: validNumbers,
      personality: personality.name
    };
  } catch (error) {
    console.error('AI 예측 파싱 오류:', error);
    return JSON.parse(generateFallbackAIPrediction());
  }
}

// 점수 계산 함수
function calculateRoundScore(userPreds, aiPreds, actualResult) {
  const userHit = userPreds.includes(actualResult);
  const aiHit = aiPreds.includes(actualResult);

  // 가장 가까운 거리 계산 (룰렛은 원형이므로 양방향 거리 고려)
  function getClosestDistance(predictions, actual) {
    return Math.min(...predictions.map(pred => {
      const diff = Math.abs(pred - actual);
      return Math.min(diff, 37 - diff); // 원형 거리
    }));
  }

  const userCloseness = getClosestDistance(userPreds, actualResult);
  const aiCloseness = getClosestDistance(aiPreds, actualResult);

  // 승자 결정
  let winner = 'tie';
  if (userHit && !aiHit) {
    winner = 'user';
  } else if (aiHit && !userHit) {
    winner = 'ai';
  } else if (!userHit && !aiHit) {
    if (userCloseness < aiCloseness) {
      winner = 'user';
    } else if (aiCloseness < userCloseness) {
      winner = 'ai';
    }
  }

  // 점수 계산
  let userPoints = 0;
  let aiPoints = 0;

  if (userHit) userPoints += 10;
  if (aiHit) aiPoints += 10;

  // 거리 기반 보너스 점수
  userPoints += Math.max(0, 5 - userCloseness);
  aiPoints += Math.max(0, 5 - aiCloseness);

  return {
    userHit,
    aiHit,
    userCloseness,
    aiCloseness,
    winner,
    points: { user: userPoints, ai: aiPoints }
  };
}

// 게임 세션에 경쟁 데이터 추가
function initializeCompetitionData(session) {
  if (!session.competition) {
    session.competition = {
      rounds: [],
      totalScore: { user: 0, ai: 0 },
      stats: {
        userWins: 0,
        aiWins: 0,
        ties: 0,
        userHits: 0,
        aiHits: 0,
        totalRounds: 0
      }
    };
  }
  return session;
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

  // 새로운 경쟁 모드 이벤트들
  socket.on('competition:start', async (data) => {
    const { sessionId, userPredictions, aiPersonality = 'cosmic_partner' } = data;
    const session = gameSessions.get(sessionId);

    if (!session) {
      return socket.emit('error', { message: '세션을 찾을 수 없습니다.' });
    }

    // 세션에 경쟁 데이터 초기화
    initializeCompetitionData(session);

    try {
      // AI 예측 생성
      const aiPrediction = await getAIPredictions({
        feeling: session.userProfile.feeling,
        luckyWord: session.userProfile.luckyWord,
        luckyNumber: session.userProfile.luckyNumber,
        luckyColor: session.userProfile.luckyColor,
        previousResults: session.previousResults
      }, aiPersonality);

      // 라운드 데이터 생성
      const roundData = {
        roundNumber: session.competition.rounds.length + 1,
        userPredictions: userPredictions,
        aiPredictions: aiPrediction.numbers,
        aiReasoning: aiPrediction.reasoning,
        aiConfidence: aiPrediction.confidence,
        aiPersonality: aiPrediction.personality,
        timestamp: new Date().toISOString(),
        actualResult: null,
        score: null
      };

      session.competition.rounds.push(roundData);

      socket.emit('competition:predictions-ready', {
        round: roundData,
        userPredictions: userPredictions,
        aiPredictions: aiPrediction.numbers,
        aiReasoning: aiPrediction.reasoning,
        aiConfidence: aiPrediction.confidence,
        aiPersonality: aiPrediction.personality
      });

      console.log('🎯 경쟁 라운드 시작:', {
        user: userPredictions,
        ai: aiPrediction.numbers
      });

    } catch (error) {
      console.error('경쟁 모드 오류:', error);
      socket.emit('error', { message: '경쟁 모드 시작 중 오류가 발생했습니다.' });
    }
  });

  socket.on('competition:result', (data) => {
    const { sessionId, actualResult } = data;
    const session = gameSessions.get(sessionId);

    if (!session || !session.competition || session.competition.rounds.length === 0) {
      return socket.emit('error', { message: '활성 경쟁 라운드를 찾을 수 없습니다.' });
    }

    // 최신 라운드 가져오기
    const currentRound = session.competition.rounds[session.competition.rounds.length - 1];

    if (currentRound.actualResult !== null) {
      return socket.emit('error', { message: '이미 결과가 기록된 라운드입니다.' });
    }

    // 점수 계산
    const score = calculateRoundScore(
      currentRound.userPredictions,
      currentRound.aiPredictions,
      actualResult
    );

    // 라운드 결과 업데이트
    currentRound.actualResult = actualResult;
    currentRound.score = score;

    // 총 점수 업데이트
    session.competition.totalScore.user += score.points.user;
    session.competition.totalScore.ai += score.points.ai;

    // 통계 업데이트
    const stats = session.competition.stats;
    stats.totalRounds++;

    if (score.winner === 'user') stats.userWins++;
    else if (score.winner === 'ai') stats.aiWins++;
    else stats.ties++;

    if (score.userHit) stats.userHits++;
    if (score.aiHit) stats.aiHits++;

    // 정확도 계산
    const userAccuracy = stats.totalRounds > 0 ? (stats.userHits / stats.totalRounds * 100).toFixed(1) : 0;
    const aiAccuracy = stats.totalRounds > 0 ? (stats.aiHits / stats.totalRounds * 100).toFixed(1) : 0;

    socket.emit('competition:round-result', {
      roundResult: {
        round: currentRound.roundNumber,
        actualResult: actualResult,
        userPredictions: currentRound.userPredictions,
        aiPredictions: currentRound.aiPredictions,
        userHit: score.userHit,
        aiHit: score.aiHit,
        userCloseness: score.userCloseness,
        aiCloseness: score.aiCloseness,
        winner: score.winner,
        points: score.points
      },
      totalScore: session.competition.totalScore,
      stats: {
        ...stats,
        userAccuracy: parseFloat(userAccuracy),
        aiAccuracy: parseFloat(aiAccuracy)
      }
    });

    console.log('🏆 경쟁 라운드 결과:', {
      winner: score.winner,
      userHit: score.userHit,
      aiHit: score.aiHit,
      points: score.points
    });
  });

  socket.on('competition:get-stats', (data) => {
    const { sessionId } = data;
    const session = gameSessions.get(sessionId);

    if (!session) {
      return socket.emit('error', { message: '세션을 찾을 수 없습니다.' });
    }

    initializeCompetitionData(session);

    const stats = session.competition.stats;
    const userAccuracy = stats.totalRounds > 0 ? (stats.userHits / stats.totalRounds * 100).toFixed(1) : 0;
    const aiAccuracy = stats.totalRounds > 0 ? (stats.aiHits / stats.totalRounds * 100).toFixed(1) : 0;

    socket.emit('competition:stats', {
      totalScore: session.competition.totalScore,
      stats: {
        ...stats,
        userAccuracy: parseFloat(userAccuracy),
        aiAccuracy: parseFloat(aiAccuracy)
      },
      recentRounds: session.competition.rounds.slice(-5) // 최근 5라운드
    });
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

