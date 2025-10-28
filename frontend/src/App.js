import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './App.css';
import RouletteWheel from './components/RouletteWheel';
import soundManager from './utils/SoundManager';

const socket = io('http://localhost:6001');

function App() {
  const [currentView, setCurrentView] = useState('start');
  const [sessionId, setSessionId] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  
  const [startDateTime, setStartDateTime] = useState('');
  const [previousResults, setPreviousResults] = useState([]);
  
  const [userProfile, setUserProfile] = useState({
    feeling: 5,
    luckyWord: '',
    luckyNumber: '',
    luckyColor: 'blue'
  });
  
  const [prediction, setPrediction] = useState(null);
  const [actualNumber, setActualNumber] = useState('');
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [spinning, setSpinning] = useState(false);

  // 경쟁 모드 상태
  const [gameMode, setGameMode] = useState('classic'); // 'classic' 또는 'competition'
  const [selectedAI, setSelectedAI] = useState('cosmic_partner');
  const [userPredictions, setUserPredictions] = useState([]);
  const [aiPredictions, setAiPredictions] = useState([]);
  const [aiReasoning, setAiReasoning] = useState('');
  const [currentRound, setCurrentRound] = useState(null);
  const [competitionStats, setCompetitionStats] = useState({
    totalScore: { user: 0, ai: 0 },
    stats: {
      userWins: 0,
      aiWins: 0,
      ties: 0,
      userHits: 0,
      aiHits: 0,
      totalRounds: 0,
      userAccuracy: 0,
      aiAccuracy: 0
    }
  });
  const [roundResult, setRoundResult] = useState(null);

  // 사운드 상태
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [soundVolume, setSoundVolume] = useState(0.5);

  useEffect(() => {
    fetch('http://localhost:6001/api/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error('Stats error:', err));

    socket.on('session:created', (data) => {
      setSessionId(data.sessionId);
      setSessionData(data.session);
      setCurrentView('game');
      console.log('세션 생성됨:', data.sessionId);
    });

    socket.on('prediction:result', (data) => {
      setPrediction(data);
    });

    socket.on('result:recorded', (data) => {
      setSessionData(prev => ({ ...prev, ...data.stats }));

      // 🎵 승리 시 사운드 재생
      if (data.isHit) {
        soundManager.playVictory();
      }

      alert(data.isHit ? '🎉 적중! 대박!' : '😅 아쉽네요!');
    });

    socket.on('spin:result', (data) => {
      setResult(data);
      setSpinning(false);
    });

    socket.on('stats:update', (data) => {
      setStats(prev => ({ ...prev, ...data }));
    });

    // 경쟁 모드 이벤트 리스너
    socket.on('competition:predictions-ready', (data) => {
      setAiPredictions(data.aiPredictions);
      setAiReasoning(data.aiReasoning);
      setCurrentRound(data.round);
      setRoundResult(null);
    });

    socket.on('competition:round-result', (data) => {
      setRoundResult(data.roundResult);
      setCompetitionStats({
        totalScore: data.totalScore,
        stats: data.stats
      });

      // 🎵 경쟁 모드 승리 사운드
      if (data.roundResult.userHit || data.roundResult.winner === 'user') {
        soundManager.playVictory();
      }
    });

    socket.on('competition:stats', (data) => {
      setCompetitionStats({
        totalScore: data.totalScore,
        stats: data.stats
      });
    });

    return () => {
      socket.off('session:created');
      socket.off('prediction:result');
      socket.off('result:recorded');
      socket.off('spin:result');
      socket.off('stats:update');
      socket.off('competition:predictions-ready');
      socket.off('competition:round-result');
      socket.off('competition:stats');
    };
  }, []);

  const handleStartSession = async () => {
    // 🎵 사운드 시스템 초기화 (사용자 상호작용 후)
    await soundManager.initialize();

    socket.emit('session:create', {
      startDateTime: startDateTime || new Date().toISOString(),
      previousResults: previousResults
    });
  };

  const handlePredict = () => {
    if (!sessionId) return;
    
    const now = new Date();
    socket.emit('predict', {
      sessionId,
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().split(' ')[0],
      feeling: parseInt(userProfile.feeling),
      luckyWord: userProfile.luckyWord || 'lucky',
      luckyNumber: parseInt(userProfile.luckyNumber) || null,
      luckyColor: userProfile.luckyColor
    });
  };

  const handleSubmitResult = (directNumber) => {
    if (!sessionId) return;

    const number = directNumber !== undefined ? directNumber : parseInt(actualNumber);
    if (isNaN(number) || number < 0 || number > 36) {
      alert('0-36 사이의 숫자를 입력하세요!');
      return;
    }

    socket.emit('result:submit', {
      sessionId,
      number
    });

    // 🎯 중요: previousResults에 새 결과 추가 (실시간 누적)
    setPreviousResults(prev => [...prev, number]);

    setActualNumber('');
    setPrediction(null);
  };

  const handleSpin = () => {
    setSpinning(true);
    socket.emit('spin', {});
  };

  const togglePreviousResult = (num) => {
    setPreviousResults(prev => [...prev, num]);
  };

  const removeLastResult = () => {
    setPreviousResults(prev => prev.slice(0, -1));
  };

  const clearPreviousResults = () => {
    setPreviousResults([]);
  };

  // 경쟁 모드 함수들
  const toggleUserPrediction = (num) => {
    setUserPredictions(prev => {
      if (prev.includes(num)) {
        return prev.filter(n => n !== num);
      } else if (prev.length < 3) {
        return [...prev, num];
      }
      return prev;
    });
  };

  const startCompetition = () => {
    if (!sessionId || userPredictions.length === 0) {
      alert('세션을 시작하고 최소 1개의 숫자를 선택하세요!');
      return;
    }

    socket.emit('competition:start', {
      sessionId,
      userPredictions,
      aiPersonality: selectedAI
    });
  };

  const submitCompetitionResult = (directNumber) => {
    if (!sessionId || !currentRound) return;

    const number = directNumber !== undefined ? directNumber : parseInt(actualNumber);
    if (isNaN(number) || number < 0 || number > 36) {
      alert('0-36 사이의 숫자를 입력하세요!');
      return;
    }

    socket.emit('competition:result', {
      sessionId,
      actualResult: number
    });

    // 🎯 중요: previousResults에 새 결과 추가 (실시간 누적) - 경쟁 모드도 동일하게 적용
    setPreviousResults(prev => [...prev, number]);

    setActualNumber('');
  };

  const resetCompetitionRound = () => {
    setUserPredictions([]);
    setAiPredictions([]);
    setCurrentRound(null);
    setRoundResult(null);
    setAiReasoning('');
  };

  const getCompetitionStats = () => {
    if (!sessionId) return;

    socket.emit('competition:get-stats', { sessionId });
  };

  // 사운드 컨트롤 함수들
  const toggleSound = async () => {
    if (!soundManager.isInitialized) {
      await soundManager.initialize();
    }
    const newMutedState = soundManager.toggleMute();
    setIsSoundMuted(newMutedState);
  };

  const handleVolumeChange = (newVolume) => {
    setSoundVolume(newVolume);
    soundManager.setMasterVolume(newVolume);
  };

  const playTestSound = async () => {
    if (!soundManager.isInitialized) {
      await soundManager.initialize();
    }
    soundManager.playClick();
  };

  useEffect(() => {
    if (sessionId) {
      fetch(`http://localhost:6001/api/heatmap/${sessionId}`)
        .then(res => res.json())
        .then(data => setHeatmap(data))
        .catch(err => console.error('Heatmap error:', err));
    }
  }, [sessionId, sessionData]);

  if (currentView === 'start') {
    return (
      <div className="App">
        <header className="App-header">
          <h1>🎰 Universe Roulette</h1>
          <p className="subtitle">우주의 신호로 룰렛을 예측하는 신비한 플랫폼</p>
        </header>

        <div className="container-center">
          <div className="start-section card">
            <h2>🚀 게임 시작하기</h2>

            {/* 게임 모드 선택 */}
            <div className="input-group">
              <label>🎮 게임 모드 선택:</label>
              <div className="mode-selector">
                <button
                  className={`mode-btn ${gameMode === 'classic' ? 'active' : ''}`}
                  onClick={() => setGameMode('classic')}
                  type="button"
                >
                  🔮 클래식 모드
                  <small>혼자서 우주의 신호 예측</small>
                </button>
                <button
                  className={`mode-btn ${gameMode === 'competition' ? 'active' : ''}`}
                  onClick={() => setGameMode('competition')}
                  type="button"
                >
                  🤖 AI 협력 경쟁 모드
                  <small>AI와 함께 예측하며 경쟁</small>
                </button>
              </div>
            </div>

            {/* AI 캐릭터 선택 (경쟁 모드일 때만) */}
            {gameMode === 'competition' && (
              <div className="input-group">
                <label>🤖 AI 파트너 선택:</label>
                <div className="ai-selector">
                  <button
                    className={`ai-btn ${selectedAI === 'cosmic_partner' ? 'active' : ''}`}
                    onClick={() => setSelectedAI('cosmic_partner')}
                    type="button"
                  >
                    🌟 코스믹 파트너
                    <small>신비로운 우주의 현자</small>
                  </button>
                  <button
                    className={`ai-btn ${selectedAI === 'data_buddy' ? 'active' : ''}`}
                    onClick={() => setSelectedAI('data_buddy')}
                    type="button"
                  >
                    📊 데이터 버디
                    <small>논리적인 분석 전문가</small>
                  </button>
                  <button
                    className={`ai-btn ${selectedAI === 'intuition_friend' ? 'active' : ''}`}
                    onClick={() => setSelectedAI('intuition_friend')}
                    type="button"
                  >
                    💭 직감 친구
                    <small>직감과 감정의 전문가</small>
                  </button>
                </div>
              </div>
            )}
            
            <div className="input-group">
              <label>
                시작 날짜/시간 (옵션):
                <input
                  type="datetime-local"
                  value={startDateTime}
                  onChange={(e) => setStartDateTime(e.target.value)}
                />
              </label>
            </div>

            <div className="input-group">
              <label>
                📜 과거 게임 결과 등록 (중복 가능):
                <div className="number-selector">
                  <div className="number-grid">
                    {Array.from({ length: 37 }, (_, i) => i).map(num => (
                      <button
                        key={num}
                        className="number-btn"
                        onClick={() => togglePreviousResult(num)}
                        type="button"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                  <div className="selector-info">
                    <p>등록된 순서 ({previousResults.length}개): </p>
                    <div className="result-sequence">
                      {previousResults.length > 0 ? (
                        previousResults.map((num, idx) => (
                          <span key={idx} className="sequence-number">
                            {num}
                          </span>
                        ))
                      ) : (
                        <span className="empty-text">아직 등록된 숫자가 없습니다</span>
                      )}
                    </div>
                    {previousResults.length > 0 && (
                      <div className="button-group">
                        <button 
                          className="btn-undo" 
                          onClick={removeLastResult}
                          type="button"
                        >
                          ↩️ 마지막 삭제
                        </button>
                        <button 
                          className="btn-clear" 
                          onClick={clearPreviousResults}
                          type="button"
                        >
                          🗑️ 전체 삭제
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <small style={{display: 'block', marginTop: '8px', color: '#ffd700'}}>
                  💡 이전에 실제로 나왔던 룰렛 숫자들을 순서대로 클릭하세요! (중복 가능)<br/>
                  예: 5 → 12 → 5 → 23 (5가 두 번 나왔으면 두 번 클릭!)<br/>
                  패턴 분석에 활용되어 더 정확한 예측이 가능합니다!
                </small>
              </label>
            </div>

            <button className="btn btn-start" onClick={handleStartSession}>
              ✨ 게임 세션 시작하기
            </button>
          </div>

          {stats && (
            <div className="global-stats card">
              <h2>📊 전체 통계</h2>
              <div className="stats-grid">
                <div className="stat-item">
                  <span className="stat-label">총 게임</span>
                  <span className="stat-value">{stats.totalGames}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">전체 세션</span>
                  <span className="stat-value">{stats.totalSessions}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">활성 사용자</span>
                  <span className="stat-value">{stats.activeUsers}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>🎰 Universe Roulette</h1>
        <p className="subtitle">세션 ID: {sessionId?.substr(-8)}</p>

        {/* 사운드 컨트롤 */}
        <div className="sound-controls">
          <button
            className={`sound-toggle ${isSoundMuted ? 'muted' : ''}`}
            onClick={toggleSound}
            title={isSoundMuted ? '사운드 켜기' : '사운드 끄기'}
          >
            {isSoundMuted ? '🔇' : '🔊'}
          </button>
          <div className="volume-control">
            <span>🔉</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={soundVolume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              disabled={isSoundMuted}
            />
            <button onClick={playTestSound} className="test-sound" title="테스트 사운드">
              🎵
            </button>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="prediction-section card">
          <h2>🔮 우주의 계산</h2>
          
          <div className="input-group">
            <label>
              현재 기분 (1-10):
              <input
                type="range"
                min="1"
                max="10"
                value={userProfile.feeling}
                onChange={(e) => setUserProfile({...userProfile, feeling: e.target.value})}
              />
              <span className="value">{userProfile.feeling}</span>
            </label>
          </div>

          <div className="input-group">
            <label>
              행운의 단어:
              <input
                type="text"
                placeholder="행운의 단어를 입력하세요"
                value={userProfile.luckyWord}
                onChange={(e) => setUserProfile({...userProfile, luckyWord: e.target.value})}
              />
            </label>
          </div>

          <div className="input-group">
            <label>
              행운의 숫자 (0-36):
              <input
                type="number"
                min="0"
                max="36"
                placeholder="행운의 숫자"
                value={userProfile.luckyNumber}
                onChange={(e) => setUserProfile({...userProfile, luckyNumber: e.target.value})}
              />
            </label>
          </div>

          <div className="input-group">
            <label>
              행운의 색깔:
              <select 
                value={userProfile.luckyColor}
                onChange={(e) => setUserProfile({...userProfile, luckyColor: e.target.value})}
              >
                <option value="red">🔴 빨강</option>
                <option value="blue">🔵 파랑</option>
                <option value="green">🟢 초록</option>
                <option value="yellow">🟡 노랑</option>
                <option value="purple">🟣 보라</option>
                <option value="orange">🟠 주황</option>
                <option value="pink">🌸 분홍</option>
                <option value="black">⚫ 검정</option>
                <option value="white">⚪ 하양</option>
              </select>
            </label>
          </div>

          {/* 클래식 모드 버튼 */}
          {gameMode === 'classic' && (
            <button className="btn btn-predict" onClick={handlePredict}>
              ✨ 우주 예측하기
            </button>
          )}

          {/* 경쟁 모드 버튼 */}
          {gameMode === 'competition' && (
            <div className="competition-controls">
              <div className="mode-info">
                <h3>🤖 AI 협력 경쟁 모드</h3>
                <p>파트너: <strong>{selectedAI === 'cosmic_partner' ? '🌟 코스믹 파트너' :
                                  selectedAI === 'data_buddy' ? '📊 데이터 버디' : '💭 직감 친구'}</strong></p>
              </div>

              {!currentRound && (
                <div className="user-prediction-section">
                  <h4>👤 당신의 예측 (1~3개 선택)</h4>
                  <div className="number-grid">
                    {Array.from({ length: 37 }, (_, i) => i).map(num => (
                      <button
                        key={num}
                        className={`number-btn ${userPredictions.includes(num) ? 'selected' : ''}`}
                        onClick={() => toggleUserPrediction(num)}
                        disabled={userPredictions.length >= 3 && !userPredictions.includes(num)}
                        type="button"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                  <div className="selection-info">
                    선택된 숫자 ({userPredictions.length}/3): {userPredictions.join(', ')}
                  </div>

                  <button
                    className="btn btn-predict"
                    onClick={startCompetition}
                    disabled={userPredictions.length === 0}
                  >
                    🎯 AI와 경쟁 시작하기
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 클래식 모드 예측 결과 */}
        {prediction && gameMode === 'classic' && (
          <div className="result-section card">
            <h2>🌟 예측 결과</h2>
            <div className="prediction-number">{prediction.predictedNumber}</div>
            <p className="cosmic-score">우주 점수: {prediction.cosmicScore?.toFixed(2)}</p>
            
            <div className="prediction-details">
              <h3>에너지 분석</h3>
              <p>📅 날짜 에너지: {prediction.energyBreakdown?.dateEnergy}</p>
              <p>⏰ 시간 바이오리듬: {prediction.energyBreakdown?.timeBiorhythm}</p>
              <p>🎭 감정 주파수: {prediction.energyBreakdown?.emotionalFrequency}</p>
              <p>✨ 행운 단어: {prediction.energyBreakdown?.luckyWordPower}</p>
              <p>🔢 행운 숫자: {prediction.energyBreakdown?.luckyNumberBoost}</p>
              <p>🎨 행운 색깔: {prediction.energyBreakdown?.luckyColorPower}</p>
              <p>🌌 우주 위상: {prediction.energyBreakdown?.cosmicPhase}</p>
              <p>💓 생체 리듬: {prediction.energyBreakdown?.biorhythm}</p>
              <p>📊 패턴 분석: {prediction.energyBreakdown?.patternAnalysis}</p>
            </div>

            {/* 🎯 상세 패턴 분석 정보 */}
            {prediction.patternDetails && (
              <div className="pattern-details">
                <h3>🔍 패턴 분석 인사이트</h3>
                <div className="pattern-grid">
                  <div className="pattern-item">
                    <span className="pattern-label">📈 최근 평균</span>
                    <span className="pattern-value">{prediction.patternDetails.recentAverage}</span>
                  </div>
                  <div className="pattern-item">
                    <span className="pattern-label">📊 분석 데이터</span>
                    <span className="pattern-value">{prediction.patternDetails.totalHistorySize}개</span>
                  </div>
                  <div className="pattern-item">
                    <span className="pattern-label">🔥 예측 상태</span>
                    <span className={`pattern-value ${prediction.patternDetails.isHotNumber ? 'hot' : prediction.patternDetails.isColdNumber ? 'cold' : 'neutral'}`}>
                      {prediction.patternDetails.isHotNumber ? '🔥 핫 넘버' :
                       prediction.patternDetails.isColdNumber ? '❄️ 콜드 넘버' : '⚖️ 중성'}
                    </span>
                  </div>
                </div>

                <div className="hot-cold-numbers">
                  <div className="number-group">
                    <h4>🔥 핫 넘버 (자주 나온 숫자)</h4>
                    <div className="number-list">
                      {prediction.patternDetails.hotNumbers?.map(num => (
                        <span key={num} className="number-badge hot">{num}</span>
                      ))}
                    </div>
                  </div>
                  <div className="number-group">
                    <h4>❄️ 콜드 넘버 (적게 나온 숫자)</h4>
                    <div className="number-list">
                      {prediction.patternDetails.coldNumbers?.map(num => (
                        <span key={num} className="number-badge cold">{num}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="result-input highlight-box">
              <h3>🎯 실제 게임에서 나온 숫자를 선택하세요!</h3>
              <p className="instruction-text">룰렛에서 실제로 나온 숫자를 클릭하면 적중률을 계산합니다</p>
              
              <div className="quick-number-grid">
                {Array.from({ length: 37 }, (_, i) => i).map(num => (
                  <button
                    key={num}
                    className={`quick-number-btn ${prediction && prediction.predictedNumber === num ? 'predicted' : ''}`}
                    onClick={() => handleSubmitResult(num)}
                    type="button"
                  >
                    {num}
                  </button>
                ))}
              </div>
              
              <div className="or-divider">또는</div>
              
              <div className="manual-input">
                <input
                  type="number"
                  min="0"
                  max="36"
                  placeholder="직접 입력 (0-36)"
                  value={actualNumber}
                  onChange={(e) => setActualNumber(e.target.value)}
                />
                <button className="btn btn-submit" onClick={handleSubmitResult}>
                  ✅ 실제 결과 등록하기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 경쟁 모드 예측 결과 */}
        {gameMode === 'competition' && currentRound && (
          <div className="competition-result-section card">
            <h2>🎯 경쟁 예측 결과</h2>

            <div className="predictions-comparison">
              <div className="user-prediction">
                <h3>👤 당신의 예측</h3>
                <div className="prediction-numbers">
                  {currentRound.userPredictions.map(num => (
                    <span key={num} className="prediction-number">{num}</span>
                  ))}
                </div>
              </div>

              <div className="vs-divider">🆚</div>

              <div className="ai-prediction">
                <h3>🤖 AI의 예측</h3>
                <div className="prediction-numbers">
                  {aiPredictions.map(num => (
                    <span key={num} className="prediction-number ai">{num}</span>
                  ))}
                </div>
                <div className="ai-reasoning">
                  <p><strong>AI의 사고:</strong> {aiReasoning}</p>
                </div>
              </div>
            </div>

            {!roundResult && (
              <div className="result-input highlight-box">
                <h3>🎰 실제 결과를 입력하세요!</h3>
                <div className="quick-number-grid">
                  {Array.from({ length: 37 }, (_, i) => i).map(num => (
                    <button
                      key={num}
                      className={`quick-number-btn ${
                        currentRound.userPredictions.includes(num) ? 'user-predicted' : ''
                      } ${
                        aiPredictions.includes(num) ? 'ai-predicted' : ''
                      }`}
                      onClick={() => submitCompetitionResult(num)}
                      type="button"
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <div className="or-divider">또는</div>

                <div className="manual-input">
                  <input
                    type="number"
                    min="0"
                    max="36"
                    placeholder="직접 입력 (0-36)"
                    value={actualNumber}
                    onChange={(e) => setActualNumber(e.target.value)}
                  />
                  <button className="btn btn-submit" onClick={() => submitCompetitionResult()}>
                    ✅ 결과 등록하기
                  </button>
                </div>
              </div>
            )}

            {roundResult && (
              <div className="round-result">
                <h3>🏆 라운드 {roundResult.round} 결과</h3>

                <div className="actual-result">
                  <div className="big-number">{roundResult.actualResult}</div>
                  <p>실제 결과</p>
                </div>

                <div className="result-comparison">
                  <div className="user-result">
                    <h4>👤 당신</h4>
                    <div>예측: {roundResult.userPredictions.join(', ')}</div>
                    <div className={roundResult.userHit ? 'hit' : 'miss'}>
                      {roundResult.userHit ? '🎯 적중!' : `❌ 가장 가까운 거리: ${roundResult.userCloseness}`}
                    </div>
                    <div className="points">점수: +{roundResult.points.user}</div>
                  </div>

                  <div className="ai-result">
                    <h4>🤖 AI</h4>
                    <div>예측: {roundResult.aiPredictions.join(', ')}</div>
                    <div className={roundResult.aiHit ? 'hit' : 'miss'}>
                      {roundResult.aiHit ? '🎯 적중!' : `❌ 가장 가까운 거리: ${roundResult.aiCloseness}`}
                    </div>
                    <div className="points">점수: +{roundResult.points.ai}</div>
                  </div>
                </div>

                <div className="winner-announcement">
                  {roundResult.winner === 'user' && '🎉 당신이 이겼습니다!'}
                  {roundResult.winner === 'ai' && '🤖 AI가 이겼습니다!'}
                  {roundResult.winner === 'tie' && '🤝 무승부입니다!'}
                </div>

                <button className="btn btn-next" onClick={resetCompetitionRound}>
                  🔄 다음 라운드
                </button>
              </div>
            )}
          </div>
        )}

        {/* 경쟁 모드 통계 */}
        {gameMode === 'competition' && (
          <div className="competition-stats card">
            <h2>🏆 경쟁 통계</h2>

            <div className="total-score">
              <div className="score-item user">
                <span className="score-label">👤 당신</span>
                <span className="score-value">{competitionStats.totalScore.user}</span>
              </div>
              <div className="score-item ai">
                <span className="score-label">🤖 AI</span>
                <span className="score-value">{competitionStats.totalScore.ai}</span>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">당신 승수</span>
                <span className="stat-value">{competitionStats.stats.userWins}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">AI 승수</span>
                <span className="stat-value">{competitionStats.stats.aiWins}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">무승부</span>
                <span className="stat-value">{competitionStats.stats.ties}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">당신 정확도</span>
                <span className="stat-value">{competitionStats.stats.userAccuracy}%</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">AI 정확도</span>
                <span className="stat-value">{competitionStats.stats.aiAccuracy}%</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">총 라운드</span>
                <span className="stat-value">{competitionStats.stats.totalRounds}</span>
              </div>
            </div>
          </div>
        )}

        <div className="roulette-section card">
          <h2>🎰 실시간 룰렛</h2>
          <p className="small-text">진짜처럼 돌아가는 3D 룰렛!</p>
          <RouletteWheel 
            predictedNumber={prediction?.predictedNumber}
            onSpinComplete={(num) => {
              setResult({ number: num, color: 'black' });
            }}
          />
        </div>

        {sessionData && (
          <div className="session-stats card">
            <h2>📊 내 세션 통계</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">총 예측</span>
                <span className="stat-value">{sessionData.totalPredictions || 0}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">적중</span>
                <span className="stat-value hit">{sessionData.hits || 0}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">적중률</span>
                <span className="stat-value">{(sessionData.accuracy || 0).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        )}

        {/* 🎯 실시간 게임 히스토리 */}
        <div className="game-history card">
          <h2>🎯 실시간 게임 히스토리</h2>
          <p className="small-text">예측 vs 실제 결과의 누적 기록</p>

          <div className="history-stats">
            <div className="stat-item">
              <span className="stat-label">전체 게임</span>
              <span className="stat-value">{previousResults.length}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">초기 데이터</span>
              <span className="stat-value">{sessionData?.initialResultsCount || 0}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">세션 중 추가</span>
              <span className="stat-value">{Math.max(0, previousResults.length - (sessionData?.initialResultsCount || 0))}</span>
            </div>
          </div>

          {previousResults.length > 0 ? (
            <div className="history-section">
              <h3>📜 숫자 기록 ({previousResults.length}개)</h3>
              <div className="result-history-grid">
                {previousResults.map((num, idx) => (
                  <div key={idx} className="history-item-grid">
                    <span className="history-index">#{idx + 1}</span>
                    <span className="history-number">{num}</span>
                    <span className="history-source">
                      {idx < (sessionData?.initialResultsCount || 0) ? '📥 초기' : '🎮 게임'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pattern-analysis-preview">
                <h4>📊 간단한 패턴 분석</h4>
                <div className="pattern-stats">
                  <div>가장 자주 나온 숫자: <strong>{
                    previousResults.length > 0 ?
                    [...new Set(previousResults)]
                      .map(num => ({ num, count: previousResults.filter(r => r === num).length }))
                      .sort((a, b) => b.count - a.count)[0]?.num || 'N/A'
                    : 'N/A'
                  }</strong></div>
                  <div>마지막 5개: <strong>{previousResults.slice(-5).join(' → ')}</strong></div>
                  <div>홀수/짝수: <strong>
                    {previousResults.filter(n => n % 2 === 1).length} / {previousResults.filter(n => n % 2 === 0 && n !== 0).length}
                    {previousResults.filter(n => n === 0).length > 0 ? ` (0: ${previousResults.filter(n => n === 0).length})` : ''}
                  </strong></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-history">
              <p>🎲 아직 게임 결과가 없습니다</p>
              <small>실제 룰렛 결과를 입력하면 여기에 누적됩니다!</small>
            </div>
          )}
        </div>

        {heatmap.length > 0 && (
          <div className="heatmap-section card">
            <h2>🔥 내 히트맵</h2>
            <div className="heatmap-grid">
              {heatmap.slice(0, 37).map((item, idx) => {
                const maxCount = Math.max(...heatmap.map(h => h.count), 1);
                const intensity = item.count / maxCount;
                return (
                  <div
                    key={idx}
                    className="heatmap-cell"
                    style={{
                      backgroundColor: `rgba(255, 100, 100, ${intensity})`,
                      color: intensity > 0.5 ? 'white' : 'black'
                    }}
                  >
                    <div className="number">{item.number}</div>
                    <div className="count">{item.count}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <footer className="App-footer">
        <p>✨ May the cosmic force be with you! ✨</p>
        <button className="btn-small" onClick={() => {
          setCurrentView('start');
          setSessionId(null);
          setPrediction(null);
        }}>
          🔄 새 세션 시작
        </button>
      </footer>
    </div>
  );
}

export default App;
