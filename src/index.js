import Game from './engine/Game.js';
import InputManager from './engine/InputManager.js';

/**
 * 坦克世界游戏主类
 */
class TankWorldGame {
    constructor() {
        this.game = null;
        this.inputManager = null;
        this.isInitialized = false;
    }
    
    /**
     * 初始化游戏
     */
    async init() {
        try {
            console.log('Initializing Tank World Game...');
            
            // 初始化游戏引擎
            this.game = new Game('game-canvas');
            
            // 初始化输入管理器
            this.inputManager = new InputManager();
            
            // 配置游戏引擎
            await this.game.init({
                renderer: {
                    debugMode: true,
                    showFPS: true,
                    backgroundColor: '#2c3e50'
                },
                gameLoop: {
                    targetFPS: 60
                }
            });
            
            // 开始监听输入
            this.inputManager.startListening(this.game.canvas);
            
            // 设置输入回调
            this.setupInputCallbacks();
            
            // 创建并注册场景
            this.setupScenes();
            
            // 设置UI事件监听器
            this.setupUIEventListeners();
            
            this.isInitialized = true;
            console.log('Tank World Game initialized successfully!');
            
            // 切换到主菜单场景
            await this.game.switchScene('menu');
            
        } catch (error) {
            console.error('Failed to initialize game:', error);
            throw error;
        }
    }
    
    /**
     * 设置输入回调
     */
    setupInputCallbacks() {
        // 暂停/恢复游戏
        this.inputManager.setActionCallback('pause', (type, action) => {
            if (type === 'keydown') {
                this.togglePause();
            }
        });
        
        // 切换调试模式
        this.inputManager.setActionCallback('toggleDebug', (type, action) => {
            if (type === 'keydown') {
                const renderer = this.game.getRenderer();
                renderer.setDebugMode(!renderer.debugMode);
            }
        });
        
        // 切换FPS显示
        this.inputManager.setActionCallback('toggleFPS', (type, action) => {
            if (type === 'keydown') {
                const renderer = this.game.getRenderer();
                renderer.setShowFPS(!renderer.showFPS);
            }
        });
    }
    
    /**
     * 设置游戏场景
     */
    setupScenes() {
        // 主菜单场景
        const menuScene = {
            name: 'menu',
            
            enter: async (data) => {
                console.log('Entering menu scene');
                this.showUIScene('main-menu');
            },
            
            exit: async () => {
                console.log('Exiting menu scene');
                this.hideUIScene('main-menu');
            },
            
            update: (deltaTime) => {
                // 更新输入管理器
                this.inputManager.update();
                
                // 处理菜单输入
                if (this.inputManager.isActionPressed('menu')) {
                    // ESC键返回主菜单（如果不在主菜单的话）
                }
            },
            
            render: (ctx) => {
                // 菜单场景不需要Canvas渲染，使用DOM界面
            }
        };
        
        // 游戏场景（占位符）
        const gameScene = {
            name: 'game',
            
            enter: async (data) => {
                console.log('Entering game scene');
                this.showUIScene('game-scene');
            },
            
            exit: async () => {
                console.log('Exiting game scene');
                this.hideUIScene('game-scene');
            },
            
            update: (deltaTime) => {
                // 更新输入管理器
                this.inputManager.update();
                
                // 处理游戏输入
                if (this.inputManager.isActionPressed('pause')) {
                    this.showPauseMenu();
                }
                
                if (this.inputManager.isActionPressed('menu')) {
                    this.game.switchScene('menu');
                }
            },
            
            render: (ctx) => {
                // 绘制游戏世界（暂时绘制一个测试矩形）
                ctx.fillStyle = '#3498db';
                ctx.fillRect(400, 400, 100, 50);
                
                // 绘制测试文本
                ctx.fillStyle = '#ffffff';
                ctx.font = '24px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('游戏场景 - 按P暂停', 520, 350);
                ctx.fillText('按ESC返回菜单', 520, 500);
            }
        };
        
        // 注册场景
        this.game.registerScene('menu', menuScene);
        this.game.registerScene('game', gameScene);
    }
    
    /**
     * 设置UI事件监听器
     */
    setupUIEventListeners() {
        // 主菜单按钮
        this.setupButton('start-game', () => {
            this.game.switchScene('game');
        });
        
        this.setupButton('settings', () => {
            this.showUIScene('settings-scene');
        });
        
        this.setupButton('high-scores', () => {
            this.showUIScene('highscores-scene');
        });
        
        this.setupButton('help', () => {
            this.showUIScene('help-scene');
        });
        
        // 设置界面按钮
        this.setupButton('save-settings', () => {
            this.saveSettings();
            this.showUIScene('main-menu');
        });
        
        this.setupButton('cancel-settings', () => {
            this.showUIScene('main-menu');
        });
        
        // 高分榜按钮
        this.setupButton('back-from-scores', () => {
            this.showUIScene('main-menu');
        });
        
        this.setupButton('clear-scores', () => {
            this.clearHighScores();
        });
        
        // 帮助界面按钮
        this.setupButton('back-from-help', () => {
            this.showUIScene('main-menu');
        });
        
        // 暂停菜单按钮
        this.setupButton('resume-game', () => {
            this.hidePauseMenu();
        });
        
        this.setupButton('restart-level', () => {
            this.restartLevel();
        });
        
        this.setupButton('back-to-menu', () => {
            this.hidePauseMenu();
            this.game.switchScene('menu');
        });
        
        // 游戏结束界面按钮
        this.setupButton('play-again', () => {
            this.hideUIScene('game-over-scene');
            this.game.switchScene('game');
        });
        
        this.setupButton('back-to-main', () => {
            this.hideUIScene('game-over-scene');
            this.game.switchScene('menu');
        });
        
        // 设置滑块事件
        this.setupVolumeSlider('master-volume', 'master-volume-value');
        this.setupVolumeSlider('sfx-volume', 'sfx-volume-value');
        this.setupVolumeSlider('music-volume', 'music-volume-value');
    }
    
    /**
     * 设置按钮事件监听器
     * @param {string} buttonId - 按钮ID
     * @param {Function} callback - 点击回调函数
     */
    setupButton(buttonId, callback) {
        const button = document.getElementById(buttonId);
        if (button) {
            button.addEventListener('click', callback);
        }
    }
    
    /**
     * 设置音量滑块
     * @param {string} sliderId - 滑块ID
     * @param {string} valueId - 显示值的元素ID
     */
    setupVolumeSlider(sliderId, valueId) {
        const slider = document.getElementById(sliderId);
        const valueDisplay = document.getElementById(valueId);
        
        if (slider && valueDisplay) {
            slider.addEventListener('input', (e) => {
                const value = e.target.value;
                valueDisplay.textContent = value + '%';
                
                // 这里将来会设置实际的音量
                console.log(`${sliderId} set to ${value}%`);
            });
        }
    }
    
    /**
     * 显示UI场景
     * @param {string} sceneId - 场景ID
     */
    showUIScene(sceneId) {
        // 隐藏所有场景
        document.querySelectorAll('.scene').forEach(scene => {
            scene.classList.add('hidden');
        });
        
        // 显示指定场景
        const scene = document.getElementById(sceneId);
        if (scene) {
            scene.classList.remove('hidden');
        }
    }
    
    /**
     * 隐藏UI场景
     * @param {string} sceneId - 场景ID
     */
    hideUIScene(sceneId) {
        const scene = document.getElementById(sceneId);
        if (scene) {
            scene.classList.add('hidden');
        }
    }
    
    /**
     * 显示暂停菜单
     */
    showPauseMenu() {
        const pauseMenu = document.getElementById('pause-menu');
        if (pauseMenu) {
            pauseMenu.classList.remove('hidden');
            this.game.pause();
        }
    }
    
    /**
     * 隐藏暂停菜单
     */
    hidePauseMenu() {
        const pauseMenu = document.getElementById('pause-menu');
        if (pauseMenu) {
            pauseMenu.classList.add('hidden');
            this.game.resume();
        }
    }
    
    /**
     * 切换暂停状态
     */
    togglePause() {
        const pauseMenu = document.getElementById('pause-menu');
        if (pauseMenu && !pauseMenu.classList.contains('hidden')) {
            this.hidePauseMenu();
        } else {
            this.showPauseMenu();
        }
    }
    
    /**
     * 保存设置
     */
    saveSettings() {
        const settings = {
            masterVolume: document.getElementById('master-volume').value,
            sfxVolume: document.getElementById('sfx-volume').value,
            musicVolume: document.getElementById('music-volume').value
        };
        
        localStorage.setItem('tankgame_settings', JSON.stringify(settings));
        console.log('Settings saved:', settings);
    }
    
    /**
     * 加载设置
     */
    loadSettings() {
        try {
            const settings = JSON.parse(localStorage.getItem('tankgame_settings') || '{}');
            
            if (settings.masterVolume !== undefined) {
                document.getElementById('master-volume').value = settings.masterVolume;
                document.getElementById('master-volume-value').textContent = settings.masterVolume + '%';
            }
            
            if (settings.sfxVolume !== undefined) {
                document.getElementById('sfx-volume').value = settings.sfxVolume;
                document.getElementById('sfx-volume-value').textContent = settings.sfxVolume + '%';
            }
            
            if (settings.musicVolume !== undefined) {
                document.getElementById('music-volume').value = settings.musicVolume;
                document.getElementById('music-volume-value').textContent = settings.musicVolume + '%';
            }
            
            console.log('Settings loaded:', settings);
        } catch (error) {
            console.warn('Failed to load settings:', error);
        }
    }
    
    /**
     * 清除高分记录
     */
    clearHighScores() {
        localStorage.removeItem('tankgame_highscores');
        console.log('High scores cleared');
    }
    
    /**
     * 重新开始关卡
     */
    restartLevel() {
        this.hidePauseMenu();
        // 将来这里会重新开始当前关卡
        console.log('Restarting level...');
    }
    
    /**
     * 启动游戏
     */
    async start() {
        if (!this.isInitialized) {
            await this.init();
        }
        
        // 加载设置
        this.loadSettings();
        
        // 启动游戏循环
        this.game.start();
        
        console.log('Tank World Game started!');
    }
    
    /**
     * 停止游戏
     */
    stop() {
        if (this.game) {
            this.game.stop();
        }
        
        if (this.inputManager) {
            this.inputManager.stopListening();
        }
        
        console.log('Tank World Game stopped!');
    }
    
    /**
     * 清理游戏资源
     */
    cleanup() {
        this.stop();
        
        if (this.game) {
            this.game.cleanup();
        }
        
        if (this.inputManager) {
            this.inputManager.cleanup();
        }
        
        console.log('Tank World Game cleaned up!');
    }
}

// 创建游戏实例
const tankWorldGame = new TankWorldGame();

// 等待DOM加载完成后启动游戏
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await tankWorldGame.start();
    } catch (error) {
        console.error('Failed to start game:', error);
        
        // 显示错误信息给用户
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #e74c3c;
            color: white;
            padding: 20px;
            border-radius: 10px;
            font-family: Arial, sans-serif;
            text-align: center;
            z-index: 10000;
        `;
        errorDiv.innerHTML = `
            <h3>游戏启动失败</h3>
            <p>${error.message}</p>
            <p>请刷新页面重试</p>
        `;
        document.body.appendChild(errorDiv);
    }
});

// 页面卸载时清理资源
window.addEventListener('beforeunload', () => {
    tankWorldGame.cleanup();
});

// 导出游戏实例（用于调试）
window.tankWorldGame = tankWorldGame;