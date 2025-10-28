import React, { useRef, useEffect, useState } from 'react';
import './RouletteWheel.css';
import soundManager from '../utils/SoundManager';

const RouletteWheel = ({ predictedNumber, onSpinComplete }) => {
  const canvasRef = useRef(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const animationRef = useRef(null);
  
  // 룰렛 숫자 배열 (실제 룰렛 순서)
  const rouletteNumbers = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
    5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
  ];
  
  // 빨강 숫자들
  const redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
  
  const getColor = (num) => {
    if (num === 0) return '#00ff00';
    return redNumbers.includes(num) ? '#ff0000' : '#000000';
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;
    
    let rotation = 0;
    let ballAngle = 0;
    let ballRadius = radius - 10;
    let spinSpeed = 0;
    let ballSpeed = 0;
    let targetNumber = null;
    let spinning = false;
    
    const drawWheel = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 배경
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // 룰렛 휠 그리기
      const segmentAngle = (Math.PI * 2) / rouletteNumbers.length;
      
      rouletteNumbers.forEach((num, index) => {
        const startAngle = rotation + index * segmentAngle;
        const endAngle = startAngle + segmentAngle;
        
        // 세그먼트 그리기
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        
        ctx.fillStyle = getColor(num);
        ctx.fill();
        
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // 숫자 그리기
        const textAngle = startAngle + segmentAngle / 2;
        const textRadius = radius * 0.75;
        const textX = centerX + Math.cos(textAngle) * textRadius;
        const textY = centerY + Math.sin(textAngle) * textRadius;
        
        ctx.save();
        ctx.translate(textX, textY);
        ctx.rotate(textAngle + Math.PI / 2);
        
        // 예측 숫자 강조
        if (num === predictedNumber && !spinning) {
          ctx.fillStyle = '#ffff00';
          ctx.font = 'bold 20px Arial';
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 16px Arial';
        }
        
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(num.toString(), 0, 0);
        
        ctx.restore();
      });
      
      // 중앙 원
      ctx.beginPath();
      ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd700';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
      
      // 공 그리기
      if (spinning) {
        const ballX = centerX + Math.cos(ballAngle) * ballRadius;
        const ballY = centerY + Math.sin(ballAngle) * ballRadius;
        
        ctx.beginPath();
        ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // 공 그림자
        ctx.beginPath();
        ctx.arc(ballX + 2, ballY + 2, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fill();
      }
      
      // 화살표 (고정)
      ctx.beginPath();
      ctx.moveTo(centerX + radius + 10, centerY);
      ctx.lineTo(centerX + radius - 10, centerY - 15);
      ctx.lineTo(centerX + radius - 10, centerY + 15);
      ctx.closePath();
      ctx.fillStyle = '#ff0000';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    
    const animate = () => {
      if (spinning) {
        rotation += spinSpeed;
        ballAngle -= ballSpeed;
        
        // 마찰력 적용
        spinSpeed *= 0.98;
        ballSpeed *= 0.985;
        
        // 공이 안쪽으로
        if (ballSpeed > 0.01) {
          ballRadius = Math.max(radius * 0.3, ballRadius - 0.5);
        }
        
        // 멈춤 조건
        if (spinSpeed < 0.001 && ballSpeed < 0.001) {
          spinning = false;
          setIsSpinning(false);
          
          // 최종 결과 계산
          const finalAngle = ((ballAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const segmentAngle = (Math.PI * 2) / rouletteNumbers.length;
          const segmentIndex = Math.floor(finalAngle / segmentAngle);
          const finalNumber = rouletteNumbers[segmentIndex];
          
          setResult(finalNumber);
          if (onSpinComplete) {
            onSpinComplete(finalNumber);
          }
        }
      }
      
      drawWheel();
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animate();
    
    // 스핀 시작 함수를 window에 등록
    window.startRouletteSpin = async (targetNum) => {
      if (spinning) return;

      spinning = true;
      setIsSpinning(true);
      setResult(null);
      targetNumber = targetNum;

      spinSpeed = 0.3 + Math.random() * 0.1;
      ballSpeed = 0.4 + Math.random() * 0.15;
      ballRadius = radius - 10;
      ballAngle = Math.random() * Math.PI * 2;

      // 🎵 룰렛 사운드 시퀀스 시작
      const spinDuration = 4 + Math.random() * 2; // 4-6초
      soundManager.playRouletteSequence(spinDuration);
    };
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [predictedNumber, onSpinComplete]);
  
  const handleSpin = () => {
    if (window.startRouletteSpin) {
      // 🎵 클릭 사운드
      soundManager.playClick();
      window.startRouletteSpin();
    }
  };
  
  return (
    <div className="roulette-container">
      <canvas
        ref={canvasRef}
        width={500}
        height={500}
        className="roulette-canvas"
      />
      <div className="roulette-controls">
        <button 
          className={`btn-spin-wheel ${isSpinning ? 'spinning' : ''}`}
          onClick={handleSpin}
          disabled={isSpinning}
        >
          {isSpinning ? '🌀 스핀 중...' : '🎰 룰렛 돌리기'}
        </button>
        {result !== null && (
          <div className="spin-result-display">
            <h3>결과: <span className="result-num">{result}</span></h3>
            {predictedNumber === result && (
              <p className="hit-message">🎉 적중!</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RouletteWheel;
