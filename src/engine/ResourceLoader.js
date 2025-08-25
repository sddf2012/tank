/**
 * 资源加载管理器
 * 统一管理游戏中的图像和音频资源加载
 */
class ResourceLoader {
    constructor() {
        this.imageCache = new Map();
        this.audioCache = new Map();
        this.loadingPromises = new Map();
        
        // 加载状态
        this.totalResources = 0;
        this.loadedResources = 0;
        this.failedResources = 0;
        
        // 事件回调
        this.onProgress = null;
        this.onComplete = null;
        this.onError = null;
        
        console.log('ResourceLoader initialized');
    }
    
    /**
     * 加载图像资源
     * @param {string} name - 资源名称
     * @param {string} path - 图像路径
     * @returns {Promise<HTMLImageElement>} 图像元素
     */
    loadImage(name, path) {
        // 检查缓存
        if (this.imageCache.has(name)) {
            return Promise.resolve(this.imageCache.get(name));
        }
        
        // 检查是否正在加载
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        const promise = new Promise((resolve, reject) => {
            const img = new Image();
            
            img.onload = () => {
                this.imageCache.set(name, img);
                this.loadingPromises.delete(name);
                this.loadedResources++;
                
                console.log(`Image loaded: ${name}`);
                this.updateProgress();
                
                resolve(img);
            };
            
            img.onerror = () => {
                this.loadingPromises.delete(name);
                this.failedResources++;
                
                console.warn(`Failed to load image: ${name} from ${path}`);
                
                // 创建占位图像
                const placeholder = this.createPlaceholderImage(name);
                this.imageCache.set(name, placeholder);
                
                this.updateProgress();
                resolve(placeholder);
            };
            
            img.src = path;
        });
        
        this.loadingPromises.set(name, promise);
        this.totalResources++;
        
        return promise;
    }
    
    /**
     * 加载音频资源
     * @param {string} name - 资源名称
     * @param {string} path - 音频路径
     * @returns {Promise<HTMLAudioElement>} 音频元素
     */
    loadAudio(name, path) {
        // 检查缓存
        if (this.audioCache.has(name)) {
            return Promise.resolve(this.audioCache.get(name));
        }
        
        // 检查是否正在加载
        if (this.loadingPromises.has(name)) {
            return this.loadingPromises.get(name);
        }
        
        const promise = new Promise((resolve, reject) => {
            const audio = new Audio();
            
            audio.oncanplaythrough = () => {
                this.audioCache.set(name, audio);
                this.loadingPromises.delete(name);
                this.loadedResources++;
                
                console.log(`Audio loaded: ${name}`);
                this.updateProgress();
                
                resolve(audio);
            };
            
            audio.onerror = () => {
                this.loadingPromises.delete(name);
                this.failedResources++;
                
                console.warn(`Failed to load audio: ${name} from ${path}`);
                
                // 创建占位音频
                const placeholder = this.createPlaceholderAudio();
                this.audioCache.set(name, placeholder);
                
                this.updateProgress();
                resolve(placeholder);
            };
            
            audio.src = path;
            audio.load();
        });
        
        this.loadingPromises.set(name, promise);
        this.totalResources++;
        
        return promise;
    }
    
    /**
     * 批量加载图像资源
     * @param {Object} imageMap - 图像资源映射 {name: path}
     * @returns {Promise<void>} 加载完成的Promise
     */
    async loadImages(imageMap) {
        const promises = [];
        
        for (const [name, path] of Object.entries(imageMap)) {
            promises.push(this.loadImage(name, path));
        }
        
        return Promise.allSettled(promises);
    }
    
    /**
     * 批量加载音频资源
     * @param {Object} audioMap - 音频资源映射 {name: path}
     * @returns {Promise<void>} 加载完成的Promise
     */
    async loadAudios(audioMap) {
        const promises = [];
        
        for (const [name, path] of Object.entries(audioMap)) {
            promises.push(this.loadAudio(name, path));
        }
        
        return Promise.allSettled(promises);
    }
    
    /**
     * 从配置文件加载资源
     * @param {string} manifestPath - 配置文件路径
     * @returns {Promise<void>} 加载完成的Promise
     */
    async loadFromManifest(manifestPath) {
        try {
            const response = await fetch(manifestPath);
            const manifest = await response.json();
            
            const promises = [];
            
            // 加载图像资源
            if (manifest.images) {
                for (const [category, items] of Object.entries(manifest.images)) {
                    for (const [name, config] of Object.entries(items)) {
                        const path = `assets/images/${config.file}`;
                        promises.push(this.loadImage(name, path));
                    }
                }
            }
            
            // 加载音频资源
            if (manifest.audio) {
                const audioCategories = ['music', 'effects'];
                for (const category of audioCategories) {
                    if (manifest.audio[category]) {
                        for (const [name, config] of Object.entries(manifest.audio[category])) {
                            const path = `assets/audio/${config.file}`;
                            promises.push(this.loadAudio(name, path));
                        }
                    }
                }
            }
            
            return Promise.allSettled(promises);
            
        } catch (error) {
            console.error('Failed to load manifest:', error);
            throw error;
        }
    }
    
    /**
     * 获取图像资源
     * @param {string} name - 资源名称
     * @returns {HTMLImageElement|null} 图像元素
     */
    getImage(name) {
        return this.imageCache.get(name) || null;
    }
    
    /**
     * 获取音频资源
     * @param {string} name - 资源名称
     * @returns {HTMLAudioElement|null} 音频元素
     */
    getAudio(name) {
        return this.audioCache.get(name) || null;
    }
    
    /**
     * 创建占位图像
     * @param {string} name - 资源名称
     * @returns {HTMLImageElement} 占位图像
     */
    createPlaceholderImage(name) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // 根据资源名称设置尺寸和颜色
        const size = this.getPlaceholderSize(name);
        canvas.width = size.width;
        canvas.height = size.height;
        
        // 绘制占位图形
        const color = this.getPlaceholderColor(name);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 添加文字标识
        ctx.fillStyle = '#000000';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const text = name.substring(0, 8);
        ctx.fillText(text, canvas.width / 2, canvas.height / 2);
        
        // 创建图像元素
        const img = new Image();
        img.src = canvas.toDataURL();
        
        return img;
    }
    
    /**
     * 创建占位音频
     * @returns {HTMLAudioElement} 占位音频
     */
    createPlaceholderAudio() {
        const audio = new Audio();
        
        // 创建静音的音频数据
        audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
        
        return audio;
    }
    
    /**
     * 获取占位图像尺寸
     * @param {string} name - 资源名称
     * @returns {Object} 尺寸信息
     */
    getPlaceholderSize(name) {
        const sizeMap = {
            'tank': { width: 32, height: 32 },
            'terrain': { width: 20, height: 20 },
            'powerup': { width: 16, height: 16 },
            'bullet': { width: 8, height: 8 },
            'ui': { width: 24, height: 24 }
        };
        
        for (const [key, size] of Object.entries(sizeMap)) {
            if (name.toLowerCase().includes(key)) {
                return size;
            }
        }
        
        return { width: 32, height: 32 }; // 默认尺寸
    }
    
    /**
     * 获取占位图像颜色
     * @param {string} name - 资源名称
     * @returns {string} 颜色值
     */
    getPlaceholderColor(name) {
        const colorMap = {
            'player': '#4CAF50',
            'enemy': '#F44336',
            'brick': '#8B4513',
            'steel': '#C0C0C0',
            'grass': '#228B22',
            'water': '#4169E1',
            'health': '#FF4444',
            'armor': '#888888',
            'speed': '#44FF44',
            'bullet': '#FFD700'
        };
        
        for (const [key, color] of Object.entries(colorMap)) {
            if (name.toLowerCase().includes(key)) {
                return color;
            }
        }
        
        return '#CCCCCC'; // 默认颜色
    }
    
    /**
     * 更新加载进度
     */
    updateProgress() {
        const progress = {
            loaded: this.loadedResources,
            failed: this.failedResources,
            total: this.totalResources,
            percentage: this.totalResources > 0 ? 
                (this.loadedResources + this.failedResources) / this.totalResources * 100 : 0
        };
        
        if (this.onProgress) {
            this.onProgress(progress);
        }
        
        // 检查是否全部加载完成
        if (progress.percentage >= 100) {
            if (this.onComplete) {
                this.onComplete({
                    total: this.totalResources,
                    loaded: this.loadedResources,
                    failed: this.failedResources
                });
            }
        }
    }
    
    /**
     * 设置进度回调
     * @param {Function} callback - 进度回调函数
     */
    setProgressCallback(callback) {
        this.onProgress = callback;
    }
    
    /**
     * 设置完成回调
     * @param {Function} callback - 完成回调函数
     */
    setCompleteCallback(callback) {
        this.onComplete = callback;
    }
    
    /**
     * 设置错误回调
     * @param {Function} callback - 错误回调函数
     */
    setErrorCallback(callback) {
        this.onError = callback;
    }
    
    /**
     * 获取加载统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return {
            totalResources: this.totalResources,
            loadedResources: this.loadedResources,
            failedResources: this.failedResources,
            imagesInCache: this.imageCache.size,
            audiosInCache: this.audioCache.size,
            percentage: this.totalResources > 0 ? 
                (this.loadedResources + this.failedResources) / this.totalResources * 100 : 0
        };
    }
    
    /**
     * 清理资源缓存
     */
    clear() {
        this.imageCache.clear();
        this.audioCache.clear();
        this.loadingPromises.clear();
        
        this.totalResources = 0;
        this.loadedResources = 0;
        this.failedResources = 0;
        
        console.log('ResourceLoader cache cleared');
    }
    
    /**
     * 预加载核心资源
     * @returns {Promise<void>} 加载完成的Promise
     */
    async preloadCoreAssets() {
        console.log('Preloading core game assets...');
        
        // 核心图像资源
        const coreImages = {
            'playerTank': 'assets/images/player-tank.png',
            'enemyTankBasic': 'assets/images/enemy-tank-basic.png',
            'brickWall': 'assets/images/brick-wall.png',
            'steelWall': 'assets/images/steel-wall.png',
            'bullet': 'assets/images/bullet.png',
            'healthPowerUp': 'assets/images/powerup-health.png'
        };
        
        // 核心音频资源
        const coreAudios = {
            'tankShoot': 'assets/audio/tank-shoot.wav',
            'bulletHit': 'assets/audio/bullet-hit.wav',
            'explosion': 'assets/audio/explosion.wav'
        };
        
        const promises = [
            this.loadImages(coreImages),
            this.loadAudios(coreAudios)
        ];
        
        return Promise.allSettled(promises);
    }
}

export default ResourceLoader;