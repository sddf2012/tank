/**
 * 游戏主循环类
 * 负责控制游戏的更新和渲染循环
 */
class GameLoop {
    constructor() {
        this.isRunning = false;
        this.lastTime = 0;
        this.deltaTime = 0;
        this.targetFPS = 60;
        this.frameTime = 1000 / this.targetFPS;
        this.accumulator = 0;
        
        // 性能监控
        this.frameCount = 0;
        this.fpsUpdateTime = 0;
        this.currentFPS = 0;
        
        // 回调函数
        this.updateCallback = null;
        this.renderCallback = null;
        
        // 绑定方法
        this.gameLoop = this.gameLoop.bind(this);
    }
    
    /**
     * 设置更新回调函数
     * @param {Function} callback - 更新函数，接收deltaTime参数
     */
    setUpdateCallback(callback) {
        this.updateCallback = callback;
    }
    
    /**
     * 设置渲染回调函数
     * @param {Function} callback - 渲染函数
     */
    setRenderCallback(callback) {
        this.renderCallback = callback;
    }
    
    /**
     * 启动游戏循环
     */
    start() {
        if (this.isRunning) {
            console.warn('GameLoop is already running');
            return;
        }
        
        this.isRunning = true;
        this.lastTime = performance.now();
        this.accumulator = 0;
        
        console.log('GameLoop started');
        requestAnimationFrame(this.gameLoop);
    }
    
    /**
     * 停止游戏循环
     */
    stop() {
        this.isRunning = false;
        console.log('GameLoop stopped');
    }
    
    /**
     * 暂停游戏循环
     */
    pause() {
        this.isRunning = false;
        console.log('GameLoop paused');
    }
    
    /**
     * 恢复游戏循环
     */
    resume() {
        if (this.isRunning) {
            return;
        }
        
        this.isRunning = true;
        this.lastTime = performance.now();
        console.log('GameLoop resumed');
        requestAnimationFrame(this.gameLoop);
    }
    
    /**
     * 主游戏循环
     * @param {number} currentTime - 当前时间戳
     */
    gameLoop(currentTime) {
        if (!this.isRunning) {
            return;
        }
        
        // 计算时间差
        this.deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        // 防止螺旋死亡（spiral of death）
        if (this.deltaTime > 250) {
            this.deltaTime = this.frameTime;
        }
        
        this.accumulator += this.deltaTime;
        
        // 固定时间步长更新
        while (this.accumulator >= this.frameTime) {
            if (this.updateCallback) {
                this.updateCallback(this.frameTime / 1000); // 转换为秒
            }
            this.accumulator -= this.frameTime;
        }
        
        // 渲染
        if (this.renderCallback) {
            this.renderCallback();
        }
        
        // 更新FPS统计
        this.updateFPS(currentTime);
        
        // 继续循环
        requestAnimationFrame(this.gameLoop);
    }
    
    /**
     * 更新FPS统计
     * @param {number} currentTime - 当前时间戳
     */
    updateFPS(currentTime) {
        this.frameCount++;
        
        if (currentTime >= this.fpsUpdateTime + 1000) {
            this.currentFPS = this.frameCount;
            this.frameCount = 0;
            this.fpsUpdateTime = currentTime;
        }
    }
    
    /**
     * 获取当前FPS
     * @returns {number} 当前FPS值
     */
    getFPS() {
        return this.currentFPS;
    }
    
    /**
     * 获取增量时间（以秒为单位）
     * @returns {number} 增量时间
     */
    getDeltaTime() {
        return this.frameTime / 1000;
    }
    
    /**
     * 设置目标FPS
     * @param {number} fps - 目标帧率
     */
    setTargetFPS(fps) {
        this.targetFPS = Math.max(1, Math.min(120, fps));
        this.frameTime = 1000 / this.targetFPS;
    }
    
    /**
     * 获取目标FPS
     * @returns {number} 目标帧率
     */
    getTargetFPS() {
        return this.targetFPS;
    }
}

export default GameLoop;