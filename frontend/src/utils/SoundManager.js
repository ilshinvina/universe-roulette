// 룰렛 사운드 매니저
class SoundManager {
  constructor() {
    this.audioContext = null;
    this.sounds = {};
    this.isInitialized = false;
    this.isMuted = false;

    // 볼륨 설정
    this.volumes = {
      wheelSpin: 0.3,
      ballBounce: 0.4,
      ballDrop: 0.5,
      victory: 0.6,
      click: 0.2
    };
  }

  // 오디오 컨텍스트 초기화
  async initialize() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.createSounds();
      this.isInitialized = true;
      console.log('🎵 SoundManager initialized');
    } catch (error) {
      console.warn('오디오 초기화 실패:', error);
    }
  }

  // 프로시저럴 사운드 생성
  createSounds() {
    // 1. 휠 스핀 사운드 (저주파 회전음)
    this.sounds.wheelSpin = this.createWheelSpinSound();

    // 2. 구슬 바운스 사운드 (틱틱틱)
    this.sounds.ballBounce = this.createBallBounceSound();

    // 3. 구슬 드롭 사운드 (최종 정착)
    this.sounds.ballDrop = this.createBallDropSound();

    // 4. 승리 사운드
    this.sounds.victory = this.createVictorySound();

    // 5. 클릭 사운드
    this.sounds.click = this.createClickSound();
  }

  // 휠 스핀 사운드 생성 (저주파 회전음)
  createWheelSpinSound() {
    return (duration = 3) => {
      if (!this.audioContext || this.isMuted) return;

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      const filterNode = this.audioContext.createBiquadFilter();

      // 저주파 노이즈로 회전음 시뮬레이션
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(80, this.audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(20, this.audioContext.currentTime + duration);

      // 로우패스 필터로 부드럽게
      filterNode.type = 'lowpass';
      filterNode.frequency.setValueAtTime(200, this.audioContext.currentTime);

      // 볼륨 페이드 아웃
      gainNode.gain.setValueAtTime(this.volumes.wheelSpin, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

      oscillator.connect(filterNode);
      filterNode.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + duration);
    };
  }

  // 구슬 바운스 사운드 생성 (틱틱틱 소리)
  createBallBounceSound() {
    return (intensity = 1) => {
      if (!this.audioContext || this.isMuted) return;

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      // 높은 주파수로 틱 소리
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(800 + (intensity * 400), this.audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.1);

      // 짧고 날카로운 사운드
      gainNode.gain.setValueAtTime(this.volumes.ballBounce * intensity, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + 0.1);
    };
  }

  // 구슬 드롭 사운드 (최종 정착음)
  createBallDropSound() {
    return () => {
      if (!this.audioContext || this.isMuted) return;

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      // 낮은 주파수로 "통" 소리
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(80, this.audioContext.currentTime + 0.3);

      gainNode.gain.setValueAtTime(this.volumes.ballDrop, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + 0.3);
    };
  }

  // 승리 사운드
  createVictorySound() {
    return () => {
      if (!this.audioContext || this.isMuted) return;

      // 화음으로 승리 사운드
      const frequencies = [523.25, 659.25, 783.99]; // C, E, G

      frequencies.forEach((freq, index) => {
        setTimeout(() => {
          const oscillator = this.audioContext.createOscillator();
          const gainNode = this.audioContext.createGain();

          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);

          gainNode.gain.setValueAtTime(this.volumes.victory, this.audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.8);

          oscillator.connect(gainNode);
          gainNode.connect(this.audioContext.destination);

          oscillator.start();
          oscillator.stop(this.audioContext.currentTime + 0.8);
        }, index * 150);
      });
    };
  }

  // 클릭 사운드
  createClickSound() {
    return () => {
      if (!this.audioContext || this.isMuted) return;

      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(1000, this.audioContext.currentTime);

      gainNode.gain.setValueAtTime(this.volumes.click, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + 0.05);
    };
  }

  // 룰렛 스핀 시퀀스 재생
  async playRouletteSequence(duration = 5) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // 1. 휠 스핀 사운드 시작
    this.sounds.wheelSpin(duration);

    // 2. 구슬 바운스 시퀀스 (점점 느려짐)
    const bounceCount = 15;
    const bounceInterval = duration / bounceCount;

    for (let i = 0; i < bounceCount; i++) {
      setTimeout(() => {
        // 시간이 지날수록 바운스 강도와 빈도 감소
        const intensity = 1 - (i / bounceCount);
        this.sounds.ballBounce(intensity);
      }, i * bounceInterval * 1000);
    }

    // 3. 최종 드롭 사운드
    setTimeout(() => {
      this.sounds.ballDrop();
    }, duration * 1000);
  }

  // 승리 시 사운드
  playVictory() {
    if (this.isInitialized && !this.isMuted) {
      this.sounds.victory();
    }
  }

  // 클릭 사운드
  playClick() {
    if (this.isInitialized && !this.isMuted) {
      this.sounds.click();
    }
  }

  // 볼륨 조절
  setVolume(soundType, volume) {
    this.volumes[soundType] = Math.max(0, Math.min(1, volume));
  }

  // 음소거 토글
  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  // 마스터 볼륨 설정
  setMasterVolume(volume) {
    const normalizedVolume = Math.max(0, Math.min(1, volume));
    Object.keys(this.volumes).forEach(key => {
      this.volumes[key] = normalizedVolume;
    });
  }
}

// 싱글톤 인스턴스
const soundManager = new SoundManager();

export default soundManager;