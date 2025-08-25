import Game from './engine/Game.js';
import InputManager from './engine/InputManager.js';
import AudioManager from './engine/AudioManager.js';
import UIManager from './engine/UIManager.js';
import HUDSystem from './engine/HUDSystem.js';
import PlayerTank from './entities/PlayerTank.js';
import EnemyTank from './entities/EnemyTank.js';
import PowerUp from './entities/PowerUp.js';
import CollisionSystem from './systems/CollisionSystem.js';
import PowerUpManager from './systems/PowerUpManager.js';
import LevelSystem from './systems/LevelSystem.js';
import DataManager from './systems/DataManager.js';
import GameTestManager from './systems/GameTestManager.js';
import PerformanceOptimizer from './systems/PerformanceOptimizer.js';
import ParticleSystem from './effects/ParticleSystem.js';
import Map from './systems/Map.js';

/**
 * 坦克世界游戏主类
 */
class TankWorldGame {
    constructor() {
        this.game = null;
        this.inputManager = null;
        this.audioManager = null;
        this.uiManager = null;
        this.hudSystem = null;
        this.levelSystem = null;
        this.dataManager = null;
        this.testManager = null;
        this.performanceOptimizer = null;
        this.isInitialized = false;
    }
    
    /**
     * 初始化游戏
     */
    async init() {
        try {
            console.log('Initializing Tank World Game...');
            
            // 初始化数据管理器
            this.dataManager = new DataManager();
            await this.dataManager.init();
            
            // 初始化游戏引擎
            this.game = new Game('game-canvas');
            
            // 初始化输入管理器
            this.inputManager = new InputManager();
            
            // 初始化音效管理器
            this.audioManager = new AudioManager();
            await this.audioManager.init();
            
            // 应用保存的音频设置
            if (this.dataManager) {
                const settings = this.dataManager.getSettings();
                if (settings.audio) {
                    this.audioManager.setMasterVolume(settings.audio.masterVolume);
                    this.audioManager.setMusicVolume(settings.audio.musicVolume);
                    this.audioManager.setSfxVolume(settings.audio.sfxVolume);
                    this.audioManager.setMuted(settings.audio.muted);
                }
            }
            
            // 初始化UI管理器
            this.uiManager = new UIManager(this.audioManager);
            
            // 初始化HUD系统
            this.hudSystem = new HUDSystem(this.game.canvas);
            
            // 初始化关卡系统
            this.levelSystem = new LevelSystem();
            this.levelSystem.loadProgress();
            
            // 将关卡系统传递给UI管理器
            if (this.uiManager) {
                this.uiManager.levelSystem = this.levelSystem;
            }
            
            // 初始化测试管理器
            this.testManager = new GameTestManager(this.game);
            
            // 初始化性能优化器
            this.performanceOptimizer = new PerformanceOptimizer();
            
            // 在开发模式下启用测试功能和性能监控
            if (process.env.NODE_ENV === 'development' || window.location.hostname === 'localhost') {
                this.testManager.enableTestMode();
                this.performanceOptimizer.startMonitoring();
            }
            
            // 设置UI事件监听
            this.setupUIEventListeners();
            
            // 设置关卡事件监听
            this.setupLevelEventListeners();
            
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
     * 设置UI事件监听器
     */
    setupUIEventListeners() {
        document.addEventListener('startGame', () => {
            this.game.switchScene('game');
        });
        
        document.addEventListener('pauseGame', () => {
            this.game.pause();
        });
        
        document.addEventListener('resumeGame', () => {
            this.game.resume();
        });
        
        document.addEventListener('restartLevel', () => {
            this.restartCurrentLevel();
        });
        
        document.addEventListener('backToMenu', () => {
            this.game.switchScene('menu');
        });
        
        document.addEventListener('playAgain', () => {
            this.game.switchScene('game');
        });
        
        document.addEventListener('saveSettings', () => {
            this.saveGameSettings();
        });
        
        document.addEventListener('clearHighScores', () => {
            this.clearAllHighScores();
        });
    }
    
    /**
     * 设置关卡事件监听器
     */
    setupLevelEventListeners() {
        // 监听关卡完成事件
        document.addEventListener('levelCompleted', (event) => {
            const { level, stats, rewards } = event.detail;
            console.log(`Level ${level} completed with score: ${rewards.totalScore}`);
            
            // 显示关卡完成界面
            this.showLevelComplete(level, stats, rewards);
            
            // 播放胜利音效
            if (this.audioManager) {
                this.audioManager.playSound('gameStart'); // 替代胜利音效
            }
        });
        
        // 监听关卡失败事件
        document.addEventListener('levelFailed', (event) => {
            const { level, reason, stats } = event.detail;
            console.log(`Level ${level} failed: ${reason}`);
            
            // 显示失败界面
            this.showLevelFailed(level, reason, stats);
            
            // 播放失败音效
            if (this.audioManager) {
                this.audioManager.playSound('gameOver');
            }
        });
    }
    
    /**
     * 显示关卡完成界面
     * @param {number} level - 关卡编号
     * @param {Object} stats - 统计信息
     * @param {Object} rewards - 奖励信息
     */
    showLevelComplete(level, stats, rewards) {
        // 保存高分记录
        if (this.dataManager && rewards.totalScore > 0) {
            const scoreData = {
                score: rewards.totalScore,
                level: level,
                playerName: this.dataManager.getProfile().playerName,
                duration: stats.duration,
                accuracy: stats.accuracy,
                enemiesKilled: stats.enemiesKilled
            };
            
            this.dataManager.addHighScore(scoreData);
        }
        
        // 更新统计数据
        if (this.dataManager) {
            const currentStats = this.dataManager.loadStatistics();
            const updatedStats = {
                ...currentStats,
                gamesPlayed: currentStats.gamesPlayed + 1,
                levelsCompleted: currentStats.levelsCompleted + 1,
                highestLevel: Math.max(currentStats.highestLevel, level),
                totalScore: currentStats.totalScore + rewards.totalScore,
                enemiesDestroyed: currentStats.enemiesDestroyed + stats.enemiesKilled,
                bulletsShot: currentStats.bulletsShot + stats.bulletsUsed,
                powerUpsCollected: currentStats.powerUpsCollected + stats.powerUpsCollected
            };
            
            this.dataManager.saveStatistics(updatedStats);
        }
        
        // 显示游戏结束界面
        if (this.uiManager) {
            this.uiManager.showGameOver({
                victory: true,
                level: level,
                score: rewards.totalScore,
                stats: stats,
                rewards: rewards
            });
        }
    }
    
    /**
     * 显示关卡失败界面
     * @param {number} level - 关卡编号
     * @param {string} reason - 失败原因
     * @param {Object} stats - 统计信息
     */
    showLevelFailed(level, reason, stats) {
        if (this.uiManager) {
            this.uiManager.showGameOver({
                victory: false,
                level: level,
                score: 0,
                reason: reason,
                stats: stats
            });
        }
    }
    
    /**
     * 获取关卡系统所需的游戏状态
     * @returns {Object} 游戏状态
     */
    getGameStateForLevel() {
        if (!this.gameScene.playerTank) {
            return {
                enemiesKilled: 0,
                bulletsUsed: 0,
                powerUpsCollected: 0,
                damageReceived: 0,
                livesLost: 0,
                baseDestroyed: false
            };
        }
        
        const playerStatus = this.gameScene.playerTank.getPlayerStatus();
        const activeEnemies = this.gameScene.enemyTanks.filter(tank => !tank.destroyed).length;
        const totalEnemies = this.levelSystem.levelStats.totalEnemies;
        
        return {
            enemiesKilled: totalEnemies - activeEnemies,
            bulletsUsed: playerStatus.stats?.shotsFired || 0,
            powerUpsCollected: this.getActivePowerUps().length,
            damageReceived: playerStatus.maxHealth - playerStatus.health,
            livesLost: 3 - playerStatus.lives,
            baseDestroyed: false // 这里需要根据实际情况设置
        };
    }
    
    /**
     * 设置粒子效果事件监听器
     */
    setupParticleEventListeners() {
        // 监听子弹命中事件
        document.addEventListener('bulletHit', (event) => {
            const { position, target } = event.detail;
            if (this.gameScene.particleSystem) {
                this.gameScene.particleSystem.createEffect('bulletHit', position.x, position.y);
                if (this.audioManager) {
                    this.audioManager.playSound('bulletHit');
                }
            }
        });
        
        // 监听爆炸事件
        document.addEventListener('explosion', (event) => {
            const { position, radius, damage } = event.detail;
            if (this.gameScene.particleSystem) {
                const effectType = damage > 75 ? 'bigExplosion' : 'explosion';
                this.gameScene.particleSystem.createEffect(effectType, position.x, position.y);
                
                // 添加烟雾效果
                setTimeout(() => {
                    this.gameScene.particleSystem.createEffect('smoke', position.x, position.y);
                }, 200);
                
                if (this.audioManager) {
                    this.audioManager.playSound('explosion');
                }
            }
        });
        
        // 监听道具收集事件
        document.addEventListener('powerUpCollected', (event) => {
            const { position, powerUpType } = event.detail;
            if (this.gameScene.particleSystem) {
                this.gameScene.particleSystem.createEffect('powerUpCollect', position.x, position.y, {
                    particleConfig: {
                        startColor: this.getPowerUpColor(powerUpType)
                    }
                });
                if (this.audioManager) {
                    this.audioManager.playSound('powerUpCollect');
                }
            }
        });
        
        // 监听坦克损伤事件
        document.addEventListener('tankDamage', (event) => {
            const { position } = event.detail;
            if (this.gameScene.particleSystem) {
                this.gameScene.particleSystem.createEffect('sparks', position.x, position.y);
                if (this.audioManager) {
                    this.audioManager.playSound('tankDamage');
                }
            }
        });
        
        // 监听坦克销毁事件
        document.addEventListener('tankDestroy', (event) => {
            const { position } = event.detail;
            if (this.gameScene.particleSystem) {
                this.gameScene.particleSystem.createEffect('bigExplosion', position.x, position.y);
                setTimeout(() => {
                    this.gameScene.particleSystem.createEffect('smoke', position.x, position.y);
                }, 100);
                if (this.audioManager) {
                    this.audioManager.playSound('tankDestroy');
                }
            }
        });
        
        // 监听治疗事件
        document.addEventListener('heal', (event) => {
            const { position } = event.detail;
            if (this.gameScene.particleSystem) {
                this.gameScene.particleSystem.createEffect('heal', position.x, position.y);
            }
        });
    }
    
    /**
     * 获取道具颜色
     * @param {string} powerUpType - 道具类型
     * @returns {string} 颜色值
     */
    getPowerUpColor(powerUpType) {
        const colors = {
            health: '#ff4444',
            armor: '#888888',
            speed: '#44ff44',
            fireRate: '#ffff44',
            damage: '#ff8844',
            shield: '#4488ff',
            multiShot: '#ff44ff',
            piercing: '#44ffff',
            explosive: '#ff6b35'
        };
        
        return colors[powerUpType] || '#ffffff';
    }
    
    /**
     * 重新开始当前关卡
     */
    restartCurrentLevel() {
        console.log('Restarting current level...');
        // 重新初始化游戏状态
        this.game.switchScene('game');
    }
    
    /**
     * 保存游戏设置
     */
    saveGameSettings() {
        if (this.dataManager && this.audioManager) {
            const currentSettings = this.dataManager.getSettings();
            
            // 更新音频设置
            currentSettings.audio = {
                masterVolume: this.audioManager.masterVolume,
                musicVolume: this.audioManager.musicVolume,
                sfxVolume: this.audioManager.sfxVolume,
                muted: this.audioManager.muted
            };
            
            // 更新图形设置
            if (this.game && this.game.getRenderer()) {
                const renderer = this.game.getRenderer();
                currentSettings.graphics = {
                    ...currentSettings.graphics,
                    showFPS: renderer.showFPS,
                    debugMode: renderer.debugMode
                };
            }
            
            this.dataManager.saveSettings(currentSettings);
            console.log('Game settings saved');
        }
    }
    
    /**
     * 清除所有高分记录
     */
    clearAllHighScores() {
        if (this.dataManager) {
            this.dataManager.saveHighScores([]);
            console.log('High scores cleared');
        } else {
            try {
                localStorage.removeItem('tankGame_highScores');
                console.log('High scores cleared');
            } catch (error) {
                console.warn('Failed to clear high scores:', error);
            }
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
        
        // 游戏场景
        const gameScene = {
            name: 'game',
            playerTank: null,
            enemyTanks: [],
            gameObjects: [],
            collisionSystem: null,
            gameMap: null,
            powerUpManager: null,
            particleSystem: null,
            aiSystem: {
                spawnTimer: 0,
                spawnInterval: 3.0,
                maxEnemies: 5,
                currentWave: 1
            },
            
            enter: async (data) => {
                console.log('Entering game scene');
                this.showUIScene('game-scene');
                
                // 初始化地图系统
                this.gameScene.gameMap = new Map(52, 52, 20);
                
                // 从关卡系统加载地图数据
                const currentLevel = this.levelSystem.currentLevel;
                const levelData = this.levelSystem.getLevelInfo(currentLevel);
                
                if (levelData && levelData.mapData) {
                    this.gameScene.gameMap.loadLevel(levelData.mapData);
                } else {
                    // 如果没有关卡数据，使用默认测试关卡
                    const testLevel = Map.generateTestLevel();
                    this.gameScene.gameMap.loadLevel(testLevel);
                }
                
                // 开始当前关卡
                this.levelSystem.startLevel(currentLevel);
                
                // 初始化碰撞检测系统
                this.gameScene.collisionSystem = new CollisionSystem(2000, 2000, 100);
                this.gameScene.collisionSystem.setDebugMode(true);
                
                // 创建玩家坦克在出生点
                const playerSpawn = this.gameScene.gameMap.getPlayerSpawnPoint();
                console.log('Player spawn point:', playerSpawn, typeof playerSpawn);
                
                // 验证 playerSpawn 是有效对象
                if (!playerSpawn || typeof playerSpawn.x !== 'number' || typeof playerSpawn.y !== 'number') {
                    console.error('Invalid player spawn point:', playerSpawn);
                    // 使用默认位置
                    const defaultSpawn = { x: 100, y: 100 };
                    this.gameScene.playerTank = new PlayerTank(defaultSpawn.x, defaultSpawn.y);
                } else {
                    this.gameScene.playerTank = new PlayerTank(playerSpawn.x, playerSpawn.y);
                }
                this.gameScene.playerTank.setInputManager(this.inputManager);
                
                // 初始化游戏对象列表
                this.gameScene.gameObjects = [this.gameScene.playerTank];
                
                // 添加地形对象到游戏对象列表
                const terrainObjects = this.gameScene.gameMap.getAllTerrain();
                this.gameScene.gameObjects.push(...terrainObjects);
                
                // 清空敌方坦克列表
                this.gameScene.enemyTanks = [];
                
                // 初始化道具管理系统
                this.gameScene.powerUpManager = new PowerUpManager(this.gameScene.gameMap);
                
                // 初始化粒子系统
                this.gameScene.particleSystem = new ParticleSystem();
                
                // 设置粒子效果事件监听
                this.setupParticleEventListeners();
                
                // 生成初始敌方坦克
                this.spawnInitialEnemies();
                
                // 设置AI事件监听
                this.setupAIEventHandlers();
                
                // 设置摄像机跟随玩家
                this.game.setCameraPosition(playerSpawn.x, playerSpawn.y);
                
                console.log('Game scene initialized with map and terrain');
                console.log(`Map info:`, this.gameScene.gameMap.getMapInfo());
            },
            
            exit: async () => {
                console.log('Exiting game scene');
                this.hideUIScene('game-scene');
                
                // 清理游戏对象
                if (this.gameScene.playerTank) {
                    this.gameScene.playerTank.destroy();
                    this.gameScene.playerTank = null;
                }
                
                // 清理地图系统
                if (this.gameScene.gameMap) {
                    this.gameScene.gameMap.clearTerrain();
                    this.gameScene.gameMap = null;
                }
                
                // 清理碰撞系统
                if (this.gameScene.collisionSystem) {
                    this.gameScene.collisionSystem.cleanup();
                    this.gameScene.collisionSystem = null;
                }
                
                this.gameScene.gameObjects = [];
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
                
                // 更新地图系统
                if (this.gameScene.gameMap) {
                    this.gameScene.gameMap.update(deltaTime);
                }
                
                // 更新AI系统
                this.updateAISystem(deltaTime);
                
                // 更新道具系统
                if (this.gameScene.powerUpManager) {
                    this.gameScene.powerUpManager.update(deltaTime);
                    
                    // 检查玩家是否收集道具
                    if (this.gameScene.playerTank && !this.gameScene.playerTank.destroyed) {
                        this.gameScene.powerUpManager.checkCollection(this.gameScene.playerTank);
                    }
                }
                
                // 更新游戏对象
                for (const obj of this.gameScene.gameObjects) {
                    if (obj && obj.active && !obj.destroyed) {
                        obj.update(deltaTime);
                    }
                }
                
                // 更新敌方坦克列表
                this.gameScene.enemyTanks = this.gameScene.enemyTanks.filter(tank => !tank.destroyed);
                
                // 更新UI系统
                if (this.uiManager) {
                    this.uiManager.update(deltaTime);
                    
                    // 更新游戏状态信息
                    if (this.gameScene.playerTank) {
                        const playerStatus = this.gameScene.playerTank.getPlayerStatus();
                        this.uiManager.setGameStats({
                            health: playerStatus.health,
                            maxHealth: playerStatus.maxHealth,
                            lives: playerStatus.lives,
                            score: playerStatus.score,
                            level: playerStatus.level,
                            enemiesLeft: this.gameScene.enemyTanks.length,
                            activePowerUps: this.getActivePowerUps()
                        });
                    }
                }
                
                // 更新HUD系统
                if (this.hudSystem) {
                    const hudState = {
                        player: this.gameScene.playerTank,
                        enemies: this.gameScene.enemyTanks,
                        powerUps: this.gameScene.powerUpManager ? this.gameScene.powerUpManager.getActivePowerUps() : [],
                        camera: this.game.getRenderer().camera,
                        score: this.gameScene.playerTank?.getPlayerStatus().score || 0,
                        level: this.gameScene.playerTank?.getPlayerStatus().level || 1,
                        lives: this.gameScene.playerTank?.getPlayerStatus().lives || 0
                    };
                    this.hudSystem.update(deltaTime, hudState);
                }
                
                // 更新粒子系统
                if (this.gameScene.particleSystem) {
                    this.gameScene.particleSystem.update(deltaTime);
                }
                
                // 更新关卡系统
                if (this.levelSystem) {
                    const gameState = this.getGameStateForLevel();
                    this.levelSystem.updateProgress(gameState);
                }
                
                // 更新测试管理器
                if (this.testManager) {
                    this.testManager.update(deltaTime);
                }
                
                // 更新性能监控
                if (this.performanceOptimizer) {
                    this.performanceOptimizer.update(deltaTime);
                }
                
                // 收集所有子弹到游戏对象列表
                this.updateBulletsList();
                
                // 更新碰撞检测
                if (this.gameScene.collisionSystem) {
                    this.gameScene.collisionSystem.update(this.gameScene.gameObjects, deltaTime);
                }
                
                // 更新摄像机跟随玩家
                if (this.gameScene.playerTank && !this.gameScene.playerTank.destroyed) {
                    this.game.setCameraPosition(
                        this.gameScene.playerTank.position.x,
                        this.gameScene.playerTank.position.y
                    );
                    
                    // 更新HUD
                    this.updateHUD();
                }
                
                // 清理已销毁的对象
                this.gameScene.gameObjects = this.gameScene.gameObjects.filter(obj => !obj.destroyed);
            },
            
            render: (ctx) => {
                // 绘制背景网格
                this.drawGrid(ctx);
                
                // 绘制地图和地形
                if (this.gameScene.gameMap) {
                    const camera = {
                        x: this.game.getRenderer().camera.x,
                        y: this.game.getRenderer().camera.y,
                        width: this.game.canvas.width,
                        height: this.game.canvas.height
                    };
                    this.gameScene.gameMap.render(ctx, camera);
                }
                
                // 绘制游戏对象（除了地形）
                let renderedObjects = 0;
                let totalObjects = 0;
                let enemyTanksRendered = 0;
                
                for (const obj of this.gameScene.gameObjects) {
                    totalObjects++;
                    if (obj && obj.visible && !obj.destroyed && !obj.hasTag('terrain')) {
                        obj.render(ctx);
                        renderedObjects++;
                        
                        // 计数敌方坦克渲染
                        if (obj.hasTag && obj.hasTag('enemy')) {
                            enemyTanksRendered++;
                        }
                    }
                }
                
                // 仅在有敌方坦克但没有渲染时显示调试信息
                if (this.gameScene.enemyTanks.length > 0 && enemyTanksRendered === 0) {
                    console.warn('Enemy tanks exist but none are being rendered!', {
                        enemyTanksCount: this.gameScene.enemyTanks.length,
                        totalObjects: totalObjects,
                        renderedObjects: renderedObjects
                    });
                    
                    // 检查敌方坦克的状态
                    this.gameScene.enemyTanks.forEach((tank, index) => {
                        console.log(`Enemy tank ${index} state:`, {
                            id: tank.id,
                            position: tank.position,
                            visible: tank.visible,
                            active: tank.active,
                            destroyed: tank.destroyed,
                            inGameObjects: this.gameScene.gameObjects.includes(tank)
                        });
                    });
                }
                
                // 绘制道具
                if (this.gameScene.powerUpManager) {
                    this.gameScene.powerUpManager.render(ctx);
                }
                
                // 绘制碰撞调试信息
                if (this.gameScene.collisionSystem) {
                    this.gameScene.collisionSystem.renderDebug(ctx);
                }
                
                // 绘制调试信息
                if (this.game.getRenderer().debugMode) {
                    this.drawDebugInfo(ctx);
                }
                
                // 绘制测试管理器调试信息
                if (this.testManager) {
                    this.testManager.renderDebugInfo(ctx);
                }
                
                // 绘制性能优化器调试信息
                if (this.performanceOptimizer && this.game.getRenderer().debugMode) {
                    this.performanceOptimizer.renderDebugInfo(ctx);
                }
                
                // 绘制HUD
                if (this.hudSystem) {
                    this.hudSystem.render(this.game.getRenderer().camera);
                }
                
                // 绘制粒子效果
                if (this.gameScene.particleSystem) {
                    this.gameScene.particleSystem.render(ctx, this.game.getRenderer().camera);
                }
            }
        };
        
        // 保存场景引用以便访问
        this.gameScene = gameScene;
        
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
     * 更新子弹列表
     * 将所有坦克的子弹添加到游戏对象列表中进行统一管理
     */
    updateBulletsList() {
        // 添加玩家坦克的子弹
        if (this.gameScene.playerTank && this.gameScene.playerTank.bullets) {
            for (const bullet of this.gameScene.playerTank.bullets) {
                if (!this.gameScene.gameObjects.includes(bullet)) {
                    this.gameScene.gameObjects.push(bullet);
                }
            }
        }
        
        // 添加敌方坦克的子弹
        for (const enemyTank of this.gameScene.enemyTanks) {
            if (enemyTank && enemyTank.bullets && enemyTank.bullets.length > 0) {
                for (const bullet of enemyTank.bullets) {
                    if (!this.gameScene.gameObjects.includes(bullet)) {
                        this.gameScene.gameObjects.push(bullet);
                    }
                }
            }
        }
    }
    
    /**
     * 绘制背景网格
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    drawGrid(ctx) {
        const gridSize = 40;
        const camera = this.game.getRenderer().camera;
        const canvas = this.game.canvas;
        
        // 计算可见区域
        const startX = Math.floor((camera.x - canvas.width / 2) / gridSize) * gridSize;
        const startY = Math.floor((camera.y - canvas.height / 2) / gridSize) * gridSize;
        const endX = startX + canvas.width + gridSize;
        const endY = startY + canvas.height + gridSize;
        
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        
        // 绘制竖线
        for (let x = startX; x <= endX; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, startY);
            ctx.lineTo(x, endY);
            ctx.stroke();
        }
        
        // 绘制横线
        for (let y = startY; y <= endY; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(endX, y);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    /**
     * 更新HUD显示
     */
    updateHUD() {
        if (!this.gameScene.playerTank) {
            return;
        }
        
        const playerStatus = this.gameScene.playerTank.getPlayerStatus();
        
        // 更新生命值
        const livesElement = document.getElementById('lives-count');
        if (livesElement) {
            livesElement.textContent = playerStatus.lives;
        }
        
        // 更新分数
        const scoreElement = document.getElementById('score-value');
        if (scoreElement) {
            scoreElement.textContent = playerStatus.score;
        }
        
        // 更新关卡
        const levelElement = document.getElementById('level-value');
        if (levelElement) {
            levelElement.textContent = playerStatus.level;
        }
        
        // 更新敌人数量（暂时显示0）
        const enemiesElement = document.getElementById('enemies-count');
        if (enemiesElement) {
            enemiesElement.textContent = '0';
        }
        
        // 更新道具效果显示
        this.updatePowerUpDisplay(playerStatus.powerUps);
    }
    
    /**
     * 更新道具效果显示
     * @param {Array} powerUps - 当前活跃的道具列表
     */
    updatePowerUpDisplay(powerUps) {
        const powerUpsContainer = document.getElementById('power-ups');
        if (!powerUpsContainer) {
            return;
        }
        
        // 清空现有显示
        powerUpsContainer.innerHTML = '';
        
        // 显示每个活跃的道具
        for (const powerUpType of powerUps) {
            const powerUpDiv = document.createElement('div');
            powerUpDiv.className = 'power-up-indicator';
            
            const powerUpData = this.gameScene.playerTank.powerUps.get(powerUpType);
            const timeLeft = powerUpData ? Math.ceil(powerUpData.duration) : 0;
            
            let icon = '⚡';
            let name = powerUpType;
            
            switch (powerUpType) {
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
            }
            
            powerUpDiv.innerHTML = `
                <span>${icon}</span>
                <span>${name}</span>
                <span class="timer">${timeLeft}s</span>
            `;
            
            powerUpsContainer.appendChild(powerUpDiv);
        }
    }
    
    /**
     * 绘制调试信息
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    drawDebugInfo(ctx) {
        if (!this.gameScene.playerTank) {
            return;
        }
        
        const playerStatus = this.gameScene.playerTank.getPlayerStatus();
        const renderer = this.game.getRenderer();
        
        // 重置变换矩阵以便绘制UI
        ctx.save();
        renderer.resetTransform();
        
        const debugInfo = [
            `Position: (${Math.round(playerStatus.position.x)}, ${Math.round(playerStatus.position.y)})`,
            `Rotation: ${(playerStatus.rotation * 180 / Math.PI).toFixed(1)}°`,
            `Health: ${playerStatus.health}/${playerStatus.maxHealth}`,
            `Speed: ${Math.round(Math.sqrt(playerStatus.velocity?.x**2 + playerStatus.velocity?.y**2) || 0)}`,
            `Bullets: ${playerStatus.bulletCount}`,
            `Moving: ${playerStatus.isMoving}`,
            `Score: ${playerStatus.score}`,
            `Level: ${playerStatus.level}`,
            `Experience: ${playerStatus.experience}/${playerStatus.experienceToNextLevel}`
        ];
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, 100, 300, debugInfo.length * 20 + 10);
        
        ctx.fillStyle = '#00ff00';
        ctx.font = '14px monospace';
        ctx.textAlign = 'left';
        
        for (let i = 0; i < debugInfo.length; i++) {
            ctx.fillText(debugInfo[i], 15, 120 + i * 20);
        }
        
        ctx.restore();
    }
    
    /**
     * 获取活跃道具信息
     * @returns {Array} 活跃道具列表
     */
    getActivePowerUps() {
        if (!this.gameScene.playerTank) {
            return [];
        }
        
        const activePowerUps = [];
        for (const [type, powerUp] of this.gameScene.playerTank.powerUps) {
            activePowerUps.push({
                type: type,
                timeLeft: powerUp.duration
            });
        }
        
        return activePowerUps;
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
     * 生成初始敌方坦克
     */
    spawnInitialEnemies() {
        console.log('Starting to spawn initial enemies...');
        
        const enemyTypes = ['basic', 'fast', 'heavy'];
        const initialEnemyCount = 3;
        
        // 检查地图状态
        if (!this.gameScene.gameMap) {
            console.error('GameMap is not initialized!');
            return;
        }
        
        const mapInfo = this.gameScene.gameMap.getMapInfo();
        console.log('Map info:', mapInfo);
        
        for (let i = 0; i < initialEnemyCount; i++) {
            const spawnPoint = this.gameScene.gameMap.getRandomEnemySpawnPoint();
            console.log(`Attempting to spawn enemy ${i + 1} at:`, spawnPoint);
            
            if (spawnPoint) {
                const tankType = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
                const enemyTank = this.spawnEnemyTank(tankType, spawnPoint.x, spawnPoint.y);
                console.log(`Successfully spawned enemy tank ${i + 1}:`, {
                    type: tankType,
                    position: spawnPoint,
                    tankId: enemyTank.id,
                    visible: enemyTank.visible,
                    active: enemyTank.active,
                    destroyed: enemyTank.destroyed
                });
            } else {
                console.warn(`Failed to get spawn point for enemy ${i + 1}`);
            }
        }
        
        console.log(`Total enemies spawned: ${this.gameScene.enemyTanks.length}`);
        console.log(`Total game objects: ${this.gameScene.gameObjects.length}`);
        
        // 打印敌方坦克的详细信息
        this.gameScene.enemyTanks.forEach((tank, index) => {
            console.log(`Enemy tank ${index}:`, {
                id: tank.id,
                position: tank.position,
                visible: tank.visible,
                active: tank.active,
                destroyed: tank.destroyed,
                color: tank.color,
                hasTerrainTag: tank.hasTag('terrain')
            });
        });
    }
    
    /**
     * 生成敌方坦克
     * @param {string} tankType - 坦克类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    spawnEnemyTank(tankType, x, y) {
        const enemyTank = EnemyTank.createEnemyTank(tankType, x, y);
        
        // 设置AI事件监听器
        this.setupAIEventListenersForTank(enemyTank);
        
        // 添加到敌方坦克列表
        this.gameScene.enemyTanks.push(enemyTank);
        
        // 添加到游戏对象列表
        this.gameScene.gameObjects.push(enemyTank);
        
        console.log(`Enemy tank spawned: ${tankType} at (${x}, ${y})`);
        
        return enemyTank;
    }
    
    /**
     * 更新AI系统
     * @param {number} deltaTime - 时间增量
     */
    updateAISystem(deltaTime) {
        const aiSystem = this.gameScene.aiSystem;
        
        // 更新生成计时器
        aiSystem.spawnTimer += deltaTime;
        
        // 检查是否需要生成新敌人
        if (this.gameScene.enemyTanks.length < aiSystem.maxEnemies && 
            aiSystem.spawnTimer >= aiSystem.spawnInterval) {
            
            this.spawnRandomEnemy();
            aiSystem.spawnTimer = 0;
        }
        
        // 处理AI目标请求
        this.handleAITargetRequests();
        
        // 处理AI障碍检测请求
        this.handleAIObstacleRequests();
    }
    
    /**
     * 生成随机敌人
     */
    spawnRandomEnemy() {
        const spawnPoint = this.gameScene.gameMap.getRandomEnemySpawnPoint();
        if (!spawnPoint) {
            return;
        }
        
        // 根据当前波数选择坦克类型
        const wave = this.gameScene.aiSystem.currentWave;
        let tankType = 'basic';
        
        if (wave >= 3) {
            const types = ['basic', 'fast', 'heavy', 'sniper'];
            tankType = types[Math.floor(Math.random() * types.length)];
        } else if (wave >= 2) {
            const types = ['basic', 'fast', 'heavy'];
            tankType = types[Math.floor(Math.random() * types.length)];
        } else {
            const types = ['basic', 'fast'];
            tankType = types[Math.floor(Math.random() * types.length)];
        }
        
        this.spawnEnemyTank(tankType, spawnPoint.x, spawnPoint.y);
    }
    
    /**
     * 设置AI事件处理器
     */
    setupAIEventHandlers() {
        // 为每个敌方坦克设置事件监听器
        this.gameScene.enemyTanks.forEach(tank => {
            this.setupAIEventListenersForTank(tank);
        });
    }
    
    /**
     * 为坦克设置AI事件监听器
     * @param {EnemyTank} tank - 敌方坦克
     */
    setupAIEventListenersForTank(tank) {
        // 目标请求事件
        tank.addEventListener('requestTargets', (data) => {
            this.handleTargetRequest(data.detail, tank);
        });
        
        // 障碍检测请求事件
        tank.addEventListener('requestObstacleCheck', (data) => {
            this.handleObstacleRequest(data.detail, tank);
        });
    }
    
    /**
     * 处理目标请求
     * @param {Object} requestData - 请求数据
     * @param {EnemyTank} requester - 请求者
     */
    handleTargetRequest(requestData, requester) {
        const targets = [];
        
        // 添加玩家坦克作为目标
        if (this.gameScene.playerTank && !this.gameScene.playerTank.destroyed) {
            const distance = requester.distanceTo(this.gameScene.playerTank);
            if (distance <= requestData.range) {
                targets.push(this.gameScene.playerTank);
            }
        }
        
        // 将目标列表发送给请求者
        requester.setTargets(targets);
    }
    
    /**
     * 处理障碍检测请求
     * @param {Object} requestData - 请求数据
     * @param {EnemyTank} requester - 请求者
     */
    handleObstacleRequest(requestData, requester) {
        if (!this.gameScene.gameMap) {
            requester.setObstacleResult(false);
            return;
        }
        
        // 使用地图的射线检测
        const raycastResult = this.gameScene.gameMap.raycast(
            requestData.fromX,
            requestData.fromY,
            requestData.toX,
            requestData.toY,
            requester
        );
        
        requester.setObstacleResult(raycastResult.hit);
    }
    
    /**
     * 处理AI目标请求（批量处理）
     */
    handleAITargetRequests() {
        // 这个方法目前为空，因为我们在setupAIEventListenersForTank中处理单独的请求
        // 如果需要批量优化，可以在这里实现
    }
    
    /**
     * 处理AI障碍检测请求（批量处理）
     */
    handleAIObstacleRequests() {
        // 这个方法目前为空，因为我们在setupAIEventListenersForTank中处理单独的请求
        // 如果需要批量优化，可以在这里实现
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