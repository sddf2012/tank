/**
 * 数据持久化管理器
 * 负责游戏数据的本地存储、加载和管理
 */
class DataManager {
    constructor() {
        // 存储键名
        this.storageKeys = {
            gameSettings: 'tankGame_settings',
            playerProfile: 'tankGame_profile',
            levelProgress: 'tankGame_levelProgress',
            highScores: 'tankGame_highScores',
            statistics: 'tankGame_statistics',
            achievements: 'tankGame_achievements',
            customLevels: 'tankGame_customLevels'
        };
        
        // 默认设置
        this.defaultSettings = {
            audio: {
                masterVolume: 1.0,
                musicVolume: 0.8,
                sfxVolume: 1.0,
                muted: false
            },
            graphics: {
                showFPS: false,
                debugMode: false,
                particleEffects: true,
                screenShake: true,
                fullscreen: false
            },
            gameplay: {
                difficulty: 'normal', // easy, normal, hard
                autoFire: false,
                mouseControl: false,
                showMiniMap: true,
                showTrails: true
            },
            controls: {
                keyBindings: {
                    moveUp: 'KeyW',
                    moveDown: 'KeyS',
                    moveLeft: 'KeyA',
                    moveRight: 'KeyD',
                    shoot: 'Space',
                    pause: 'Escape'
                }
            }
        };
        
        // 默认玩家档案
        this.defaultProfile = {
            playerName: 'Player',
            createdDate: Date.now(),
            lastPlayedDate: Date.now(),
            totalPlayTime: 0,
            gamesPlayed: 0,
            level: 1,
            experience: 0,
            rank: 'Rookie'
        };
        
        // 当前数据
        this.currentSettings = null;
        this.currentProfile = null;
        this.isInitialized = false;
        
        console.log('DataManager initialized');
    }
    
    /**
     * 初始化数据管理器
     */
    async init() {
        try {
            // 检查本地存储支持
            this.checkStorageSupport();
            
            // 加载所有数据
            await this.loadAllData();
            
            // 验证数据完整性
            this.validateData();
            
            // 清理过期数据
            this.cleanupExpiredData();
            
            this.isInitialized = true;
            console.log('DataManager initialization completed');
            
        } catch (error) {
            console.error('Failed to initialize DataManager:', error);
            this.initializeWithDefaults();
        }
    }
    
    /**
     * 检查本地存储支持
     */
    checkStorageSupport() {
        if (typeof Storage === 'undefined') {
            throw new Error('Local storage is not supported');
        }
        
        // 测试存储功能
        try {
            const testKey = 'tankGame_test';
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
        } catch (error) {
            throw new Error('Local storage is not available');
        }
    }
    
    /**
     * 加载所有数据
     */
    async loadAllData() {
        this.currentSettings = this.loadSettings();
        this.currentProfile = this.loadProfile();
        
        console.log('All data loaded successfully');
    }
    
    /**
     * 用默认值初始化
     */
    initializeWithDefaults() {
        this.currentSettings = { ...this.defaultSettings };
        this.currentProfile = { ...this.defaultProfile };
        this.isInitialized = true;
        
        console.log('Initialized with default values');
    }
    
    /**
     * 验证数据完整性
     */
    validateData() {
        // 验证设置数据
        if (!this.currentSettings || typeof this.currentSettings !== 'object') {
            this.currentSettings = { ...this.defaultSettings };
        }
        
        // 确保所有必需的设置项存在
        this.currentSettings = this.mergeDefaults(this.currentSettings, this.defaultSettings);
        
        // 验证档案数据
        if (!this.currentProfile || typeof this.currentProfile !== 'object') {
            this.currentProfile = { ...this.defaultProfile };
        }
        
        // 更新最后游戏时间
        this.currentProfile.lastPlayedDate = Date.now();
    }
    
    /**
     * 合并默认值
     * @param {Object} current - 当前数据
     * @param {Object} defaults - 默认数据
     * @returns {Object} 合并后的数据
     */
    mergeDefaults(current, defaults) {
        const result = { ...current };
        
        for (const key in defaults) {
            if (defaults.hasOwnProperty(key)) {
                if (typeof defaults[key] === 'object' && defaults[key] !== null && !Array.isArray(defaults[key])) {
                    result[key] = this.mergeDefaults(result[key] || {}, defaults[key]);
                } else if (result[key] === undefined) {
                    result[key] = defaults[key];
                }
            }
        }
        
        return result;
    }
    
    /**
     * 清理过期数据
     */
    cleanupExpiredData() {
        // 清理超过30天的高分记录
        try {
            const highScores = this.loadHighScores();
            const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
            
            const filteredScores = highScores.filter(score => 
                score.date && score.date > thirtyDaysAgo
            );
            
            if (filteredScores.length !== highScores.length) {
                this.saveHighScores(filteredScores);
                console.log('Cleaned up expired high scores');
            }
        } catch (error) {
            console.warn('Failed to cleanup expired data:', error);
        }
    }
    
    /**
     * 保存设置
     * @param {Object} settings - 设置数据
     * @returns {boolean} 是否保存成功
     */
    saveSettings(settings = null) {
        try {
            const dataToSave = settings || this.currentSettings;
            const dataWithTimestamp = {
                ...dataToSave,
                lastModified: Date.now(),
                version: '1.0'
            };
            
            localStorage.setItem(this.storageKeys.gameSettings, JSON.stringify(dataWithTimestamp));
            
            if (settings) {
                this.currentSettings = { ...settings };
            }
            
            console.log('Settings saved successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to save settings:', error);
            return false;
        }
    }
    
    /**
     * 加载设置
     * @returns {Object} 设置数据
     */
    loadSettings() {
        try {
            const savedData = localStorage.getItem(this.storageKeys.gameSettings);
            
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                
                // 移除时间戳等元数据
                const { lastModified, version, ...settings } = parsedData;
                
                console.log('Settings loaded successfully');
                return settings;
            }
        } catch (error) {
            console.warn('Failed to load settings:', error);
        }
        
        return { ...this.defaultSettings };
    }
    
    /**
     * 保存玩家档案
     * @param {Object} profile - 档案数据
     * @returns {boolean} 是否保存成功
     */
    saveProfile(profile = null) {
        try {
            const dataToSave = profile || this.currentProfile;
            const dataWithTimestamp = {
                ...dataToSave,
                lastModified: Date.now(),
                version: '1.0'
            };
            
            localStorage.setItem(this.storageKeys.playerProfile, JSON.stringify(dataWithTimestamp));
            
            if (profile) {
                this.currentProfile = { ...profile };
            }
            
            console.log('Profile saved successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to save profile:', error);
            return false;
        }
    }
    
    /**
     * 加载玩家档案
     * @returns {Object} 档案数据
     */
    loadProfile() {
        try {
            const savedData = localStorage.getItem(this.storageKeys.playerProfile);
            
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                
                // 移除时间戳等元数据
                const { lastModified, version, ...profile } = parsedData;
                
                console.log('Profile loaded successfully');
                return profile;
            }
        } catch (error) {
            console.warn('Failed to load profile:', error);
        }
        
        return { ...this.defaultProfile };
    }
    
    /**
     * 保存高分记录
     * @param {Array} scores - 高分列表
     * @returns {boolean} 是否保存成功
     */
    saveHighScores(scores) {
        try {
            // 限制高分记录数量
            const maxScores = 50;
            const sortedScores = scores
                .sort((a, b) => b.score - a.score)
                .slice(0, maxScores);
            
            const dataWithTimestamp = {
                scores: sortedScores,
                lastModified: Date.now(),
                version: '1.0'
            };
            
            localStorage.setItem(this.storageKeys.highScores, JSON.stringify(dataWithTimestamp));
            
            console.log('High scores saved successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to save high scores:', error);
            return false;
        }
    }
    
    /**
     * 加载高分记录
     * @returns {Array} 高分列表
     */
    loadHighScores() {
        try {
            const savedData = localStorage.getItem(this.storageKeys.highScores);
            
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                return parsedData.scores || [];
            }
        } catch (error) {
            console.warn('Failed to load high scores:', error);
        }
        
        return [];
    }
    
    /**
     * 添加新高分
     * @param {Object} scoreData - 分数数据
     * @returns {boolean} 是否成功添加
     */
    addHighScore(scoreData) {
        try {
            const currentScores = this.loadHighScores();
            
            const newScore = {
                ...scoreData,
                date: Date.now(),
                id: this.generateUniqueId()
            };
            
            currentScores.push(newScore);
            
            return this.saveHighScores(currentScores);
            
        } catch (error) {
            console.error('Failed to add high score:', error);
            return false;
        }
    }
    
    /**
     * 保存游戏统计
     * @param {Object} stats - 统计数据
     * @returns {boolean} 是否保存成功
     */
    saveStatistics(stats) {
        try {
            const dataWithTimestamp = {
                ...stats,
                lastModified: Date.now(),
                version: '1.0'
            };
            
            localStorage.setItem(this.storageKeys.statistics, JSON.stringify(dataWithTimestamp));
            
            console.log('Statistics saved successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to save statistics:', error);
            return false;
        }
    }
    
    /**
     * 加载游戏统计
     * @returns {Object} 统计数据
     */
    loadStatistics() {
        try {
            const savedData = localStorage.getItem(this.storageKeys.statistics);
            
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                
                // 移除时间戳等元数据
                const { lastModified, version, ...stats } = parsedData;
                
                return stats;
            }
        } catch (error) {
            console.warn('Failed to load statistics:', error);
        }
        
        return {
            gamesPlayed: 0,
            totalPlayTime: 0,
            enemiesDestroyed: 0,
            bulletsShot: 0,
            powerUpsCollected: 0,
            levelsCompleted: 0,
            highestLevel: 1,
            totalScore: 0
        };
    }
    
    /**
     * 获取当前设置
     * @returns {Object} 当前设置
     */
    getSettings() {
        return this.currentSettings ? { ...this.currentSettings } : { ...this.defaultSettings };
    }
    
    /**
     * 更新设置
     * @param {Object} newSettings - 新设置
     * @param {boolean} save - 是否立即保存
     * @returns {boolean} 是否成功更新
     */
    updateSettings(newSettings, save = true) {
        try {
            this.currentSettings = this.mergeDefaults(newSettings, this.defaultSettings);
            
            if (save) {
                return this.saveSettings();
            }
            
            return true;
            
        } catch (error) {
            console.error('Failed to update settings:', error);
            return false;
        }
    }
    
    /**
     * 获取当前档案
     * @returns {Object} 当前档案
     */
    getProfile() {
        return this.currentProfile ? { ...this.currentProfile } : { ...this.defaultProfile };
    }
    
    /**
     * 更新档案
     * @param {Object} newProfile - 新档案数据
     * @param {boolean} save - 是否立即保存
     * @returns {boolean} 是否成功更新
     */
    updateProfile(newProfile, save = true) {
        try {
            this.currentProfile = { ...this.currentProfile, ...newProfile };
            this.currentProfile.lastPlayedDate = Date.now();
            
            if (save) {
                return this.saveProfile();
            }
            
            return true;
            
        } catch (error) {
            console.error('Failed to update profile:', error);
            return false;
        }
    }
    
    /**
     * 重置所有数据
     * @param {boolean} confirm - 确认重置
     * @returns {boolean} 是否成功重置
     */
    resetAllData(confirm = false) {
        if (!confirm) {
            console.warn('Reset cancelled: confirmation required');
            return false;
        }
        
        try {
            // 删除所有存储的数据
            Object.values(this.storageKeys).forEach(key => {
                localStorage.removeItem(key);
            });
            
            // 重新初始化为默认值
            this.initializeWithDefaults();
            
            console.log('All data reset successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to reset data:', error);
            return false;
        }
    }
    
    /**
     * 导出数据
     * @returns {Object} 导出的数据
     */
    exportData() {
        try {
            const exportData = {
                settings: this.getSettings(),
                profile: this.getProfile(),
                highScores: this.loadHighScores(),
                statistics: this.loadStatistics(),
                exportDate: Date.now(),
                version: '1.0'
            };
            
            console.log('Data exported successfully');
            return exportData;
            
        } catch (error) {
            console.error('Failed to export data:', error);
            return null;
        }
    }
    
    /**
     * 导入数据
     * @param {Object} importData - 要导入的数据
     * @returns {boolean} 是否成功导入
     */
    importData(importData) {
        try {
            if (!importData || typeof importData !== 'object') {
                throw new Error('Invalid import data');
            }
            
            // 验证数据版本
            if (importData.version !== '1.0') {
                console.warn('Import data version mismatch');
            }
            
            // 导入各类数据
            if (importData.settings) {
                this.updateSettings(importData.settings, true);
            }
            
            if (importData.profile) {
                this.updateProfile(importData.profile, true);
            }
            
            if (importData.highScores) {
                this.saveHighScores(importData.highScores);
            }
            
            if (importData.statistics) {
                this.saveStatistics(importData.statistics);
            }
            
            console.log('Data imported successfully');
            return true;
            
        } catch (error) {
            console.error('Failed to import data:', error);
            return false;
        }
    }
    
    /**
     * 生成唯一ID
     * @returns {string} 唯一ID
     */
    generateUniqueId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    /**
     * 获取存储使用情况
     * @returns {Object} 存储使用情况
     */
    getStorageUsage() {
        try {
            let totalSize = 0;
            const usage = {};
            
            Object.entries(this.storageKeys).forEach(([name, key]) => {
                const data = localStorage.getItem(key);
                const size = data ? data.length : 0;
                usage[name] = {
                    size: size,
                    sizeKB: Math.round(size / 1024 * 100) / 100
                };
                totalSize += size;
            });
            
            return {
                individual: usage,
                total: {
                    size: totalSize,
                    sizeKB: Math.round(totalSize / 1024 * 100) / 100
                }
            };
            
        } catch (error) {
            console.error('Failed to get storage usage:', error);
            return null;
        }
    }
    
    /**
     * 获取系统状态
     * @returns {Object} 系统状态
     */
    getStatus() {
        return {
            initialized: this.isInitialized,
            storageSupported: typeof Storage !== 'undefined',
            dataLoaded: !!(this.currentSettings && this.currentProfile),
            storageUsage: this.getStorageUsage()
        };
    }
}

export default DataManager;