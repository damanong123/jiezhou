const API_BASE = '/api';

const DIFFICULTY_SETTINGS = {
    easy: {
        bpm: 100,
        signalCount: 20,
        trackSpeed: 3,
        perfectWindow: 80,
        greatWindow: 150,
        goodWindow: 250
    },
    normal: {
        bpm: 120,
        signalCount: 30,
        trackSpeed: 4,
        perfectWindow: 60,
        greatWindow: 120,
        goodWindow: 200
    },
    hard: {
        bpm: 150,
        signalCount: 40,
        trackSpeed: 5,
        perfectWindow: 40,
        greatWindow: 100,
        goodWindow: 160
    }
};

const SIGNAL_TYPES = {
    NORMAL: 'normal',
    BLUE: 'blue',
    RED: 'red',
    HOLD: 'hold'
};

const JUDGMENT_TYPES = {
    PERFECT: 'perfect',
    GREAT: 'great',
    GOOD: 'good',
    MISS: 'miss'
};

let gameState = {
    isPlaying: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfectCount: 0,
    greatCount: 0,
    goodCount: 0,
    missCount: 0,
    signals: [],
    currentSignalIndex: 0,
    startTime: 0,
    difficulty: 'normal',
    audioContext: null,
    animationFrame: null,
    trackElement: null,
    hitLineY: 0
};

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initEventListeners();
});

function checkAuth() {
    const user = localStorage.getItem('rhythmGameUser');
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    const userData = JSON.parse(user);
    document.getElementById('welcomeText').textContent = `欢迎，${userData.username}`;
    document.getElementById('highScore').textContent = userData.highScore || 0;
    document.getElementById('bestRating').textContent = userData.bestRating || '-';
}

function initEventListeners() {
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('startGameBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', startGame);
    document.getElementById('backToMenuBtn').addEventListener('click', showStartScreen);
    
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
}

function handleLogout() {
    localStorage.removeItem('rhythmGameUser');
    window.location.href = 'login.html';
}

function showStartScreen() {
    document.getElementById('startScreen').classList.remove('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('resultScreen').classList.add('hidden');
}

function showGameScreen() {
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    document.getElementById('resultScreen').classList.add('hidden');
}

function showResultScreen() {
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('resultScreen').classList.remove('hidden');
}

function startGame() {
    resetGameState();
    showGameScreen();
    initAudio();
    generateSignals();
    startGameLoop();
}

function resetGameState() {
    gameState = {
        isPlaying: true,
        score: 0,
        combo: 0,
        maxCombo: 0,
        perfectCount: 0,
        greatCount: 0,
        goodCount: 0,
        missCount: 0,
        signals: [],
        currentSignalIndex: 0,
        startTime: performance.now(),
        difficulty: document.getElementById('difficulty').value,
        audioContext: gameState.audioContext,
        animationFrame: null,
        trackElement: document.querySelector('.signal-track'),
        hitLineY: 0
    };
    
    updateScoreDisplay();
    clearSignals();
}

function initAudio() {
    if (!gameState.audioContext) {
        gameState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function generateSignals() {
    const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
    const beatInterval = 60000 / settings.bpm;
    
    gameState.signals = [];
    
    let currentTime = 2000;
    
    for (let i = 0; i < settings.signalCount; i++) {
        const signalType = getRandomSignalType();
        const beatVariation = (Math.random() - 0.5) * 0.3;
        
        const signal = {
            id: i,
            type: signalType,
            time: currentTime,
            hit: false,
            judgment: null,
            holdTime: signalType === SIGNAL_TYPES.HOLD ? beatInterval * (1 + Math.random()) : 0
        };
        
        gameState.signals.push(signal);
        
        currentTime += beatInterval * (1 + beatVariation + (Math.random() > 0.7 ? 0.5 : 0));
    }
}

function getRandomSignalType() {
    const types = [
        SIGNAL_TYPES.NORMAL,
        SIGNAL_TYPES.NORMAL,
        SIGNAL_TYPES.NORMAL,
        SIGNAL_TYPES.BLUE,
        SIGNAL_TYPES.RED,
        SIGNAL_TYPES.HOLD
    ];
    return types[Math.floor(Math.random() * types.length)];
}

function startGameLoop() {
    gameState.startTime = performance.now();
    gameLoop();
}

function gameLoop() {
    if (!gameState.isPlaying) return;
    
    const currentTime = performance.now() - gameState.startTime;
    const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
    
    const trackHeight = gameState.trackElement.clientHeight;
    const hitLine = document.getElementById('hitLine');
    gameState.hitLineY = hitLine.offsetTop + hitLine.clientHeight / 2;
    const startY = -50;
    const totalDistance = gameState.hitLineY - startY;
    
    gameState.signals.forEach((signal, index) => {
        if (signal.hit) return;
        
        const timeUntilHit = signal.time - currentTime;
        const timeAfterHit = currentTime - signal.time;
        
        if (timeUntilHit > 2000) return;
        
        if (timeAfterHit > settings.goodWindow) {
            if (!signal.hit) {
                handleMiss(signal);
            }
            return;
        }
        
        const signalElement = document.getElementById(`signal-${signal.id}`);
        
        if (!signalElement && timeUntilHit <= 2000) {
            createSignalElement(signal);
        }
        
        if (signalElement) {
            const progress = 1 - (timeUntilHit / (totalDistance / settings.trackSpeed * 1000 / totalDistance));
            const y = startY + (progress * totalDistance);
            signalElement.style.top = `${y}px`;
            
            if (signal.type === SIGNAL_TYPES.HOLD && signal.holdStartTime) {
                const holdProgress = (currentTime - signal.holdStartTime) / signal.holdTime;
                const holdBar = signalElement.querySelector('.hold-bar');
                if (holdBar) {
                    holdBar.style.height = `${Math.max(0, 100 - (holdProgress * 100))}%`;
                }
            }
        }
    });
    
    playBeatSound(currentTime, settings.bpm);
    checkGameEnd();
    
    gameState.animationFrame = requestAnimationFrame(gameLoop);
}

let lastBeatTime = 0;
function playBeatSound(currentTime, bpm) {
    const beatInterval = 60000 / bpm;
    const currentBeat = Math.floor(currentTime / beatInterval);
    const beatTime = currentBeat * beatInterval;
    
    if (beatTime !== lastBeatTime && currentTime > 1000) {
        lastBeatTime = beatTime;
        playTone(440, 0.1, 'sine', 0.1);
    }
}

function playTone(frequency, duration, type, volume) {
    if (!gameState.audioContext) return;
    
    const oscillator = gameState.audioContext.createOscillator();
    const gainNode = gameState.audioContext.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, gameState.audioContext.currentTime);
    
    gainNode.gain.setValueAtTime(volume, gameState.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, gameState.audioContext.currentTime + duration);
    
    oscillator.connect(gainNode);
    gainNode.connect(gameState.audioContext.destination);
    
    oscillator.start(gameState.audioContext.currentTime);
    oscillator.stop(gameState.audioContext.currentTime + duration);
}

function createSignalElement(signal) {
    const track = gameState.trackElement;
    const element = document.createElement('div');
    element.id = `signal-${signal.id}`;
    element.className = `signal signal-${signal.type}`;
    element.dataset.type = signal.type;
    
    if (signal.type === SIGNAL_TYPES.HOLD) {
        element.innerHTML = `
            <div class="hold-indicator"></div>
            <div class="hold-bar" style="height: 100%"></div>
        `;
    }
    
    track.appendChild(element);
}

function clearSignals() {
    const signals = document.querySelectorAll('.signal');
    signals.forEach(signal => signal.remove());
}

function handleKeyDown(e) {
    if (!gameState.isPlaying) return;
    
    const key = e.key.toLowerCase();
    let signalType = null;
    
    switch (key) {
        case 'a':
            signalType = SIGNAL_TYPES.NORMAL;
            highlightKey('keyA');
            break;
        case 's':
            signalType = SIGNAL_TYPES.BLUE;
            highlightKey('keyS');
            break;
        case 'd':
            signalType = SIGNAL_TYPES.RED;
            highlightKey('keyD');
            break;
        case ' ':
            signalType = SIGNAL_TYPES.HOLD;
            highlightKey('keySpace');
            e.preventDefault();
            break;
    }
    
    if (signalType) {
        checkSignalHit(signalType, false);
    }
}

function handleKeyUp(e) {
    const key = e.key.toLowerCase();
    
    switch (key) {
        case 'a':
            unhighlightKey('keyA');
            break;
        case 's':
            unhighlightKey('keyS');
            break;
        case 'd':
            unhighlightKey('keyD');
            break;
        case ' ':
            unhighlightKey('keySpace');
            checkHoldRelease();
            e.preventDefault();
            break;
    }
}

function highlightKey(id) {
    document.getElementById(id).classList.add('pressed');
}

function unhighlightKey(id) {
    document.getElementById(id).classList.remove('pressed');
}

function checkSignalHit(pressedType, isHoldRelease) {
    const currentTime = performance.now() - gameState.startTime;
    const settings = DIFFICULTY_SETTINGS[gameState.difficulty];
    
    let targetSignal = null;
    let bestTimeDiff = Infinity;
    
    for (let i = 0; i < gameState.signals.length; i++) {
        const signal = gameState.signals[i];
        
        if (signal.hit) continue;
        if (signal.type !== pressedType) continue;
        
        const timeDiff = Math.abs(signal.time - currentTime);
        
        if (timeDiff <= settings.goodWindow && timeDiff < bestTimeDiff) {
            targetSignal = signal;
            bestTimeDiff = timeDiff;
        }
    }
    
    if (!targetSignal) return;
    
    let judgment = null;
    
    if (pressedType === SIGNAL_TYPES.HOLD && !isHoldRelease) {
        targetSignal.holdStartTime = currentTime;
        playTone(660, 0.1, 'sine', 0.2);
        return;
    }
    
    if (bestTimeDiff <= settings.perfectWindow) {
        judgment = JUDGMENT_TYPES.PERFECT;
    } else if (bestTimeDiff <= settings.greatWindow) {
        judgment = JUDGMENT_TYPES.GREAT;
    } else if (bestTimeDiff <= settings.goodWindow) {
        judgment = JUDGMENT_TYPES.GOOD;
    } else {
        return;
    }
    
    applyJudgment(targetSignal, judgment, currentTime);
}

function checkHoldRelease() {
    const currentTime = performance.now() - gameState.startTime;
    
    for (let i = 0; i < gameState.signals.length; i++) {
        const signal = gameState.signals[i];
        
        if (signal.type !== SIGNAL_TYPES.HOLD) continue;
        if (signal.hit) continue;
        if (!signal.holdStartTime) continue;
        
        const holdDuration = currentTime - signal.holdStartTime;
        const requiredHold = signal.holdTime * 0.7;
        
        let judgment = null;
        
        if (holdDuration >= requiredHold) {
            judgment = JUDGMENT_TYPES.PERFECT;
        } else if (holdDuration >= requiredHold * 0.5) {
            judgment = JUDGMENT_TYPES.GREAT;
        } else if (holdDuration >= requiredHold * 0.3) {
            judgment = JUDGMENT_TYPES.GOOD;
        } else {
            judgment = JUDGMENT_TYPES.MISS;
        }
        
        applyJudgment(signal, judgment, currentTime);
        break;
    }
}

function handleMiss(signal) {
    if (signal.hit) return;
    applyJudgment(signal, JUDGMENT_TYPES.MISS, performance.now() - gameState.startTime);
}

function applyJudgment(signal, judgment, currentTime) {
    signal.hit = true;
    signal.judgment = judgment;
    
    switch (judgment) {
        case JUDGMENT_TYPES.PERFECT:
            gameState.perfectCount++;
            gameState.score += 100;
            gameState.combo++;
            playTone(880, 0.15, 'sine', 0.3);
            break;
        case JUDGMENT_TYPES.GREAT:
            gameState.greatCount++;
            gameState.score += 70;
            gameState.combo++;
            playTone(770, 0.15, 'sine', 0.25);
            break;
        case JUDGMENT_TYPES.GOOD:
            gameState.goodCount++;
            gameState.score += 50;
            gameState.combo = Math.floor(gameState.combo * 0.5);
            playTone(660, 0.15, 'sine', 0.2);
            break;
        case JUDGMENT_TYPES.MISS:
            gameState.missCount++;
            gameState.combo = 0;
            playTone(220, 0.15, 'sawtooth', 0.15);
            break;
    }
    
    if (gameState.combo > gameState.maxCombo) {
        gameState.maxCombo = gameState.combo;
    }
    
    const comboMultiplier = 1 + Math.floor(gameState.combo / 10) * 0.1;
    if (judgment !== JUDGMENT_TYPES.MISS && judgment !== JUDGMENT_TYPES.GOOD) {
        const bonusScore = Math.floor(gameState.score * comboMultiplier) - gameState.score;
        gameState.score += bonusScore;
    }
    
    updateScoreDisplay();
    showJudgmentEffect(judgment);
    showComboEffect();
    removeSignalElement(signal);
}

function removeSignalElement(signal) {
    const element = document.getElementById(`signal-${signal.id}`);
    if (element) {
        element.classList.add('hit');
        setTimeout(() => element.remove(), 300);
    }
}

function updateScoreDisplay() {
    document.getElementById('currentScore').textContent = `得分: ${gameState.score}`;
    document.getElementById('combo').textContent = `连击: ${gameState.combo}`;
}

function showJudgmentEffect(judgment) {
    const display = document.getElementById('judgmentDisplay');
    display.textContent = getJudgmentText(judgment);
    display.className = `judgment-display show ${judgment}`;
    
    setTimeout(() => {
        display.classList.remove('show');
    }, 500);
}

function showComboEffect() {
    if (gameState.combo < 5) return;
    
    const display = document.getElementById('comboDisplay');
    display.textContent = `${gameState.combo} 连击!`;
    display.className = 'combo-display show';
    
    setTimeout(() => {
        display.classList.remove('show');
    }, 800);
}

function getJudgmentText(judgment) {
    switch (judgment) {
        case JUDGMENT_TYPES.PERFECT:
            return '完美!';
        case JUDGMENT_TYPES.GREAT:
            return '很好!';
        case JUDGMENT_TYPES.GOOD:
            return '不错';
        case JUDGMENT_TYPES.MISS:
            return '错过';
        default:
            return '';
    }
}

function checkGameEnd() {
    const allHit = gameState.signals.every(s => s.hit);
    
    if (allHit && gameState.signals.length > 0) {
        endGame();
    }
}

function endGame() {
    gameState.isPlaying = false;
    
    if (gameState.animationFrame) {
        cancelAnimationFrame(gameState.animationFrame);
    }
    
    const finalRating = calculateFinalRating();
    showResult(finalRating);
    saveScore(finalRating);
}

function calculateFinalRating() {
    const totalSignals = gameState.signals.length;
    const perfectWeight = 4;
    const greatWeight = 2;
    const goodWeight = 1;
    const missWeight = 0;
    
    const totalWeight = perfectWeight * gameState.perfectCount +
                        greatWeight * gameState.greatCount +
                        goodWeight * gameState.goodCount +
                        missWeight * gameState.missCount;
    
    const maxWeight = perfectWeight * totalSignals;
    const percentage = (totalWeight / maxWeight) * 100;
    
    const comboBonus = Math.min(gameState.maxCombo * 0.1, 5);
    const finalPercentage = Math.min(percentage + comboBonus, 100);
    
    if (finalPercentage >= 95 && gameState.missCount === 0) return 'S';
    if (finalPercentage >= 90) return 'A';
    if (finalPercentage >= 80) return 'B';
    if (finalPercentage >= 60) return 'C';
    return 'D';
}

function showResult(rating) {
    document.getElementById('finalRating').textContent = rating;
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('maxCombo').textContent = gameState.maxCombo;
    document.getElementById('perfectCount').textContent = gameState.perfectCount;
    document.getElementById('greatCount').textContent = gameState.greatCount;
    document.getElementById('goodCount').textContent = gameState.goodCount;
    document.getElementById('missCount').textContent = gameState.missCount;
    
    const ratingElement = document.getElementById('finalRating');
    ratingElement.className = `final-rating rating-${rating.toLowerCase()}`;
    
    showResultScreen();
}

async function saveScore(rating) {
    const user = localStorage.getItem('rhythmGameUser');
    if (!user) return;
    
    const userData = JSON.parse(user);
    
    try {
        const response = await fetch(`${API_BASE}/save-score`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: userData.username,
                score: gameState.score,
                rating: rating
            })
        });
        
        const data = await response.json();
        
        if (data.success && gameState.score > userData.highScore) {
            userData.highScore = gameState.score;
            userData.bestRating = rating;
            localStorage.setItem('rhythmGameUser', JSON.stringify(userData));
            
            document.getElementById('highScore').textContent = userData.highScore;
            document.getElementById('bestRating').textContent = userData.bestRating;
        }
    } catch (error) {
        console.error('保存分数失败:', error);
    }
}
