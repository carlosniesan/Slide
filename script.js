// Variables globales
let grid = [];
let emptyPos = { row: 3, col: 3 };
let soundEnabled = true;
let moves = 0;
let gridSize = 4;
let gameActive = true;
let timerStarted = false;
let timerInterval = null;
let elapsedTime = 0;
let audioContext = null;

// Inicializar AudioContext al primer uso
function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
}

// Elementos del DOM
const gridElement = document.getElementById('grid');
const resetBtn = document.getElementById('resetBtn');
const infoBtn = document.getElementById('infoBtn');
const themeBtn = document.getElementById('themeBtn');
const volumeBtn = document.getElementById('volumeBtn');
const messageElement = document.getElementById('message');
const infoModal = document.getElementById('infoModal');
const closeInfoBtn = document.getElementById('closeInfoBtn');
const winModal = document.getElementById('winModal');
const closeWinBtn = document.getElementById('closeWinBtn');
const playAgainBtn = document.getElementById('playAgainBtn');
const winMovesElement = document.getElementById('winMoves');
const winTimeElement = document.getElementById('winTime');
const moveCounterElement = document.getElementById('moveCounter');
const sizeSelector = document.getElementById('sizeSelector');
const timeCounterElement = document.getElementById('timeCounter');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    initializeGame();
    setupEventListeners();
    loadTheme();
});

// Setup de event listeners
function setupEventListeners() {
    resetBtn.addEventListener('click', resetGame);
    infoBtn.addEventListener('click', () => showModal(infoModal));
    themeBtn.addEventListener('click', toggleTheme);
    volumeBtn.addEventListener('click', toggleVolume);
    closeInfoBtn.addEventListener('click', () => hideModal(infoModal));
    closeWinBtn.addEventListener('click', () => hideModal(winModal));
    playAgainBtn.addEventListener('click', () => {
        hideModal(winModal);
        resetGame();
    });
    
    sizeSelector.addEventListener('change', (e) => {
        gridSize = parseInt(e.target.value);
        resetGame();
    });
    
    // Click fuera del modal para cerrarlo
    infoModal.addEventListener('click', (e) => {
        if (e.target === infoModal) {
            hideModal(infoModal);
        }
    });
    
    winModal.addEventListener('click', (e) => {
        if (e.target === winModal) {
            hideModal(winModal);
        }
    });
    
    // Control con teclado (flechas)
    document.addEventListener('keydown', handleKeyPress);
}

// Inicializar el juego
function initializeGame() {
    gameActive = true;
    timerStarted = false;
    elapsedTime = 0;
    
    // Detener el timer si está corriendo
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    // Crear tablero ordenado inicialmente según el tamaño
    grid = [];
    let number = 1;
    for (let row = 0; row < gridSize; row++) {
        grid[row] = [];
        for (let col = 0; col < gridSize; col++) {
            if (row === gridSize - 1 && col === gridSize - 1) {
                grid[row][col] = 0;
            } else {
                grid[row][col] = number++;
            }
        }
    }
    
    emptyPos = { row: gridSize - 1, col: gridSize - 1 };
    moves = 0;
    
    // Mezclar el tablero
    shuffleBoard();
    createGrid();
    messageElement.textContent = '';
    updateMoveCounter();
    updateTimeCounter();
}

// Mezclar el tablero con movimientos aleatorios válidos
function shuffleBoard() {
    // Hacer movimientos aleatorios desde la posición ordenada
    const numMoves = gridSize * gridSize * 20; // Más movimientos para grids más grandes
    for (let i = 0; i < numMoves; i++) {
        const validMoves = getValidMoves();
        const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        swapWithEmpty(randomMove.row, randomMove.col);
    }
}

// Obtener movimientos válidos (casillas adyacentes a la vacía)
function getValidMoves() {
    const moves = [];
    const directions = [
        { row: -1, col: 0 },  // arriba
        { row: 1, col: 0 },   // abajo
        { row: 0, col: -1 },  // izquierda
        { row: 0, col: 1 }    // derecha
    ];
    
    for (const dir of directions) {
        const newRow = emptyPos.row + dir.row;
        const newCol = emptyPos.col + dir.col;
        
        if (newRow >= 0 && newRow < gridSize && newCol >= 0 && newCol < gridSize) {
            moves.push({ row: newRow, col: newCol });
        }
    }
    
    return moves;
}

// Intercambiar una casilla con la vacía
function swapWithEmpty(row, col) {
    grid[emptyPos.row][emptyPos.col] = grid[row][col];
    grid[row][col] = 0;
    emptyPos = { row, col };
}

// Crear el grid dinámico
function createGrid() {
    gridElement.innerHTML = '';
    
    // Ajustar el tamaño del grid en CSS
    gridElement.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
    gridElement.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;
    
    // Ajustar el tamaño de fuente según el tamaño del grid
    const fontSize = Math.max(1.2, 3.2 - (gridSize - 4) * 0.25);
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = row;
            cell.dataset.col = col;
            cell.style.fontSize = `${fontSize}em`;
            
            const value = grid[row][col];
            
            if (value === 0) {
                cell.classList.add('empty');
                cell.textContent = '';
            } else {
                cell.textContent = value;
                cell.addEventListener('click', () => handleCellClick(row, col));
            }
            
            // Añadir animación de entrada
            cell.style.animation = `slideIn 0.3s ease ${(row * gridSize + col) * 0.01}s both`;
            
            gridElement.appendChild(cell);
        }
    }
}

// Manejar click en una celda
function handleCellClick(row, col) {
    // Si el juego no está activo, no permitir movimientos
    if (!gameActive) return;
    
    // Verificar si la casilla es adyacente a la vacía
    const rowDiff = Math.abs(row - emptyPos.row);
    const colDiff = Math.abs(col - emptyPos.col);
    
    if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
        // Iniciar el timer en el primer movimiento
        if (!timerStarted) {
            startTimer();
            timerStarted = true;
        }
        
        // Movimiento válido
        const clickedCell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        const emptyCell = document.querySelector(`[data-row="${emptyPos.row}"][data-col="${emptyPos.col}"]`);
        
        // Guardar el valor y la posición antigua de la vacía
        const value = grid[row][col];
        const oldEmptyRow = emptyPos.row;
        const oldEmptyCol = emptyPos.col;
        
        // Intercambiar en el grid
        swapWithEmpty(row, col);
        moves++;
        
        // Actualizar la celda que era vacía (ahora tiene el número)
        emptyCell.textContent = value;
        emptyCell.classList.remove('empty');
        emptyCell.dataset.row = oldEmptyRow;
        emptyCell.dataset.col = oldEmptyCol;
        // Remover listeners antiguos y añadir el nuevo con la posición correcta
        const newEmptyCell = emptyCell.cloneNode(true);
        newEmptyCell.addEventListener('click', () => handleCellClick(oldEmptyRow, oldEmptyCol));
        emptyCell.replaceWith(newEmptyCell);
        newEmptyCell.style.animation = 'cellMove 0.2s ease';
        
        // Actualizar la celda clickeada (ahora es la vacía)
        clickedCell.textContent = '';
        clickedCell.classList.add('empty');
        clickedCell.dataset.row = row;
        clickedCell.dataset.col = col;
        // Remover listeners
        const newClickedCell = clickedCell.cloneNode(true);
        clickedCell.replaceWith(newClickedCell);
        
        playSound('move');
        updateMoveCounter();
        
        // Verificar si ganó
        if (checkWin()) {
            gameActive = false;
            stopTimer();
            setTimeout(() => {
                showWinModal();
                playWinSound();
            }, 300);
        }
    } else {
        playSound('invalid');
        // Animación de negación
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cell.style.animation = 'shake 0.3s ease';
    }
}

// Manejar teclas (flechas)
function handleKeyPress(e) {
    // Si el juego no está activo o es una tecla que no es flecha, ignorar
    if (!gameActive || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        return;
    }
    
    e.preventDefault(); // Prevenir scroll con las flechas
    
    let targetRow = emptyPos.row;
    let targetCol = emptyPos.col;
    
    // Determinar qué pieza mover según la tecla presionada
    switch(e.key) {
        case 'ArrowUp':
            // Mover la pieza de ABAJO hacia arriba
            targetRow = emptyPos.row + 1;
            break;
        case 'ArrowDown':
            // Mover la pieza de ARRIBA hacia abajo
            targetRow = emptyPos.row - 1;
            break;
        case 'ArrowLeft':
            // Mover la pieza de la DERECHA hacia la izquierda
            targetCol = emptyPos.col + 1;
            break;
        case 'ArrowRight':
            // Mover la pieza de la IZQUIERDA hacia la derecha
            targetCol = emptyPos.col - 1;
            break;
    }
    
    // Verificar si la posición objetivo es válida
    if (targetRow >= 0 && targetRow < gridSize && targetCol >= 0 && targetCol < gridSize) {
        handleCellClick(targetRow, targetCol);
    }
}

// Verificar si el puzzle está resuelto
function checkWin() {
    let expectedNumber = 1;
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            // La última posición debe ser 0 (vacía)
            if (row === gridSize - 1 && col === gridSize - 1) {
                if (grid[row][col] !== 0) return false;
            } else {
                if (grid[row][col] !== expectedNumber) return false;
                expectedNumber++;
            }
        }
    }
    
    return true;
}

// Actualizar contador de movimientos
function updateMoveCounter() {
    moveCounterElement.textContent = `Movimientos: ${moves}`;
}

// Iniciar timer
function startTimer() {
    const startTime = Date.now() - elapsedTime;
    timerInterval = setInterval(() => {
        elapsedTime = Date.now() - startTime;
        updateTimeCounter();
    }, 100);
}

// Detener timer
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// Actualizar contador de tiempo
function updateTimeCounter() {
    const totalSeconds = Math.floor(elapsedTime / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    timeCounterElement.textContent = `Tiempo: ${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Reiniciar el juego
function resetGame() {
    initializeGame();
    playSound('reset');
}

// Mostrar mensaje
function showMessage(text, type = '') {
    messageElement.textContent = text;
    messageElement.className = `message ${type}`;
    
    setTimeout(() => {
        messageElement.className = 'message';
    }, 3000);
}

// Reproducir sonido
function playSound(type) {
    if (!soundEnabled) return;
    
    try {
        const context = getAudioContext();
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        
        // Diferentes frecuencias para diferentes sonidos
        const frequencies = {
            'move': 800,
            'invalid': 200,
            'reset': 600
        };
        
        oscillator.frequency.value = frequencies[type] || 600;
        oscillator.type = type === 'invalid' ? 'sawtooth' : 'sine';
        
        const duration = type === 'invalid' ? 0.15 : 0.1;
        const now = context.currentTime;
        
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(0.2, now + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
        
        oscillator.start(now);
        oscillator.stop(now + duration);
        
        // Limpiar después de usar
        oscillator.onended = () => {
            oscillator.disconnect();
            gainNode.disconnect();
        };
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Reproducir sonido de victoria (melodía)
function playWinSound() {
    if (!soundEnabled) return;
    
    try {
        const context = getAudioContext();
        // Melodía de victoria más elaborada: C, E, G, C, G, C (octava superior)
        const notes = [
            { freq: 523, duration: 0.15 },  // C
            { freq: 659, duration: 0.15 },  // E
            { freq: 784, duration: 0.15 },  // G
            { freq: 1047, duration: 0.2 },  // C (octava)
            { freq: 784, duration: 0.15 },  // G
            { freq: 1047, duration: 0.3 }   // C (final, más largo)
        ];
        
        let startTime = context.currentTime;
        
        notes.forEach((note, index) => {
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(context.destination);
            
            oscillator.frequency.value = note.freq;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + note.duration);
            
            oscillator.start(startTime);
            oscillator.stop(startTime + note.duration);
            
            oscillator.onended = () => {
                oscillator.disconnect();
                gainNode.disconnect();
            };
            
            startTime += note.duration;
        });
    } catch (e) {
        console.log('Audio not supported');
    }
}

// Toggle volumen
function toggleVolume() {
    soundEnabled = !soundEnabled;
    const icon = volumeBtn.querySelector('.icon');
    icon.textContent = soundEnabled ? '🔊' : '🔇';
    volumeBtn.classList.toggle('muted', !soundEnabled);
    
    showMessage(
        soundEnabled ? 'Sonido activado' : 'Sonido desactivado',
        'info'
    );
}

// Toggle tema
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    showMessage(
        newTheme === 'dark' ? 'Modo oscuro activado' : 'Modo claro activado',
        'info'
    );
}

// Cargar tema guardado
function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

// Mostrar modal
function showModal(modal) {
    modal.classList.add('show');
}

// Ocultar modal
function hideModal(modal) {
    modal.classList.remove('show');
}

// Mostrar modal de victoria
function showWinModal() {
    winMovesElement.textContent = moves;
    const totalSeconds = Math.floor(elapsedTime / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    winTimeElement.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    showModal(winModal);
    createConfetti();
}

// Crear confetti
function createConfetti() {
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7b731', '#5f27cd', '#00d2d3', '#ff9ff3', '#54a0ff'];
    const confettiCount = 50;
    
    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDelay = Math.random() * 0.5 + 's';
            confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
            document.body.appendChild(confetti);
            
            // Eliminar el confetti después de la animación
            setTimeout(() => {
                confetti.remove();
            }, 4000);
        }, i * 30);
    }
}

// Cerrar modal con ESC
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        hideModal(infoModal);
        hideModal(winModal);
    }
});
