import GameLoop from './GameLoop.js';
import SceneManager from './SceneManager.js';
import Renderer from './Renderer.js';

/**
 * 游戏引擎主类
 * 整合所有核心模块，提供统一的游戏接口
 */
class Game {
    constructor(canvasId) {
        // 获取画布元素
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas with id '${canvasId}' not found`);
        }
        
        // 初始化核心模块
        this.renderer = new Renderer(this.canvas);
        this.sceneManager = new SceneManager();
        this.gameLoop = new GameLoop();
        
        // 游戏状态
        this.isInitialized = false;
        this.isPaused = false;
        
        // 绑定事件处理函数
        this.handleUpdate = this.handleUpdate.bind(this);
        this.handleRender = this.handleRender.bind(this);
        this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
        this.handleResize = this.handleResize.bind(this);
        
        // 设置游戏循环回调
        this.gameLoop.setUpdateCallback(this.handleUpdate);
        this.gameLoop.setRenderCallback(this.handleRender);
        
        // 设置事件监听器
        this.setupEventListeners();
        
        console.log('Game engine initialized');
    }
    
    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 页面可见性变化处理
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        
        // 窗口大小变化处理
        window.addEventListener('resize', this.handleResize);
        
        // 阻止右键菜单
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // 阻止触摸滚动
        this.canvas.addEventListener('touchstart', (e) => e.preventDefault());
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault());
    }
    
    /**
     * 初始化游戏
     * @param {Object} config - 游戏配置
     */
    async init(config = {}) {
        if (this.isInitialized) {
            console.warn('Game already initialized');
            return;
        }
        
        try {
            // 应用配置
            this.applyConfig(config);
            
            // 初始化完成
            this.isInitialized = true;
            console.log('Game initialized successfully');
            
            // 触发初始化完成事件
            this.dispatchEvent('gameInitialized');
            
        } catch (error) {
            console.error('Failed to initialize game:', error);
            throw error;
        }
    }
    
    /**
     * 应用游戏配置
     * @param {Object} config - 配置对象
     */
    applyConfig(config) {
        // 渲染器配置
        if (config.renderer) {
            const { debugMode, showFPS, backgroundColor } = config.renderer;
            
            if (debugMode !== undefined) {
                this.renderer.setDebugMode(debugMode);
            }
            
            if (showFPS !== undefined) {
                this.renderer.setShowFPS(showFPS);
            }
            
            if (backgroundColor) {
                this.renderer.backgroundColor = backgroundColor;
            }
        }
        
        // 游戏循环配置
        if (config.gameLoop) {
            const { targetFPS } = config.gameLoop;
            
            if (targetFPS) {
                this.gameLoop.setTargetFPS(targetFPS);
            }
        }
    }
    
    /**
     * 启动游戏
     */
    start() {
        if (!this.isInitialized) {
            throw new Error('Game must be initialized before starting');
        }
        
        if (this.gameLoop.isRunning) {
            console.warn('Game is already running');
            return;
        }
        
        console.log('Starting game...');
        this.gameLoop.start();
        this.dispatchEvent('gameStarted');
    }
    
    /**
     * 停止游戏
     */
    stop() {
        if (!this.gameLoop.isRunning) {
            console.warn('Game is not running');
            return;
        }
        
        console.log('Stopping game...');
        this.gameLoop.stop();
        this.dispatchEvent('gameStopped');
    }
    
    /**
     * 暂停游戏
     */
    pause() {
        if (this.isPaused) {
            return;
        }
        
        this.isPaused = true;
        this.gameLoop.pause();
        this.sceneManager.pause();
        
        console.log('Game paused');
        this.dispatchEvent('gamePaused');
    }
    
    /**
     * 恢复游戏
     */
    resume() {
        if (!this.isPaused) {
            return;
        }
        
        this.isPaused = false;
        this.gameLoop.resume();
        this.sceneManager.resume();
        
        console.log('Game resumed');
        this.dispatchEvent('gameResumed');
    }
    
    /**
     * 处理更新
     * @param {number} deltaTime - 时间增量
     */
    handleUpdate(deltaTime) {
        if (this.isPaused) {
            return;
        }
        
        // 更新场景管理器
        this.sceneManager.update(deltaTime);
        
        // 触发更新事件
        this.dispatchEvent('gameUpdate', { deltaTime });
    }
    
    /**
     * 处理渲染
     */
    handleRender() {
        // 清空画布
        this.renderer.clear();
        
        // 应用摄像机变换
        this.renderer.applyCameraTransform();
        
        // 渲染当前场景
        this.sceneManager.render(this.renderer.ctx);
        
        // 重置变换矩阵
        this.renderer.resetTransform();
        
        // 绘制调试信息
        if (this.renderer.debugMode) {
            this.renderer.drawDebugInfo(this.gameLoop.getFPS());
        }
        
        // 触发渲染事件
        this.dispatchEvent('gameRender');
    }
    
    /**
     * 处理页面可见性变化
     */
    handleVisibilityChange() {
        if (document.hidden) {
            if (this.gameLoop.isRunning && !this.isPaused) {
                this.pause();
            }
        } else {
            if (this.isPaused) {
                this.resume();
            }
        }
    }
    
    /**
     * 处理窗口大小变化
     */
    handleResize() {
        // 延迟处理，避免频繁调用
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
            const rect = this.canvas.getBoundingClientRect();
            this.renderer.resize(rect.width, rect.height);
            this.dispatchEvent('gameResize', { width: rect.width, height: rect.height });
        }, 100);
    }
    
    /**
     * 注册场景
     * @param {string} name - 场景名称
     * @param {Object} scene - 场景对象
     */
    registerScene(name, scene) {
        this.sceneManager.registerScene(name, scene);
    }
    
    /**
     * 切换场景
     * @param {string} sceneName - 场景名称
     * @param {Object} data - 传递给场景的数据
     */
    async switchScene(sceneName, data = null) {
        await this.sceneManager.switchTo(sceneName, data);
    }
    
    /**
     * 获取当前场景
     * @returns {Object|null} 当前场景
     */
    getCurrentScene() {
        return this.sceneManager.getCurrentScene();
    }
    
    /**
     * 设置摄像机位置
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     */
    setCameraPosition(x, y) {
        this.renderer.setCameraPosition(x, y);
    }
    
    /**
     * 设置摄像机缩放
     * @param {number} zoom - 缩放倍数
     */
    setCameraZoom(zoom) {
        this.renderer.setCameraZoom(zoom);
    }
    
    /**
     * 获取渲染器
     * @returns {Renderer} 渲染器实例
     */
    getRenderer() {
        return this.renderer;
    }
    
    /**
     * 获取游戏循环
     * @returns {GameLoop} 游戏循环实例
     */
    getGameLoop() {
        return this.gameLoop;
    }
    
    /**
     * 获取场景管理器
     * @returns {SceneManager} 场景管理器实例
     */
    getSceneManager() {
        return this.sceneManager;
    }
    
    /**
     * 获取FPS
     * @returns {number} 当前FPS
     */
    getFPS() {
        return this.gameLoop.getFPS();
    }
    
    /**
     * 获取渲染统计
     * @returns {Object} 渲染统计信息
     */
    getRenderStats() {
        return this.renderer.getRenderStats();
    }
    
    /**
     * 触发自定义事件
     * @param {string} eventName - 事件名称
     * @param {Object} data - 事件数据
     */
    dispatchEvent(eventName, data = null) {
        const event = new CustomEvent(eventName, {
            detail: {
                game: this,
                timestamp: Date.now(),
                ...data
            }
        });
        
        window.dispatchEvent(event);
    }
    
    /**
     * 清理游戏资源
     */
    cleanup() {
        // 停止游戏循环
        this.stop();
        
        // 清理场景管理器
        this.sceneManager.cleanup();
        
        // 移除事件监听器
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        window.removeEventListener('resize', this.handleResize);
        
        // 清理定时器
        if (this.resizeTimeout) {
            clearTimeout(this.resizeTimeout);
        }
        
        console.log('Game cleaned up');
        this.dispatchEvent('gameCleanup');
    }
}

export default Game;