# 🎰 Universe Roulette

> 우주의 신호로 룰렛을 예측하는 신비한 실시간 플랫폼

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green)
![License](https://img.shields.io/badge/license-MIT-yellow)

## ✨ 주요 기능

- 🔮 **우주의 계산** - 날짜, 시간, 감정을 기반으로 룰렛 번호 예측
- 📊 **실시간 통계** - Socket.io 기반 실시간 게임 통계
- 🧠 **AI 학습** - 과거 결과 패턴 분석 및 예측
- 🎲 **실시간 룰렛** - 웹 기반 룰렛 시뮬레이션
- 📈 **히트맵** - 각 숫자별 출현 빈도 시각화
- 👥 **멀티플레이어** - 여러 사용자의 실시간 플레이

## 🚀 빠른 시작

### 필수 요구사항

- Node.js >= 18.0.0
- npm >= 9.0.0
- MongoDB >= 6.0 (선택사항)

### 설치

```bash
# 1. 저장소 클론
git clone https://github.com/your-username/universe-roulette.git
cd universe-roulette

# 2. 프로젝트 구조 생성 (Windows)
setup.bat

# 3. 모든 의존성 설치
npm run install-all

# 4. 환경변수 설정
cd backend
copy .env.example .env
# .env 파일을 편집하세요
```

### 개발 서버 실행

#### Windows (추천):
```bash
dev.bat
```

#### 수동 실행:
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start
```

서버 주소:
- 🎨 Frontend: http://localhost:3000
- 🌐 Backend: http://localhost:6001
- 🏥 Health Check: http://localhost:6001/health

## 📁 프로젝트 구조

```
universe-roulette/
├── backend/                 # Node.js + Express + Socket.io
│   ├── server.js           # 메인 서버 파일
│   ├── config/             # 설정 파일
│   ├── models/             # 데이터베이스 모델
│   ├── routes/             # API 라우트
│   ├── controllers/        # 비즈니스 로직
│   ├── services/           # 서비스 계층
│   └── utils/              # 유틸리티
│
├── frontend/               # React 앱
│   ├── src/
│   │   ├── components/     # React 컴포넌트
│   │   ├── pages/          # 페이지
│   │   ├── services/       # API/Socket 서비스
│   │   └── utils/          # 헬퍼 함수
│   └── public/
│
├── database/               # DB 스키마 & 마이그레이션
├── docs/                   # 문서
├── scripts/                # 배포/유틸 스크립트
└── logs/                   # 로그 파일
```

## 🎯 우주의 계산 알고리즘

```javascript
우주 점수 = 
  날짜 에너지 (일+월+년) +
  시간 바이오리듬 (시간*60+분) +
  감정 주파수 (느낌 값) +
  행운의 단어 (문자코드 합) +
  우주 위상 (밀리초*초) +
  생체 리듬 (사인파) +
  최근 패턴 분석

최종 예측 = 우주 점수 % 37
```

### 7가지 에너지 계산 요소

1. **📅 날짜 에너지** - 일 + 월 + 년도 합산
2. **⏰ 시간 바이오리듬** - 시간과 분의 조합
3. **🎭 감정 주파수** - 사용자의 현재 기분
4. **✨ 행운의 단어** - 문자 코드 합산
5. **🌌 우주 위상** - 밀리초 기반 우주적 타이밍
6. **💓 생체 리듬** - 사인파 기반 심박수
7. **📊 최근 패턴** - 과거 10회 결과 분석

## 📡 API 엔드포인트

### REST API

```
GET  /health              - 헬스 체크
GET  /api/stats           - 전체 통계
GET  /api/heatmap         - 숫자별 히트맵
POST /api/predict         - 예측 계산
```

### Socket.io 이벤트

#### Client → Server
- `predict` - 예측 요청
- `spin` - 룰렛 스핀

#### Server → Client
- `prediction:result` - 예측 결과
- `prediction:new` - 새 예측 브로드캐스트
- `spin:result` - 스핀 결과
- `stats:update` - 통계 업데이트

## 🛠️ 기술 스택

### Backend
- Node.js + Express
- Socket.io (실시간 통신)
- MongoDB + Mongoose
- JWT (인증)

### Frontend
- React 18
- Socket.io Client
- Chart.js (통계 시각화)
- Axios

### DevOps
- PM2 (프로세스 관리)
- Nginx (리버스 프록시)
- Docker (컨테이너화)

## 🔧 환경 변수

### Backend (.env)
```env
PORT=6001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/universe_roulette
CORS_ORIGIN=http://localhost:3000
JWT_SECRET=your_secret_key
```

## 📈 배포

### PM2로 배포
```bash
# 프로덕션 빌드
npm run build

# PM2로 실행
pm2 start ecosystem.config.js

# 로그 확인
pm2 logs

# 모니터링
pm2 monit
```

### Docker로 배포
```bash
docker-compose up -d
```

## 🧪 테스트

```bash
# 모든 테스트 실행
npm test

# 백엔드 테스트
npm run test:backend

# 프론트엔드 테스트
npm run test:frontend
```

## 📊 통계 & 모니터링

- 총 게임 수
- 활성 사용자 수
- 예측 적중률
- 숫자별 출현 빈도
- 실시간 히트맵

## 🤝 기여하기

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m '✨ Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 커밋 컨벤션

- ✨ `feat`: 새로운 기능
- 🐛 `fix`: 버그 수정
- 📚 `docs`: 문서 수정
- 💄 `style`: 스타일 변경
- ♻️ `refactor`: 리팩토링
- ✅ `test`: 테스트 추가
- 🔧 `chore`: 설정 변경

## 📄 라이선스

MIT License - 자유롭게 사용하세요!

## 👨‍💻 개발자

- 개발 시작: 2025-10-27
- 버전: 1.0.0

## 🔮 로드맵

- [x] 기본 룰렛 게임
- [x] 우주의 계산 알고리즘
- [x] 실시간 통계
- [ ] AI 예측 모델 고도화
- [ ] 멀티플레이어 모드
- [ ] 사용자 인증
- [ ] 리더보드
- [ ] 모바일 앱

## 📞 문의

Issues: https://github.com/your-username/universe-roulette/issues

---

**🎰 행운을 빕니다! May the cosmic force be with you!** ✨
