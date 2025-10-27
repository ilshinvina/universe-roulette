@echo off
chcp 65001 > nul
echo.
echo ====================================
echo 🎰 Universe Roulette 프로젝트 셋업
echo ====================================
echo.

cd /d D:\xyz\universe-roulette

echo 📁 프로젝트 구조 생성중...

mkdir backend 2>nul
mkdir backend\config 2>nul
mkdir backend\models 2>nul
mkdir backend\routes 2>nul
mkdir backend\controllers 2>nul
mkdir backend\middleware 2>nul
mkdir backend\services 2>nul
mkdir backend\utils 2>nul

mkdir frontend 2>nul
mkdir frontend\public 2>nul
mkdir frontend\src 2>nul
mkdir frontend\src\components 2>nul
mkdir frontend\src\pages 2>nul
mkdir frontend\src\services 2>nul
mkdir frontend\src\utils 2>nul
mkdir frontend\src\assets 2>nul

mkdir database 2>nul
mkdir docs 2>nul
mkdir scripts 2>nul
mkdir logs 2>nul

echo ✅ 폴더 구조 생성 완료!
echo.

echo 📝 기본 파일 생성중...

REM .gitkeep 파일들 생성
type nul > backend\config\.gitkeep
type nul > backend\models\.gitkeep
type nul > backend\routes\.gitkeep
type nul > backend\controllers\.gitkeep
type nul > backend\middleware\.gitkeep
type nul > backend\services\.gitkeep
type nul > backend\utils\.gitkeep
type nul > logs\.gitkeep

echo ✅ 기본 파일 생성 완료!
echo.

echo 🎯 다음 단계:
echo.
echo 1. Git 초기화:
echo    git init
echo    git remote add origin [YOUR_REPO_URL]
echo.
echo 2. Backend 설치:
echo    cd backend
echo    npm install
echo.
echo 3. Frontend 설치:
echo    cd frontend
echo    npm install
echo.
echo 4. 개발 서버 실행:
echo    npm run dev (backend과 frontend 각각)
echo.
echo ====================================
echo ✅ 셋업 완료!
echo ====================================
pause
