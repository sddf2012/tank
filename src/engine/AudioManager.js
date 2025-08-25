import { Howl, Howler } from 'howler';

/**
 * 音效管理器
 * 使用Howler.js管理游戏中的所有音效和背景音乐
 */
class AudioManager {
    constructor() {
        // 音频设置
        this.masterVolume = 1.0;
        this.musicVolume = 0.8;
        this.sfxVolume = 1.0;
        this.muted = false;
        
        // 音频资源
        this.sounds = new Map();
        this.music = new Map();
        this.currentMusic = null;
        
        // 音频配置
        this.audioConfig = {
            // 背景音乐配置
            music: {
                menu: {
                    src: ['assets/audio/music/menu.mp3', 'assets/audio/music/menu.ogg'],
                    volume: 0.6,
                    loop: true,
                    html5: true
                },
                game: {
                    src: ['assets/audio/music/game.mp3', 'assets/audio/music/game.ogg'],
                    volume: 0.5,
                    loop: true,
                    html5: true
                },
                victory: {
                    src: ['assets/audio/music/victory.mp3', 'assets/audio/music/victory.ogg'],
                    volume: 0.7,
                    loop: false,
                    html5: true
                }
            },
            
            // 音效配置
            sfx: {
                // 坦克音效
                tankMove: {
                    src: ['assets/audio/sfx/tank_move.mp3', 'assets/audio/sfx/tank_move.ogg'],
                    volume: 0.3,
                    loop: true
                },
                tankStop: {
                    src: ['assets/audio/sfx/tank_stop.mp3', 'assets/audio/sfx/tank_stop.ogg'],
                    volume: 0.4,
                    loop: false
                },
                
                // 武器音效
                bulletFire: {
                    src: ['assets/audio/sfx/bullet_fire.mp3', 'assets/audio/sfx/bullet_fire.ogg'],
                    volume: 0.6,
                    loop: false
                },
                bulletHit: {
                    src: ['assets/audio/sfx/bullet_hit.mp3', 'assets/audio/sfx/bullet_hit.ogg'],
                    volume: 0.5,
                    loop: false
                },
                explosion: {
                    src: ['assets/audio/sfx/explosion.mp3', 'assets/audio/sfx/explosion.ogg'],
                    volume: 0.8,
                    loop: false
                },
                
                // 道具音效
                powerUpSpawn: {
                    src: ['assets/audio/sfx/powerup_spawn.mp3', 'assets/audio/sfx/powerup_spawn.ogg'],
                    volume: 0.4,
                    loop: false
                },
                powerUpCollect: {
                    src: ['assets/audio/sfx/powerup_collect.mp3', 'assets/audio/sfx/powerup_collect.ogg'],
                    volume: 0.6,
                    loop: false
                },
                
                // UI音效
                buttonClick: {
                    src: ['assets/audio/sfx/button_click.mp3', 'assets/audio/sfx/button_click.ogg'],
                    volume: 0.5,
                    loop: false
                },
                gameStart: {
                    src: ['assets/audio/sfx/game_start.mp3', 'assets/audio/sfx/game_start.ogg'],
                    volume: 0.7,
                    loop: false
                },
                gameOver: {
                    src: ['assets/audio/sfx/game_over.mp3', 'assets/audio/sfx/game_over.ogg'],
                    volume: 0.8,
                    loop: false
                },
                
                // 坦克状态音效
                tankDamage: {
                    src: ['assets/audio/sfx/tank_damage.mp3', 'assets/audio/sfx/tank_damage.ogg'],
                    volume: 0.6,
                    loop: false
                },
                tankDestroy: {
                    src: ['assets/audio/sfx/tank_destroy.mp3', 'assets/audio/sfx/tank_destroy.ogg'],
                    volume: 0.8,
                    loop: false
                },
                
                // 环境音效
                terrainBreak: {
                    src: ['assets/audio/sfx/terrain_break.mp3', 'assets/audio/sfx/terrain_break.ogg'],
                    volume: 0.5,
                    loop: false
                }
            }
        };
        
        // 初始化状态
        this.initialized = false;
        this.loadingProgress = 0;
        this.totalSounds = 0;
        this.loadedSounds = 0;
        
        console.log('AudioManager created');
    }
    
    /**
     * 初始化音频管理器
     * @returns {Promise} 初始化完成的Promise
     */
    async init() {
        if (this.initialized) {
            return;
        }
        
        try {
            // 设置全局音频设置
            Howler.volume(this.masterVolume);
            
            // 加载音频资源
            await this.loadAudioResources();
            
            // 从本地存储加载设置
            this.loadSettings();
            
            this.initialized = true;
            console.log('AudioManager initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize AudioManager:', error);
            // 即使音频加载失败，也要继续游戏
            this.initialized = true;
        }
    }
    
    /**
     * 加载音频资源
     * @returns {Promise} 加载完成的Promise
     */
    loadAudioResources() {
        return new Promise((resolve) => {
            const loadPromises = [];
            
            // 计算总音频数量
            this.totalSounds = Object.keys(this.audioConfig.music).length + 
                             Object.keys(this.audioConfig.sfx).length;
            
            // 加载背景音乐
            for (const [name, config] of Object.entries(this.audioConfig.music)) {
                const promise = this.loadMusic(name, config);
                loadPromises.push(promise);
            }
            
            // 加载音效
            for (const [name, config] of Object.entries(this.audioConfig.sfx)) {
                const promise = this.loadSound(name, config);
                loadPromises.push(promise);
            }
            
            // 等待所有音频加载完成（或失败）
            Promise.allSettled(loadPromises).then(() => {
                console.log(`Audio loading completed: ${this.loadedSounds}/${this.totalSounds} sounds loaded`);
                resolve();
            });
        });
    }
    
    /**
     * 加载音乐
     * @param {string} name - 音乐名称
     * @param {Object} config - 音乐配置
     * @returns {Promise} 加载完成的Promise
     */
    loadMusic(name, config) {
        return new Promise((resolve) => {
            const howl = new Howl({
                ...config,
                onload: () => {
                    this.loadedSounds++;
                    this.updateLoadingProgress();
                    console.log(`Music loaded: ${name}`);
                    resolve();
                },
                onloaderror: (id, error) => {
                    console.warn(`Failed to load music: ${name}`, error);
                    resolve(); // 继续，不阻塞其他音频
                }
            });
            
            this.music.set(name, howl);
        });
    }
    
    /**
     * 加载音效
     * @param {string} name - 音效名称
     * @param {Object} config - 音效配置
     * @returns {Promise} 加载完成的Promise
     */
    loadSound(name, config) {
        return new Promise((resolve) => {
            const howl = new Howl({
                ...config,
                onload: () => {
                    this.loadedSounds++;
                    this.updateLoadingProgress();
                    console.log(`Sound loaded: ${name}`);
                    resolve();
                },
                onloaderror: (id, error) => {
                    console.warn(`Failed to load sound: ${name}`, error);
                    resolve(); // 继续，不阻塞其他音频
                }
            });
            
            this.sounds.set(name, howl);
        });
    }
    
    /**
     * 更新加载进度
     */
    updateLoadingProgress() {
        this.loadingProgress = this.totalSounds > 0 ? this.loadedSounds / this.totalSounds : 1;
    }
    
    /**
     * 播放音效
     * @param {string} soundName - 音效名称
     * @param {Object} options - 播放选项
     * @returns {number|null} 音效ID
     */
    playSound(soundName, options = {}) {
        if (!this.initialized || this.muted) {
            return null;
        }
        
        const sound = this.sounds.get(soundName);
        if (!sound) {
            console.warn(`Sound not found: ${soundName}`);
            return null;
        }
        
        // 应用音量设置
        const volume = (options.volume || 1) * this.sfxVolume * this.masterVolume;
        sound.volume(volume);
        
        // 设置其他选项
        if (options.rate) sound.rate(options.rate);
        if (options.loop !== undefined) sound.loop(options.loop);
        
        const soundId = sound.play();
        
        // 设置回调
        if (options.onend) {
            sound.once('end', options.onend, soundId);
        }
        
        return soundId;
    }
    
    /**
     * 停止音效
     * @param {string} soundName - 音效名称
     * @param {number} soundId - 音效ID（可选）
     */
    stopSound(soundName, soundId = null) {
        const sound = this.sounds.get(soundName);
        if (!sound) {
            return;
        }
        
        if (soundId) {
            sound.stop(soundId);
        } else {
            sound.stop();
        }
    }
    
    /**
     * 播放背景音乐
     * @param {string} musicName - 音乐名称
     * @param {Object} options - 播放选项
     */
    playMusic(musicName, options = {}) {
        if (!this.initialized) {
            return;
        }
        
        // 停止当前音乐
        this.stopMusic();
        
        const music = this.music.get(musicName);
        if (!music) {
            console.warn(`Music not found: ${musicName}`);
            return;
        }
        
        // 设置音量
        const volume = (options.volume || 1) * this.musicVolume * this.masterVolume;
        music.volume(this.muted ? 0 : volume);
        
        // 播放音乐
        const fadeIn = options.fadeIn || 0;
        if (fadeIn > 0) {
            music.volume(0);
            music.play();
            music.fade(0, volume, fadeIn * 1000);
        } else {
            music.play();
        }
        
        this.currentMusic = { name: musicName, howl: music };
        console.log(`Playing music: ${musicName}`);
    }
    
    /**
     * 停止背景音乐
     * @param {number} fadeOut - 淡出时间（秒）
     */
    stopMusic(fadeOut = 0) {
        if (!this.currentMusic) {
            return;
        }
        
        const music = this.currentMusic.howl;
        
        if (fadeOut > 0) {
            music.fade(music.volume(), 0, fadeOut * 1000);
            music.once('fade', () => {
                music.stop();
            });
        } else {
            music.stop();
        }
        
        this.currentMusic = null;
    }
    
    /**
     * 暂停背景音乐
     */
    pauseMusic() {
        if (this.currentMusic) {
            this.currentMusic.howl.pause();
        }
    }
    
    /**
     * 恢复背景音乐
     */
    resumeMusic() {
        if (this.currentMusic) {
            this.currentMusic.howl.play();
        }
    }
    
    /**
     * 设置主音量
     * @param {number} volume - 音量（0-1）
     */
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        Howler.volume(this.masterVolume);
        this.updateAllVolumes();
        this.saveSettings();
    }
    
    /**
     * 设置音乐音量
     * @param {number} volume - 音量（0-1）
     */
    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        this.updateMusicVolume();
        this.saveSettings();
    }
    
    /**
     * 设置音效音量
     * @param {number} volume - 音量（0-1）
     */
    setSfxVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }
    
    /**
     * 静音/取消静音
     * @param {boolean} mute - 是否静音
     */
    setMuted(mute) {
        this.muted = mute;
        Howler.mute(mute);
        this.saveSettings();
    }
    
    /**
     * 更新所有音量
     */
    updateAllVolumes() {
        this.updateMusicVolume();
        // 音效音量在播放时设置
    }
    
    /**
     * 更新音乐音量
     */
    updateMusicVolume() {
        if (this.currentMusic) {
            const volume = this.musicVolume * this.masterVolume;
            this.currentMusic.howl.volume(this.muted ? 0 : volume);
        }
    }
    
    /**
     * 保存音频设置到本地存储
     */
    saveSettings() {
        const settings = {
            masterVolume: this.masterVolume,
            musicVolume: this.musicVolume,
            sfxVolume: this.sfxVolume,
            muted: this.muted
        };
        
        try {
            localStorage.setItem('tankGame_audioSettings', JSON.stringify(settings));
        } catch (error) {
            console.warn('Failed to save audio settings:', error);
        }
    }
    
    /**
     * 从本地存储加载音频设置
     */
    loadSettings() {
        try {
            const settings = localStorage.getItem('tankGame_audioSettings');
            if (settings) {
                const parsed = JSON.parse(settings);
                
                this.setMasterVolume(parsed.masterVolume || 1.0);
                this.setMusicVolume(parsed.musicVolume || 0.8);
                this.setSfxVolume(parsed.sfxVolume || 1.0);
                this.setMuted(parsed.muted || false);
                
                console.log('Audio settings loaded from localStorage');
            }
        } catch (error) {
            console.warn('Failed to load audio settings:', error);
        }
    }
    
    /**
     * 获取音频状态
     * @returns {Object} 音频状态信息
     */
    getStatus() {
        return {
            initialized: this.initialized,
            loadingProgress: this.loadingProgress,
            loadedSounds: this.loadedSounds,
            totalSounds: this.totalSounds,
            currentMusic: this.currentMusic?.name || null,
            masterVolume: this.masterVolume,
            musicVolume: this.musicVolume,
            sfxVolume: this.sfxVolume,
            muted: this.muted
        };
    }
    
    /**
     * 销毁音频管理器
     */
    destroy() {
        // 停止所有音频
        this.stopMusic();
        
        for (const sound of this.sounds.values()) {
            sound.unload();
        }
        
        for (const music of this.music.values()) {
            music.unload();
        }
        
        this.sounds.clear();
        this.music.clear();
        this.currentMusic = null;
        this.initialized = false;
        
        console.log('AudioManager destroyed');
    }
}

export default AudioManager;