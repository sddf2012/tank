import PowerUp from '../entities/PowerUp.js';

/**
 * 道具管理系统
 * 负责道具的生成、分布、管理和清理
 */
class PowerUpManager {
    constructor(gameMap) {
        this.gameMap = gameMap;
        this.powerUps = [];
        
        // 生成设置
        this.spawnTimer = 0;
        this.spawnInterval = 8.0; // 8秒生成一个道具
        this.maxPowerUps = 5; // 最大同时存在的道具数
        this.minSpawnDistance = 100; // 道具间最小距离
        
        // 道具概率配置
        this.spawnProbabilities = {
            common: 0.6,   // 常见道具 60%
            uncommon: 0.3, // 不常见道具 30%
            rare: 0.1      // 稀有道具 10%
        };
        
        // 道具分类
        this.powerUpCategories = {
            common: ['health', 'speed', 'fireRate'],
            uncommon: ['armor', 'damage', 'piercing'],
            rare: ['shield', 'multiShot', 'explosive']
        };
        
        // 特殊生成条件
        this.emergencyHealthThreshold = 0.3; // 生命值低于30%时增加生命道具概率
        
        console.log('PowerUpManager initialized');
    }
    
    /**
     * 更新道具管理系统
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        // 更新生成计时器
        this.spawnTimer += deltaTime;
        
        // 检查是否需要生成新道具
        if (this.shouldSpawnPowerUp()) {
            this.spawnRandomPowerUp();
            this.spawnTimer = 0;
        }
        
        // 更新所有道具
        for (const powerUp of this.powerUps) {
            if (powerUp && powerUp.active && !powerUp.destroyed) {
                powerUp.update(deltaTime);
            }
        }
        
        // 清理已销毁的道具
        this.cleanup();
    }
    
    /**
     * 检查是否应该生成道具
     * @returns {boolean} 是否应该生成
     */
    shouldSpawnPowerUp() {
        // 检查生成间隔
        if (this.spawnTimer < this.spawnInterval) {
            return false;
        }
        
        // 检查道具数量限制
        if (this.powerUps.length >= this.maxPowerUps) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 生成随机道具
     */
    spawnRandomPowerUp() {
        const spawnPoint = this.findValidSpawnPoint();
        if (!spawnPoint) {
            console.log('No valid spawn point found for power-up');
            return null;
        }
        
        const powerUpType = this.selectPowerUpType();
        const powerUp = PowerUp.createPowerUp(powerUpType, spawnPoint.x, spawnPoint.y);
        
        // 设置事件监听
        this.setupPowerUpEvents(powerUp);
        
        // 添加到管理列表
        this.powerUps.push(powerUp);
        
        console.log(`PowerUp spawned: ${powerUpType} at (${spawnPoint.x}, ${spawnPoint.y})`);
        return powerUp;
    }
    
    /**
     * 寻找有效的道具生成点
     * @returns {Object|null} 生成点坐标
     */
    findValidSpawnPoint() {
        const maxAttempts = 20;
        let attempts = 0;
        
        while (attempts < maxAttempts) {
            let spawnPoint;
            
            // 优先使用预定义的道具生成点
            if (this.gameMap && this.gameMap.powerUpSpawnPoints.length > 0) {
                const randomIndex = Math.floor(Math.random() * this.gameMap.powerUpSpawnPoints.length);
                spawnPoint = this.gameMap.powerUpSpawnPoints[randomIndex];
            } else {
                // 随机选择地图上的空地
                spawnPoint = this.gameMap?.getRandomPowerUpSpawnPoint();
            }
            
            if (!spawnPoint) {
                attempts++;
                continue;
            }
            
            // 检查位置是否有效
            if (this.isValidSpawnPoint(spawnPoint)) {
                return spawnPoint;
            }
            
            attempts++;
        }
        
        return null;
    }
    
    /**
     * 检查生成点是否有效
     * @param {Object} point - 生成点坐标
     * @returns {boolean} 是否有效
     */
    isValidSpawnPoint(point) {
        if (!point) {
            return false;
        }
        
        // 检查是否与现有道具距离太近
        for (const existingPowerUp of this.powerUps) {
            if (existingPowerUp.destroyed) continue;
            
            const distance = Math.sqrt(
                Math.pow(point.x - existingPowerUp.position.x, 2) +
                Math.pow(point.y - existingPowerUp.position.y, 2)
            );
            
            if (distance < this.minSpawnDistance) {
                return false;
            }
        }
        
        // 检查地图位置是否可通行
        if (this.gameMap && !this.gameMap.canMoveTo(point.x, point.y, null)) {
            return false;
        }
        
        return true;
    }
    
    /**
     * 选择道具类型
     * @returns {string} 道具类型
     */
    selectPowerUpType() {
        const rand = Math.random();
        let category;
        
        // 根据概率选择道具类别
        if (rand < this.spawnProbabilities.rare) {
            category = 'rare';
        } else if (rand < this.spawnProbabilities.rare + this.spawnProbabilities.uncommon) {
            category = 'uncommon';
        } else {
            category = 'common';
        }
        
        // 特殊条件调整
        category = this.adjustCategoryByConditions(category);
        
        // 从类别中随机选择具体类型
        const availableTypes = this.powerUpCategories[category];
        return availableTypes[Math.floor(Math.random() * availableTypes.length)];
    }
    
    /**
     * 根据游戏条件调整道具类别
     * @param {string} originalCategory - 原始类别
     * @returns {string} 调整后的类别
     */
    adjustCategoryByConditions(originalCategory) {
        // 这里可以根据玩家状态、游戏难度等调整道具生成
        // 例如：玩家生命值低时增加生命道具概率
        
        return originalCategory;
    }
    
    /**
     * 设置道具事件监听
     * @param {PowerUp} powerUp - 道具对象
     */
    setupPowerUpEvents(powerUp) {
        // 监听道具被收集事件
        powerUp.addEventListener('collected', (event) => {
            this.onPowerUpCollected(event.detail);
        });
        
        // 监听特效创建事件
        powerUp.addEventListener('createEffect', (event) => {
            this.onCreateEffect(event.detail);
        });
    }
    
    /**
     * 道具被收集时的处理
     * @param {Object} eventData - 事件数据
     */
    onPowerUpCollected(eventData) {
        console.log(`PowerUp collected: ${eventData.powerUpType} by ${eventData.collector.constructor.name}`);
        
        // 触发管理器的收集事件
        this.dispatchEvent?.('powerUpCollected', eventData);
    }
    
    /**
     * 创建特效时的处理
     * @param {Object} effectData - 特效数据
     */
    onCreateEffect(effectData) {
        // 通知游戏创建特效
        this.dispatchEvent?.('createEffect', effectData);
    }
    
    /**
     * 手动生成特定类型的道具
     * @param {string} type - 道具类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {PowerUp|null} 生成的道具
     */
    spawnPowerUp(type, x, y) {
        if (this.powerUps.length >= this.maxPowerUps) {
            console.log('Cannot spawn power-up: maximum limit reached');
            return null;
        }
        
        const powerUp = PowerUp.createPowerUp(type, x, y);
        this.setupPowerUpEvents(powerUp);
        this.powerUps.push(powerUp);
        
        console.log(`Manual PowerUp spawned: ${type} at (${x}, ${y})`);
        return powerUp;
    }
    
    /**
     * 获取所有活跃的道具
     * @returns {Array} 道具列表
     */
    getActivePowerUps() {
        return this.powerUps.filter(powerUp => !powerUp.destroyed && powerUp.active);
    }
    
    /**
     * 检查道具收集
     * @param {GameObject} collector - 收集者
     */
    checkCollection(collector) {
        if (!collector || collector.destroyed) {
            return;
        }
        
        for (const powerUp of this.powerUps) {
            if (powerUp.destroyed || powerUp.collected) {
                continue;
            }
            
            // 检查碰撞
            const distance = Math.sqrt(
                Math.pow(collector.position.x - powerUp.position.x, 2) +
                Math.pow(collector.position.y - powerUp.position.y, 2)
            );
            
            const collectionDistance = (collector.collider?.radius || 20) + (powerUp.collider?.radius || 15);
            
            if (distance <= collectionDistance) {
                powerUp.collect(collector);
            }
        }
    }
    
    /**
     * 清理已销毁的道具
     */
    cleanup() {
        this.powerUps = this.powerUps.filter(powerUp => !powerUp.destroyed);
    }
    
    /**
     * 清除所有道具
     */
    clearAll() {
        for (const powerUp of this.powerUps) {
            powerUp.destroy();
        }
        this.powerUps = [];
        
        console.log('All power-ups cleared');
    }
    
    /**
     * 设置生成参数
     * @param {Object} config - 配置对象
     */
    setSpawnConfig(config) {
        if (config.spawnInterval !== undefined) {
            this.spawnInterval = config.spawnInterval;
        }
        
        if (config.maxPowerUps !== undefined) {
            this.maxPowerUps = config.maxPowerUps;
        }
        
        if (config.spawnProbabilities) {
            Object.assign(this.spawnProbabilities, config.spawnProbabilities);
        }
        
        console.log('PowerUp spawn config updated:', config);
    }
    
    /**
     * 获取管理器状态
     * @returns {Object} 状态信息
     */
    getStatus() {
        return {
            activePowerUps: this.getActivePowerUps().length,
            maxPowerUps: this.maxPowerUps,
            spawnTimer: this.spawnTimer,
            spawnInterval: this.spawnInterval,
            nextSpawnIn: Math.max(0, this.spawnInterval - this.spawnTimer)
        };
    }
    
    /**
     * 渲染所有道具
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    render(ctx) {
        for (const powerUp of this.powerUps) {
            if (powerUp && powerUp.visible && !powerUp.destroyed) {
                powerUp.render(ctx);
            }
        }
    }
    
    /**
     * 事件分发（如果需要的话）
     * @param {string} eventType - 事件类型
     * @param {Object} eventData - 事件数据
     */
    dispatchEvent(eventType, eventData) {
        // 这个方法可以用来向游戏系统发送事件
        // 具体实现取决于游戏的事件系统
        console.log(`PowerUpManager event: ${eventType}`, eventData);
    }
}

export default PowerUpManager;