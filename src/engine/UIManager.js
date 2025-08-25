/**
 * 用户界面管理器
 * 负责管理游戏中的所有UI元素，包括HUD、菜单、设置等
 */
class UIManager {
    constructor(audioManager = null) {
        this.audioManager = audioManager;
        
        // UI元素引用
        this.elements = new Map();
        this.scenes = new Map();
        this.currentScene = null;
        
        // HUD元素
        this.hudElements = {
            health: null,
            lives: null,
            score: null,
            level: null,
            enemiesLeft: null,
            powerUps: null,
            miniMap: null
        };
        
        // 游戏状态
        this.gameStats = {
            health: 100,
            maxHealth: 100,
            lives: 3,
            score: 0,
            level: 1,
            enemiesLeft: 0,
            activePowerUps: []
        };
        
        // UI更新频率控制
        this.updateTimer = 0;
        this.updateInterval = 0.1; // 每100ms更新一次UI
        
        this.init();
    }
    
    /**
     * 初始化UI管理器
     */
    init() {
        this.cacheUIElements();
        this.setupEventListeners();
        this.setupScenes();
        
        console.log('UIManager initialized');
    }
    
    /**
     * 缓存UI元素引用
     */
    cacheUIElements() {
        // HUD元素
        this.hudElements.health = document.getElementById('health-bar');
        this.hudElements.lives = document.getElementById('lives');
        this.hudElements.score = document.getElementById('score');
        this.hudElements.level = document.getElementById('level-info');
        this.hudElements.enemiesLeft = document.getElementById('enemies-left');
        this.hudElements.powerUps = document.getElementById('power-ups');
        
        // 菜单和场景
        this.scenes.set('main-menu', document.getElementById('main-menu'));
        this.scenes.set('game-scene', document.getElementById('game-scene'));
        this.scenes.set('pause-menu', document.getElementById('pause-menu'));
        this.scenes.set('settings-scene', document.getElementById('settings-scene'));
        this.scenes.set('highscores-scene', document.getElementById('highscores-scene'));
        this.scenes.set('help-scene', document.getElementById('help-scene'));
        this.scenes.set('game-over-scene', document.getElementById('game-over-scene'));
        
        // 其他UI元素
        this.elements.set('loading-screen', document.getElementById('loading-screen'));
        this.elements.set('fps-counter', document.getElementById('fps-counter'));
    }
    
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 主菜单按钮
        this.setupButton('start-game', () => this.onStartGame());
        this.setupButton('settings', () => this.showScene('settings-scene'));
        this.setupButton('high-scores', () => this.showScene('highscores-scene'));
        this.setupButton('help', () => this.showScene('help-scene'));
        
        // 设置界面
        this.setupButton('save-settings', () => this.saveSettings());
        this.setupButton('cancel-settings', () => this.showScene('main-menu'));
        
        // 暂停菜单
        this.setupButton('resume-game', () => this.resumeGame());
        this.setupButton('restart-level', () => this.restartLevel());
        this.setupButton('back-to-menu', () => this.backToMenu());
        
        // 游戏结束界面
        this.setupButton('play-again', () => this.playAgain());
        this.setupButton('back-to-main', () => this.showScene('main-menu'));
        
        // 其他界面返回按钮
        this.setupButton('back-from-scores', () => this.showScene('main-menu'));
        this.setupButton('back-from-help', () => this.showScene('main-menu'));
        this.setupButton('clear-scores', () => this.clearHighScores());
        
        // 音量滑块
        this.setupVolumeSlider('master-volume', 'master-volume-value', 'master');
        this.setupVolumeSlider('sfx-volume', 'sfx-volume-value', 'sfx');
        this.setupVolumeSlider('music-volume', 'music-volume-value', 'music');
        
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
    }
    
    /**
     * 设置按钮事件
     * @param {string} buttonId - 按钮ID
     * @param {Function} callback - 回调函数
     */
    setupButton(buttonId, callback) {
        const button = document.getElementById(buttonId);
        if (button) {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                this.playButtonSound();
                callback();
            });
        }
    }
    
    /**
     * 设置音量滑块
     * @param {string} sliderId - 滑块ID
     * @param {string} valueId - 数值显示ID
     * @param {string} type - 音量类型
     */
    setupVolumeSlider(sliderId, valueId, type) {
        const slider = document.getElementById(sliderId);
        const valueDisplay = document.getElementById(valueId);
        
        if (slider && valueDisplay) {
            slider.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                valueDisplay.textContent = value + '%';
                
                if (this.audioManager) {
                    const volume = value / 100;
                    switch (type) {
                        case 'master':
                            this.audioManager.setMasterVolume(volume);
                            break;
                        case 'sfx':
                            this.audioManager.setSfxVolume(volume);
                            break;
                        case 'music':
                            this.audioManager.setMusicVolume(volume);
                            break;
                    }
                }
            });
            
            // 初始化滑块值
            if (this.audioManager) {
                let currentValue = 50;
                switch (type) {
                    case 'master':
                        currentValue = Math.round(this.audioManager.masterVolume * 100);
                        break;
                    case 'sfx':
                        currentValue = Math.round(this.audioManager.sfxVolume * 100);
                        break;
                    case 'music':
                        currentValue = Math.round(this.audioManager.musicVolume * 100);
                        break;
                }
                slider.value = currentValue;
                valueDisplay.textContent = currentValue + '%';
            }
        }
    }
    
    /**
     * 设置场景配置
     */
    setupScenes() {
        // 初始显示主菜单
        this.showScene('main-menu');
    }
    
    /**
     * 显示指定场景
     * @param {string} sceneId - 场景ID
     */
    showScene(sceneId) {
        // 隐藏所有场景
        this.scenes.forEach((element) => {
            if (element) {
                element.classList.add('hidden');
            }
        });
        
        // 显示指定场景
        const targetScene = this.scenes.get(sceneId);
        if (targetScene) {
            targetScene.classList.remove('hidden');
            this.currentScene = sceneId;
            
            // 播放相应的背景音乐
            this.playSceneMusic(sceneId);
        }
    }
    
    /**
     * 播放场景音乐
     * @param {string} sceneId - 场景ID
     */
    playSceneMusic(sceneId) {
        if (!this.audioManager) return;
        
        switch (sceneId) {
            case 'main-menu':
            case 'settings-scene':
            case 'highscores-scene':
            case 'help-scene':
                this.audioManager.playMusic('menu');
                break;
            case 'game-scene':
                this.audioManager.playMusic('game');
                break;
            case 'game-over-scene':
                this.audioManager.playMusic('victory');
                break;
        }
    }
    
    /**
     * 更新UI
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        this.updateTimer += deltaTime;
        
        if (this.updateTimer >= this.updateInterval) {
            this.updateHUD();
            this.updateTimer = 0;
        }
    }
    
    /**
     * 更新HUD显示
     */
    updateHUD() {
        // 更新生命值
        this.updateHealthDisplay();
        
        // 更新生命数
        this.updateLivesDisplay();
        
        // 更新分数
        this.updateScoreDisplay();
        
        // 更新关卡信息
        this.updateLevelDisplay();
        
        // 更新敌人数量
        this.updateEnemiesDisplay();
        
        // 更新道具效果
        this.updatePowerUpsDisplay();
    }
    
    /**
     * 更新生命值显示
     */
    updateHealthDisplay() {
        const healthElement = document.getElementById('health-value');
        const healthBar = document.getElementById('health-bar-fill');
        
        if (healthElement) {
            healthElement.textContent = `${this.gameStats.health}/${this.gameStats.maxHealth}`;
        }
        
        if (healthBar) {
            const percentage = (this.gameStats.health / this.gameStats.maxHealth) * 100;
            healthBar.style.width = percentage + '%';
            
            // 根据生命值改变颜色
            if (percentage > 60) {
                healthBar.style.backgroundColor = '#4CAF50';
            } else if (percentage > 30) {
                healthBar.style.backgroundColor = '#FF9800';
            } else {
                healthBar.style.backgroundColor = '#F44336';
            }
        }
    }
    
    /**
     * 更新生命数显示
     */
    updateLivesDisplay() {
        const livesElement = document.getElementById('lives-value');
        if (livesElement) {
            livesElement.textContent = this.gameStats.lives;
        }
    }
    
    /**
     * 更新分数显示
     */
    updateScoreDisplay() {
        const scoreElement = document.getElementById('score-value');
        if (scoreElement) {
            scoreElement.textContent = this.gameStats.score.toLocaleString();
        }
    }
    
    /**
     * 更新关卡显示
     */
    updateLevelDisplay() {
        const levelElement = document.getElementById('level-value');
        if (levelElement) {
            levelElement.textContent = this.gameStats.level;
        }
    }
    
    /**
     * 更新敌人数量显示
     */
    updateEnemiesDisplay() {
        const enemiesElement = document.getElementById('enemies-value');
        if (enemiesElement) {
            enemiesElement.textContent = this.gameStats.enemiesLeft;
        }
    }
    
    /**
     * 更新道具效果显示
     */
    updatePowerUpsDisplay() {
        const powerUpsContainer = document.getElementById('power-ups');
        if (!powerUpsContainer) return;
        
        // 清空现有显示
        powerUpsContainer.innerHTML = '';
        
        // 显示活跃道具
        for (const powerUp of this.gameStats.activePowerUps) {
            const powerUpDiv = document.createElement('div');
            powerUpDiv.className = 'power-up-indicator';
            
            let icon = '⚡';
            let name = powerUp.type;
            
            switch (powerUp.type) {
                case 'shield':
                    icon = '🛡️';
                    name = '护盾';
                    break;
                case 'speedBoost':
                    icon = '💨';
                    name = '加速';
                    break;
                case 'powerUp':
                    icon = '🔥';
                    name = '火力';
                    break;
                case 'rapidFire':
                    icon = '⚡';
                    name = '连射';
                    break;
                case 'multiShot':
                    icon = '💥';
                    name = '多射';
                    break;
                case 'piercing':
                    icon = '🗡️';
                    name = '穿甲';
                    break;
                case 'explosive':
                    icon = '💣';
                    name = '爆炸';
                    break;
            }
            
            powerUpDiv.innerHTML = `
                <span>${icon}</span>
                <span>${name}</span>
                <span class="timer">${Math.ceil(powerUp.timeLeft)}s</span>
            `;
            
            powerUpsContainer.appendChild(powerUpDiv);
        }
    }
    
    /**
     * 设置游戏状态
     * @param {Object} stats - 游戏状态数据
     */
    setGameStats(stats) {
        Object.assign(this.gameStats, stats);
    }
    
    /**
     * 显示加载屏幕
     * @param {number} progress - 加载进度 (0-1)
     * @param {string} message - 加载消息
     */
    showLoadingScreen(progress = 0, message = '加载中...') {
        const loadingScreen = this.elements.get('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.remove('hidden');
            
            const progressBar = loadingScreen.querySelector('.progress-fill');
            const messageElement = loadingScreen.querySelector('.loading-message');
            
            if (progressBar) {
                progressBar.style.width = (progress * 100) + '%';
            }
            
            if (messageElement) {
                messageElement.textContent = message;
            }
        }
    }
    
    /**
     * 隐藏加载屏幕
     */
    hideLoadingScreen() {
        const loadingScreen = this.elements.get('loading-screen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    }
    
    /**
     * 显示游戏结束界面
     * @param {Object} gameResult - 游戏结果
     */
    showGameOver(gameResult) {
        const gameOverScene = this.scenes.get('game-over-scene');
        if (!gameOverScene) return;
        
        // 更新游戏结果显示
        const finalScore = gameOverScene.querySelector('#final-score');
        const finalLevel = gameOverScene.querySelector('#final-level');
        const gameResult_ = gameOverScene.querySelector('#game-result');
        
        if (finalScore) finalScore.textContent = gameResult.score?.toLocaleString() || '0';
        if (finalLevel) finalLevel.textContent = gameResult.level || '1';
        if (gameResult_) {
            gameResult_.textContent = gameResult.victory ? '胜利!' : '游戏结束';
            gameResult_.className = gameResult.victory ? 'victory' : 'defeat';
        }
        
        // 播放相应音效
        if (this.audioManager) {
            this.audioManager.playSound(gameResult.victory ? 'victory' : 'gameOver');
        }
        
        this.showScene('game-over-scene');
    }
    
    /**
     * 更新FPS显示
     * @param {number} fps - 当前FPS
     */
    updateFPS(fps) {
        const fpsElement = this.elements.get('fps-counter');
        if (fpsElement) {
            fpsElement.textContent = `FPS: ${Math.round(fps)}`;
        }
    }
    
    /**
     * 处理键盘事件
     * @param {KeyboardEvent} event - 键盘事件
     */
    handleKeyPress(event) {
        switch (event.code) {
            case 'Escape':
                if (this.currentScene === 'game-scene') {
                    this.showPauseMenu();
                } else if (this.currentScene === 'pause-menu') {
                    this.resumeGame();
                }
                break;
                
            case 'F1':
                event.preventDefault();
                this.showScene('help-scene');
                break;
        }
    }
    
    /**
     * 事件处理方法
     */
    onStartGame() {
        this.dispatchEvent('startGame');
    }
    
    showPauseMenu() {
        this.showScene('pause-menu');
        this.dispatchEvent('pauseGame');
    }
    
    resumeGame() {
        this.showScene('game-scene');
        this.dispatchEvent('resumeGame');
    }
    
    restartLevel() {
        this.dispatchEvent('restartLevel');
    }
    
    backToMenu() {
        this.showScene('main-menu');
        this.dispatchEvent('backToMenu');
    }
    
    playAgain() {
        this.dispatchEvent('playAgain');
    }
    
    saveSettings() {
        this.showScene('main-menu');
        this.dispatchEvent('saveSettings');
    }
    
    clearHighScores() {
        if (confirm('确定要清除所有高分记录吗？')) {
            this.dispatchEvent('clearHighScores');
        }
    }
    
    /**
     * 播放按钮音效
     */
    playButtonSound() {
        if (this.audioManager) {
            this.audioManager.playSound('buttonClick');
        }
    }
    
    /**
     * 事件分发
     * @param {string} eventType - 事件类型
     * @param {Object} data - 事件数据
     */
    dispatchEvent(eventType, data = {}) {
        const event = new CustomEvent(eventType, { detail: data });
        document.dispatchEvent(event);
    }
    
    /**
     * 获取UI状态
     * @returns {Object} UI状态信息
     */
    getStatus() {
        return {
            currentScene: this.currentScene,
            gameStats: { ...this.gameStats },
            initialized: true
        };
    }
    
    /**
     * 销毁UI管理器
     */
    destroy() {
        // 移除事件监听器
        document.removeEventListener('keydown', this.handleKeyPress);
        
        // 清理引用
        this.elements.clear();
        this.scenes.clear();
        this.hudElements = {};
        
        console.log('UIManager destroyed');
    }
}

export default UIManager;