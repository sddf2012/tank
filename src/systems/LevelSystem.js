/**
 * 关卡系统
 * 负责关卡数据管理、加载、进度追踪和关卡切换
 */
class LevelSystem {
    constructor() {
        // 关卡数据
        this.levels = new Map();
        this.currentLevel = 1;
        this.maxUnlockedLevel = 1;
        
        // 关卡状态
        this.levelInProgress = false;
        this.levelCompleted = false;
        this.levelFailed = false;
        
        // 关卡目标
        this.levelObjectives = {
            enemiesRemaining: 0,
            timeLimit: 0,
            playerLives: 3,
            baseHealthRequired: true,
            collectiblesRequired: 0
        };
        
        // 关卡统计
        this.levelStats = {
            startTime: 0,
            endTime: 0,
            duration: 0,
            enemiesKilled: 0,
            totalEnemies: 0,
            bulletsUsed: 0,
            accuracy: 0,
            powerUpsCollected: 0,
            damageReceived: 0,
            livesLost: 0
        };
        
        // 关卡奖励
        this.levelRewards = {
            baseScore: 0,
            timeBonus: 0,
            accuracyBonus: 0,
            livesBonus: 0,
            perfectBonus: 0,
            totalScore: 0
        };
        
        // 关卡配置
        this.levelConfig = {
            difficultyScaling: 1.2, // 每关难度增加20%
            maxDifficulty: 5.0,
            timeBasedScoring: true,
            accuracyBasedScoring: true
        };
        
        // 生成默认关卡
        this.generateDefaultLevels();
        
        console.log('LevelSystem initialized');
    }
    
    /**
     * 生成默认关卡数据
     */
    generateDefaultLevels() {
        // 关卡1-10的基础配置
        for (let i = 1; i <= 10; i++) {
            const level = this.createLevelData(i);
            this.levels.set(i, level);
        }
        
        console.log(`Generated ${this.levels.size} default levels`);
    }
    
    /**
     * 创建关卡数据
     * @param {number} levelNumber - 关卡编号
     * @returns {Object} 关卡数据
     */
    createLevelData(levelNumber) {
        const difficulty = Math.min(
            1 + (levelNumber - 1) * (this.levelConfig.difficultyScaling - 1) / 9,
            this.levelConfig.maxDifficulty
        );
        
        return {
            number: levelNumber,
            name: `第${levelNumber}关`,
            description: this.getLevelDescription(levelNumber),
            difficulty: difficulty,
            
            // 地图配置
            mapData: this.generateLevelMap(levelNumber),
            
            // 敌人配置
            enemies: {
                totalCount: Math.min(3 + Math.floor(levelNumber * 1.5), 15),
                types: this.getEnemyTypesForLevel(levelNumber),
                spawnDelay: Math.max(2.0 - levelNumber * 0.1, 0.5),
                maxSimultaneous: Math.min(2 + Math.floor(levelNumber / 3), 6)
            },
            
            // 目标配置
            objectives: {
                destroyAllEnemies: true,
                protectBase: true,
                surviveTime: levelNumber > 5 ? 300 : 0, // 第6关开始有时间限制
                collectPowerUps: Math.floor(levelNumber / 3)
            },
            
            // 道具配置
            powerUps: {
                spawnRate: Math.max(1.0 - levelNumber * 0.05, 0.3),
                maxCount: Math.min(2 + Math.floor(levelNumber / 2), 8),
                allowedTypes: this.getPowerUpTypesForLevel(levelNumber)
            },
            
            // 时间限制
            timeLimit: levelNumber > 7 ? 240 - levelNumber * 5 : 0, // 第8关开始有时间限制
            
            // 奖励配置
            rewards: {
                baseScore: 1000 + levelNumber * 500,
                bonusMultiplier: 1.0 + levelNumber * 0.1,
                unlockNextLevel: levelNumber < 10
            },
            
            // 特殊规则
            specialRules: this.getSpecialRulesForLevel(levelNumber)
        };
    }
    
    /**
     * 获取关卡描述
     * @param {number} levelNumber - 关卡编号
     * @returns {string} 关卡描述
     */
    getLevelDescription(levelNumber) {
        const descriptions = {
            1: '欢迎来到坦克世界！消灭所有敌方坦克保护基地。',
            2: '敌人变得更加狡猾，小心他们的包围战术！',
            3: '重型坦克加入战斗，需要更多子弹才能摧毁。',
            4: '快速坦克出现，它们移动迅速但装甲薄弱。',
            5: '混合部队来袭，运用不同策略对付不同敌人。',
            6: '时间就是生命！在限定时间内完成任务。',
            7: '狙击手坦克登场，保持距离避免被远程攻击。',
            8: '激烈的战斗即将开始，时间更加紧迫！',
            9: '最终挑战前的考验，所有敌人类型都会出现。',
            10: '终极挑战！击败最强的敌军编队！'
        };
        
        return descriptions[levelNumber] || `第${levelNumber}关 - 继续你的坦克征程！`;
    }
    
    /**
     * 生成关卡地图
     * @param {number} levelNumber - 关卡编号
     * @returns {Array} 地图数据
     */
    generateLevelMap(levelNumber) {
        const width = 52;
        const height = 52;
        const map = [];
        
        // 初始化空地图
        for (let y = 0; y < height; y++) {
            map[y] = [];
            for (let x = 0; x < width; x++) {
                map[y][x] = 0; // 空地
            }
        }
        
        // 添加边界
        for (let x = 0; x < width; x++) {
            map[0][x] = 2; // 钢墙
            map[height - 1][x] = 2;
        }
        for (let y = 0; y < height; y++) {
            map[y][0] = 2; // 钢墙
            map[y][width - 1] = 2;
        }
        
        // 根据关卡添加障碍物
        const obstacleCount = Math.min(10 + levelNumber * 3, 40);
        for (let i = 0; i < obstacleCount; i++) {
            const x = 3 + Math.floor(Math.random() * (width - 6));
            const y = 3 + Math.floor(Math.random() * (height - 6));
            
            // 避免在出生点附近放置障碍
            if ((x < 8 && y > height - 8) || (x < 8 && y < 8) || 
                (x > width - 8 && y < 8) || (x > width / 2 - 3 && x < width / 2 + 3 && y > height - 8)) {
                continue;
            }
            
            // 根据关卡选择障碍类型
            if (levelNumber <= 3) {
                map[y][x] = 1; // 砖墙
            } else if (levelNumber <= 6) {
                map[y][x] = Math.random() < 0.7 ? 1 : 2; // 70%砖墙，30%钢墙
            } else {
                map[y][x] = Math.random() < 0.5 ? 1 : 2; // 50/50
            }
        }
        
        // 添加草地装饰
        if (levelNumber > 2) {
            const grassCount = Math.floor(levelNumber * 2);
            for (let i = 0; i < grassCount; i++) {
                const x = 3 + Math.floor(Math.random() * (width - 6));
                const y = 3 + Math.floor(Math.random() * (height - 6));
                if (map[y][x] === 0) {
                    map[y][x] = 3; // 草地
                }
            }
        }
        
        // 添加水域（后期关卡）
        if (levelNumber > 5) {
            const waterCount = Math.floor(levelNumber / 3);
            for (let i = 0; i < waterCount; i++) {
                const x = 5 + Math.floor(Math.random() * (width - 10));
                const y = 5 + Math.floor(Math.random() * (height - 10));
                if (map[y][x] === 0) {
                    // 创建小水池
                    for (let dy = 0; dy < 3; dy++) {
                        for (let dx = 0; dx < 3; dx++) {
                            if (y + dy < height && x + dx < width && map[y + dy][x + dx] === 0) {
                                map[y + dy][x + dx] = 4; // 水域
                            }
                        }
                    }
                }
            }
        }
        
        // 设置出生点
        map[height - 3][2] = 8; // 玩家出生点
        map[height - 3][Math.floor(width / 2)] = 5; // 基地
        
        // 敌人出生点
        map[2][2] = 9;
        map[2][width - 3] = 9;
        map[2][Math.floor(width / 2)] = 9;
        
        if (levelNumber > 3) {
            // 添加更多敌人出生点
            map[Math.floor(height / 3)][2] = 9;
            map[Math.floor(height / 3)][width - 3] = 9;
        }
        
        return map;
    }
    
    /**
     * 获取关卡敌人类型
     * @param {number} levelNumber - 关卡编号
     * @returns {Array} 敌人类型列表
     */
    getEnemyTypesForLevel(levelNumber) {
        const types = ['basic'];
        
        if (levelNumber >= 2) types.push('fast');
        if (levelNumber >= 3) types.push('heavy');
        if (levelNumber >= 7) types.push('sniper');
        
        return types;
    }
    
    /**
     * 获取关卡道具类型
     * @param {number} levelNumber - 关卡编号
     * @returns {Array} 道具类型列表
     */
    getPowerUpTypesForLevel(levelNumber) {
        const types = ['health', 'speed'];
        
        if (levelNumber >= 2) types.push('fireRate');
        if (levelNumber >= 3) types.push('armor', 'damage');
        if (levelNumber >= 5) types.push('shield', 'piercing');
        if (levelNumber >= 7) types.push('multiShot', 'explosive');
        
        return types;
    }
    
    /**
     * 获取关卡特殊规则
     * @param {number} levelNumber - 关卡编号
     * @returns {Object} 特殊规则
     */
    getSpecialRulesForLevel(levelNumber) {
        const rules = {};
        
        if (levelNumber === 4) {
            rules.fastEnemiesOnly = true;
        } else if (levelNumber === 6) {
            rules.limitedAmmo = { maxBullets: 100 };
        } else if (levelNumber === 8) {
            rules.fogOfWar = { visibility: 200 };
        } else if (levelNumber === 10) {
            rules.bossLevel = true;
            rules.respawningEnemies = true;
        }
        
        return rules;
    }
    
    /**
     * 开始关卡
     * @param {number} levelNumber - 关卡编号
     * @returns {boolean} 是否成功开始
     */
    startLevel(levelNumber) {
        if (!this.levels.has(levelNumber)) {
            console.error(`Level ${levelNumber} not found`);
            return false;
        }
        
        if (levelNumber > this.maxUnlockedLevel) {
            console.error(`Level ${levelNumber} is locked`);
            return false;
        }
        
        this.currentLevel = levelNumber;
        this.levelInProgress = true;
        this.levelCompleted = false;
        this.levelFailed = false;
        
        // 重置关卡统计
        this.resetLevelStats();
        
        // 设置关卡目标
        this.setupLevelObjectives(levelNumber);
        
        console.log(`Started level ${levelNumber}`);
        return true;
    }
    
    /**
     * 重置关卡统计
     */
    resetLevelStats() {
        this.levelStats = {
            startTime: Date.now(),
            endTime: 0,
            duration: 0,
            enemiesKilled: 0,
            totalEnemies: 0,
            bulletsUsed: 0,
            accuracy: 0,
            powerUpsCollected: 0,
            damageReceived: 0,
            livesLost: 0
        };
        
        this.levelRewards = {
            baseScore: 0,
            timeBonus: 0,
            accuracyBonus: 0,
            livesBonus: 0,
            perfectBonus: 0,
            totalScore: 0
        };
    }
    
    /**
     * 设置关卡目标
     * @param {number} levelNumber - 关卡编号
     */
    setupLevelObjectives(levelNumber) {
        const level = this.levels.get(levelNumber);
        
        this.levelObjectives = {
            enemiesRemaining: level.enemies.totalCount,
            timeLimit: level.timeLimit,
            playerLives: 3,
            baseHealthRequired: level.objectives.protectBase,
            collectiblesRequired: level.objectives.collectPowerUps
        };
        
        this.levelStats.totalEnemies = level.enemies.totalCount;
    }
    
    /**
     * 更新关卡进度
     * @param {Object} gameState - 游戏状态
     */
    updateProgress(gameState) {
        if (!this.levelInProgress) {
            return;
        }
        
        // 更新统计信息
        this.updateLevelStats(gameState);
        
        // 检查胜利条件
        this.checkVictoryConditions(gameState);
        
        // 检查失败条件
        this.checkFailureConditions(gameState);
    }
    
    /**
     * 更新关卡统计
     * @param {Object} gameState - 游戏状态
     */
    updateLevelStats(gameState) {
        if (gameState.enemiesKilled !== undefined) {
            this.levelStats.enemiesKilled = gameState.enemiesKilled;
            this.levelObjectives.enemiesRemaining = Math.max(
                0, 
                this.levelStats.totalEnemies - this.levelStats.enemiesKilled
            );
        }
        
        if (gameState.bulletsUsed !== undefined) {
            this.levelStats.bulletsUsed = gameState.bulletsUsed;
            this.levelStats.accuracy = this.levelStats.bulletsUsed > 0 ? 
                (this.levelStats.enemiesKilled / this.levelStats.bulletsUsed) * 100 : 0;
        }
        
        if (gameState.powerUpsCollected !== undefined) {
            this.levelStats.powerUpsCollected = gameState.powerUpsCollected;
        }
        
        if (gameState.damageReceived !== undefined) {
            this.levelStats.damageReceived = gameState.damageReceived;
        }
        
        if (gameState.livesLost !== undefined) {
            this.levelStats.livesLost = gameState.livesLost;
            this.levelObjectives.playerLives = Math.max(0, 3 - this.levelStats.livesLost);
        }
    }
    
    /**
     * 检查胜利条件
     * @param {Object} gameState - 游戏状态
     */
    checkVictoryConditions(gameState) {
        if (this.levelCompleted || this.levelFailed) {
            return;
        }
        
        const level = this.levels.get(this.currentLevel);
        let victoryAchieved = true;
        
        // 检查是否消灭所有敌人
        if (level.objectives.destroyAllEnemies && this.levelObjectives.enemiesRemaining > 0) {
            victoryAchieved = false;
        }
        
        // 检查是否保护基地
        if (level.objectives.protectBase && gameState.baseDestroyed) {
            victoryAchieved = false;
        }
        
        // 检查道具收集
        if (level.objectives.collectPowerUps > 0 && 
            this.levelStats.powerUpsCollected < level.objectives.collectPowerUps) {
            victoryAchieved = false;
        }
        
        if (victoryAchieved) {
            this.completeLevel();
        }
    }
    
    /**
     * 检查失败条件
     * @param {Object} gameState - 游戏状态
     */
    checkFailureConditions(gameState) {
        if (this.levelCompleted || this.levelFailed) {
            return;
        }
        
        const level = this.levels.get(this.currentLevel);
        
        // 检查生命值
        if (this.levelObjectives.playerLives <= 0) {
            this.failLevel('生命值耗尽');
            return;
        }
        
        // 检查基地
        if (level.objectives.protectBase && gameState.baseDestroyed) {
            this.failLevel('基地被摧毁');
            return;
        }
        
        // 检查时间限制
        if (level.timeLimit > 0) {
            const timeElapsed = (Date.now() - this.levelStats.startTime) / 1000;
            if (timeElapsed >= level.timeLimit) {
                this.failLevel('时间耗尽');
                return;
            }
        }
    }
    
    /**
     * 完成关卡
     */
    completeLevel() {
        if (this.levelCompleted) {
            return;
        }
        
        this.levelInProgress = false;
        this.levelCompleted = true;
        this.levelStats.endTime = Date.now();
        this.levelStats.duration = (this.levelStats.endTime - this.levelStats.startTime) / 1000;
        
        // 计算奖励
        this.calculateRewards();
        
        // 解锁下一关
        if (this.currentLevel === this.maxUnlockedLevel && this.currentLevel < 10) {
            this.maxUnlockedLevel = this.currentLevel + 1;
            this.saveProgress();
        }
        
        console.log(`Level ${this.currentLevel} completed!`);
        console.log('Stats:', this.levelStats);
        console.log('Rewards:', this.levelRewards);
        
        // 触发关卡完成事件
        this.dispatchLevelEvent('levelCompleted', {
            level: this.currentLevel,
            stats: this.levelStats,
            rewards: this.levelRewards
        });
    }
    
    /**
     * 失败关卡
     * @param {string} reason - 失败原因
     */
    failLevel(reason) {
        if (this.levelFailed) {
            return;
        }
        
        this.levelInProgress = false;
        this.levelFailed = true;
        this.levelStats.endTime = Date.now();
        this.levelStats.duration = (this.levelStats.endTime - this.levelStats.startTime) / 1000;
        
        console.log(`Level ${this.currentLevel} failed: ${reason}`);
        console.log('Stats:', this.levelStats);
        
        // 触发关卡失败事件
        this.dispatchLevelEvent('levelFailed', {
            level: this.currentLevel,
            reason: reason,
            stats: this.levelStats
        });
    }
    
    /**
     * 计算奖励
     */
    calculateRewards() {
        const level = this.levels.get(this.currentLevel);
        
        // 基础分数
        this.levelRewards.baseScore = level.rewards.baseScore;
        
        // 时间奖励
        if (this.levelConfig.timeBasedScoring && level.timeLimit > 0) {
            const timeRatio = this.levelStats.duration / level.timeLimit;
            this.levelRewards.timeBonus = Math.floor(
                level.rewards.baseScore * 0.5 * Math.max(0, 1 - timeRatio)
            );
        }
        
        // 精确度奖励
        if (this.levelConfig.accuracyBasedScoring) {
            const accuracyBonus = Math.floor(this.levelStats.accuracy / 100 * level.rewards.baseScore * 0.3);
            this.levelRewards.accuracyBonus = accuracyBonus;
        }
        
        // 生命奖励
        this.levelRewards.livesBonus = this.levelObjectives.playerLives * 500;
        
        // 完美奖励（无伤害完成）
        if (this.levelStats.damageReceived === 0 && this.levelStats.livesLost === 0) {
            this.levelRewards.perfectBonus = level.rewards.baseScore;
        }
        
        // 计算总分
        this.levelRewards.totalScore = 
            this.levelRewards.baseScore +
            this.levelRewards.timeBonus +
            this.levelRewards.accuracyBonus +
            this.levelRewards.livesBonus +
            this.levelRewards.perfectBonus;
    }
    
    /**
     * 获取关卡信息
     * @param {number} levelNumber - 关卡编号
     * @returns {Object|null} 关卡信息
     */
    getLevelInfo(levelNumber) {
        return this.levels.get(levelNumber) || null;
    }
    
    /**
     * 获取当前关卡状态
     * @returns {Object} 关卡状态
     */
    getCurrentLevelStatus() {
        return {
            currentLevel: this.currentLevel,
            inProgress: this.levelInProgress,
            completed: this.levelCompleted,
            failed: this.levelFailed,
            objectives: { ...this.levelObjectives },
            stats: { ...this.levelStats },
            rewards: { ...this.levelRewards }
        };
    }
    
    /**
     * 获取可用关卡列表
     * @returns {Array} 关卡列表
     */
    getAvailableLevels() {
        const availableLevels = [];
        
        for (let i = 1; i <= this.maxUnlockedLevel; i++) {
            const level = this.levels.get(i);
            if (level) {
                availableLevels.push({
                    number: i,
                    name: level.name,
                    description: level.description,
                    difficulty: level.difficulty,
                    unlocked: true
                });
            }
        }
        
        return availableLevels;
    }
    
    /**
     * 保存进度
     */
    saveProgress() {
        try {
            const progressData = {
                maxUnlockedLevel: this.maxUnlockedLevel,
                levelStats: this.levelStats,
                timestamp: Date.now()
            };
            
            localStorage.setItem('tankGame_levelProgress', JSON.stringify(progressData));
            console.log('Level progress saved');
        } catch (error) {
            console.warn('Failed to save level progress:', error);
        }
    }
    
    /**
     * 加载进度
     */
    loadProgress() {
        try {
            const savedData = localStorage.getItem('tankGame_levelProgress');
            if (savedData) {
                const progressData = JSON.parse(savedData);
                this.maxUnlockedLevel = progressData.maxUnlockedLevel || 1;
                console.log('Level progress loaded');
            }
        } catch (error) {
            console.warn('Failed to load level progress:', error);
        }
    }
    
    /**
     * 重置进度
     */
    resetProgress() {
        this.maxUnlockedLevel = 1;
        this.currentLevel = 1;
        this.levelInProgress = false;
        this.levelCompleted = false;
        this.levelFailed = false;
        
        try {
            localStorage.removeItem('tankGame_levelProgress');
            console.log('Level progress reset');
        } catch (error) {
            console.warn('Failed to reset level progress:', error);
        }
    }
    
    /**
     * 分发关卡事件
     * @param {string} eventType - 事件类型
     * @param {Object} eventData - 事件数据
     */
    dispatchLevelEvent(eventType, eventData) {
        const event = new CustomEvent(eventType, { detail: eventData });
        document.dispatchEvent(event);
    }
    
    /**
     * 获取系统状态
     * @returns {Object} 系统状态
     */
    getSystemStatus() {
        return {
            totalLevels: this.levels.size,
            maxUnlockedLevel: this.maxUnlockedLevel,
            currentLevel: this.currentLevel,
            levelInProgress: this.levelInProgress,
            levelCompleted: this.levelCompleted,
            levelFailed: this.levelFailed
        };
    }
}

export default LevelSystem;