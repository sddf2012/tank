/**
 * 场景管理器类
 * 负责管理不同的游戏场景（菜单、游戏、暂停等）
 */
class SceneManager {
    constructor() {
        this.scenes = new Map();
        this.currentScene = null;
        this.previousScene = null;
        this.transitionDuration = 300; // 场景切换动画时长（毫秒）
        this.isTransitioning = false;
    }
    
    /**
     * 注册场景
     * @param {string} name - 场景名称
     * @param {Object} scene - 场景对象，需要包含 update, render, enter, exit 方法
     */
    registerScene(name, scene) {
        if (!scene || typeof scene !== 'object') {
            throw new Error(`Scene ${name} must be an object`);
        }
        
        // 验证场景必需的方法
        const requiredMethods = ['update', 'render', 'enter', 'exit'];
        for (const method of requiredMethods) {
            if (typeof scene[method] !== 'function') {
                console.warn(`Scene ${name} is missing method: ${method}`);
                // 提供默认的空方法
                scene[method] = () => {};
            }
        }
        
        scene.name = name;
        this.scenes.set(name, scene);
        console.log(`Scene registered: ${name}`);
    }
    
    /**
     * 切换到指定场景
     * @param {string} sceneName - 目标场景名称
     * @param {Object} data - 传递给新场景的数据
     * @returns {Promise} 场景切换完成的Promise
     */
    async switchTo(sceneName, data = null) {
        if (this.isTransitioning) {
            console.warn('Scene transition already in progress');
            return;
        }
        
        if (!this.scenes.has(sceneName)) {
            throw new Error(`Scene not found: ${sceneName}`);
        }
        
        const newScene = this.scenes.get(sceneName);
        
        if (this.currentScene === newScene) {
            console.warn(`Already in scene: ${sceneName}`);
            return;
        }
        
        this.isTransitioning = true;
        
        try {
            // 退出当前场景
            if (this.currentScene) {
                console.log(`Exiting scene: ${this.currentScene.name}`);
                await this.currentScene.exit();
                this.previousScene = this.currentScene;
            }
            
            // 进入新场景
            console.log(`Entering scene: ${sceneName}`);
            this.currentScene = newScene;
            await this.currentScene.enter(data);
            
            // 触发场景切换事件
            this.dispatchSceneChangeEvent(sceneName, this.previousScene?.name);
            
        } catch (error) {
            console.error(`Error during scene transition to ${sceneName}:`, error);
            throw error;
        } finally {
            this.isTransitioning = false;
        }
    }
    
    /**
     * 返回上一个场景
     * @param {Object} data - 传递给上一个场景的数据
     * @returns {Promise} 场景切换完成的Promise
     */
    async goBack(data = null) {
        if (!this.previousScene) {
            console.warn('No previous scene to return to');
            return;
        }
        
        await this.switchTo(this.previousScene.name, data);
    }
    
    /**
     * 获取当前场景
     * @returns {Object|null} 当前场景对象
     */
    getCurrentScene() {
        return this.currentScene;
    }
    
    /**
     * 获取当前场景名称
     * @returns {string|null} 当前场景名称
     */
    getCurrentSceneName() {
        return this.currentScene?.name || null;
    }
    
    /**
     * 获取上一个场景
     * @returns {Object|null} 上一个场景对象
     */
    getPreviousScene() {
        return this.previousScene;
    }
    
    /**
     * 检查场景是否存在
     * @param {string} sceneName - 场景名称
     * @returns {boolean} 场景是否存在
     */
    hasScene(sceneName) {
        return this.scenes.has(sceneName);
    }
    
    /**
     * 获取所有注册的场景名称
     * @returns {Array<string>} 场景名称数组
     */
    getSceneNames() {
        return Array.from(this.scenes.keys());
    }
    
    /**
     * 更新当前场景
     * @param {number} deltaTime - 时间增量（秒）
     */
    update(deltaTime) {
        if (this.currentScene && !this.isTransitioning) {
            this.currentScene.update(deltaTime);
        }
    }
    
    /**
     * 渲染当前场景
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    render(ctx) {
        if (this.currentScene && !this.isTransitioning) {
            this.currentScene.render(ctx);
        }
    }
    
    /**
     * 注销场景
     * @param {string} sceneName - 要注销的场景名称
     */
    unregisterScene(sceneName) {
        if (this.currentScene?.name === sceneName) {
            console.warn(`Cannot unregister current scene: ${sceneName}`);
            return;
        }
        
        if (this.scenes.has(sceneName)) {
            this.scenes.delete(sceneName);
            console.log(`Scene unregistered: ${sceneName}`);
        }
    }
    
    /**
     * 暂停当前场景
     */
    pause() {
        if (this.currentScene && typeof this.currentScene.pause === 'function') {
            this.currentScene.pause();
        }
    }
    
    /**
     * 恢复当前场景
     */
    resume() {
        if (this.currentScene && typeof this.currentScene.resume === 'function') {
            this.currentScene.resume();
        }
    }
    
    /**
     * 触发场景切换事件
     * @param {string} newSceneName - 新场景名称
     * @param {string} oldSceneName - 旧场景名称
     */
    dispatchSceneChangeEvent(newSceneName, oldSceneName) {
        const event = new CustomEvent('scenechange', {
            detail: {
                newScene: newSceneName,
                oldScene: oldSceneName,
                timestamp: Date.now()
            }
        });
        
        window.dispatchEvent(event);
    }
    
    /**
     * 清理所有场景
     */
    cleanup() {
        // 退出当前场景
        if (this.currentScene) {
            this.currentScene.exit();
        }
        
        // 清理所有场景
        for (const [name, scene] of this.scenes) {
            if (typeof scene.cleanup === 'function') {
                scene.cleanup();
            }
        }
        
        this.scenes.clear();
        this.currentScene = null;
        this.previousScene = null;
        this.isTransitioning = false;
        
        console.log('SceneManager cleaned up');
    }
}

export default SceneManager;