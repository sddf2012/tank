import Particle from './Particle.js';

/**
 * 粒子系统管理器
 * 负责管理所有粒子效果，包括爆炸、烟雾、火花等
 */
class ParticleSystem {
    constructor() {
        // 粒子池
        this.particles = [];
        this.maxParticles = 1000; // 最大粒子数量
        
        // 效果预设
        this.effectPresets = this.createEffectPresets();
        
        // 性能优化
        this.poolSize = 200; // 对象池大小
        this.particlePool = [];
        this.activeParticles = [];
        
        // 渲染优化
        this.cullingEnabled = true;
        this.cullingMargin = 50; // 视野外边距
        
        // 统计信息
        this.stats = {
            totalParticles: 0,
            activeParticles: 0,
            pooledParticles: 0,
            effectsCreated: 0
        };
        
        this.initializePool();
        
        console.log('ParticleSystem initialized');
    }
    
    /**
     * 初始化对象池
     */
    initializePool() {
        for (let i = 0; i < this.poolSize; i++) {
            this.particlePool.push(new Particle(0, 0));
        }
        this.stats.pooledParticles = this.poolSize;
    }
    
    /**
     * 创建效果预设
     * @returns {Object} 效果预设配置
     */
    createEffectPresets() {
        return {
            // 爆炸效果
            explosion: {
                particleCount: 20,
                duration: 1.5,
                spawnRadius: 10,
                baseConfig: {
                    life: 1.5,
                    startSize: 8,
                    endSize: 2,
                    startAlpha: 1,
                    endAlpha: 0,
                    startColor: '#ff6b35',
                    endColor: '#ffaa00',
                    shape: 'circle',
                    blendMode: 'add',
                    gravity: 50
                },
                velocityRange: {
                    min: 50,
                    max: 150
                }
            },
            
            // 大爆炸效果
            bigExplosion: {
                particleCount: 40,
                duration: 2.0,
                spawnRadius: 20,
                baseConfig: {
                    life: 2.0,
                    startSize: 12,
                    endSize: 3,
                    startAlpha: 1,
                    endAlpha: 0,
                    startColor: '#ff4444',
                    endColor: '#ff8800',
                    shape: 'circle',
                    blendMode: 'add',
                    gravity: 30
                },
                velocityRange: {
                    min: 80,
                    max: 200
                }
            },
            
            // 烟雾效果
            smoke: {
                particleCount: 15,
                duration: 3.0,
                spawnRadius: 5,
                baseConfig: {
                    life: 3.0,
                    startSize: 5,
                    endSize: 20,
                    startAlpha: 0.8,
                    endAlpha: 0,
                    startColor: '#666666',
                    endColor: '#aaaaaa',
                    shape: 'circle',
                    blendMode: 'normal',
                    friction: 0.95,
                    gravity: -20
                },
                velocityRange: {
                    min: 10,
                    max: 30
                }
            },
            
            // 火花效果
            sparks: {
                particleCount: 12,
                duration: 0.8,
                spawnRadius: 3,
                baseConfig: {
                    life: 0.8,
                    startSize: 3,
                    endSize: 1,
                    startAlpha: 1,
                    endAlpha: 0,
                    startColor: '#ffff00',
                    endColor: '#ff8800',
                    shape: 'line',
                    blendMode: 'add',
                    gravity: 100,
                    angularVelocity: 10
                },
                velocityRange: {
                    min: 80,
                    max: 150
                }
            },
            
            // 子弹命中效果
            bulletHit: {
                particleCount: 8,
                duration: 0.5,
                spawnRadius: 2,
                baseConfig: {
                    life: 0.5,
                    startSize: 4,
                    endSize: 1,
                    startAlpha: 1,
                    endAlpha: 0,
                    startColor: '#ffffff',
                    endColor: '#ffff00',
                    shape: 'circle',
                    blendMode: 'add',
                    friction: 0.9
                },
                velocityRange: {
                    min: 30,
                    max: 80
                }
            },
            
            // 道具收集效果
            powerUpCollect: {
                particleCount: 10,
                duration: 1.0,
                spawnRadius: 15,
                baseConfig: {
                    life: 1.0,
                    startSize: 6,
                    endSize: 2,
                    startAlpha: 1,
                    endAlpha: 0,
                    startColor: '#00ff00',
                    endColor: '#ffffff',
                    shape: 'circle',
                    blendMode: 'add',
                    gravity: -50
                },
                velocityRange: {
                    min: 20,
                    max: 60
                }
            },
            
            // 移动尘埃
            dust: {
                particleCount: 5,
                duration: 1.5,
                spawnRadius: 8,
                baseConfig: {
                    life: 1.5,
                    startSize: 3,
                    endSize: 6,
                    startAlpha: 0.5,
                    endAlpha: 0,
                    startColor: '#8B4513',
                    endColor: '#CD853F',
                    shape: 'circle',
                    blendMode: 'normal',
                    friction: 0.98,
                    gravity: 10
                },
                velocityRange: {
                    min: 10,
                    max: 25
                }
            },
            
            // 治疗效果
            heal: {
                particleCount: 12,
                duration: 1.2,
                spawnRadius: 12,
                baseConfig: {
                    life: 1.2,
                    startSize: 4,
                    endSize: 1,
                    startAlpha: 0.8,
                    endAlpha: 0,
                    startColor: '#00ff00',
                    endColor: '#ffffff',
                    shape: 'circle',
                    blendMode: 'add',
                    gravity: -30
                },
                velocityRange: {
                    min: 15,
                    max: 40
                }
            }
        };
    }
    
    /**
     * 更新粒子系统
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        // 更新所有活跃粒子
        for (let i = this.activeParticles.length - 1; i >= 0; i--) {
            const particle = this.activeParticles[i];
            
            particle.update(deltaTime);
            
            // 移除已销毁的粒子
            if (particle.destroyed) {
                this.returnParticleToPool(particle);
                this.activeParticles.splice(i, 1);
            }
        }
        
        // 更新统计信息
        this.updateStats();
    }
    
    /**
     * 渲染粒子系统
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     * @param {Object} camera - 摄像机信息
     */
    render(ctx, camera = null) {
        for (const particle of this.activeParticles) {
            // 视野剔除
            if (this.cullingEnabled && camera && !this.isParticleVisible(particle, camera)) {
                continue;
            }
            
            particle.render(ctx);
        }
    }
    
    /**
     * 检查粒子是否在视野内
     * @param {Particle} particle - 粒子对象
     * @param {Object} camera - 摄像机信息
     * @returns {boolean} 是否可见
     */
    isParticleVisible(particle, camera) {
        const margin = this.cullingMargin;
        return particle.x >= camera.x - camera.width / 2 - margin &&
               particle.x <= camera.x + camera.width / 2 + margin &&
               particle.y >= camera.y - camera.height / 2 - margin &&
               particle.y <= camera.y + camera.height / 2 + margin;
    }
    
    /**
     * 创建粒子效果
     * @param {string} effectType - 效果类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} options - 额外选项
     */
    createEffect(effectType, x, y, options = {}) {
        const preset = this.effectPresets[effectType];
        if (!preset) {
            console.warn(`Unknown effect type: ${effectType}`);
            return;
        }
        
        const particleCount = options.particleCount || preset.particleCount;
        const spawnRadius = options.spawnRadius || preset.spawnRadius;
        
        for (let i = 0; i < particleCount; i++) {
            this.createParticle(x, y, preset, spawnRadius, options);
        }
        
        this.stats.effectsCreated++;
        console.log(`Created ${effectType} effect with ${particleCount} particles at (${x}, ${y})`);
    }
    
    /**
     * 创建单个粒子
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} preset - 效果预设
     * @param {number} spawnRadius - 生成半径
     * @param {Object} options - 额外选项
     */
    createParticle(x, y, preset, spawnRadius, options) {
        const particle = this.getParticleFromPool();
        if (!particle) {
            console.warn('Particle pool exhausted');
            return;
        }
        
        // 随机生成位置
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * spawnRadius;
        const spawnX = x + Math.cos(angle) * radius;
        const spawnY = y + Math.sin(angle) * radius;
        
        // 随机生成速度
        const velocityAngle = Math.random() * Math.PI * 2;
        const velocityMagnitude = preset.velocityRange.min + 
                                  Math.random() * (preset.velocityRange.max - preset.velocityRange.min);
        
        const vx = Math.cos(velocityAngle) * velocityMagnitude;
        const vy = Math.sin(velocityAngle) * velocityMagnitude;
        
        // 合并配置
        const config = {
            ...preset.baseConfig,
            ...options.particleConfig,
            vx: vx,
            vy: vy
        };
        
        // 添加一些随机变化
        config.life *= 0.8 + Math.random() * 0.4; // ±20%变化
        config.startSize *= 0.7 + Math.random() * 0.6; // ±30%变化
        
        // 重置粒子
        particle.reset(spawnX, spawnY, config);
        
        // 添加到活跃列表
        this.activeParticles.push(particle);
    }
    
    /**
     * 从对象池获取粒子
     * @returns {Particle|null} 粒子对象
     */
    getParticleFromPool() {
        if (this.particlePool.length > 0) {
            return this.particlePool.pop();
        }
        
        // 如果池为空且未达到最大数量，创建新粒子
        if (this.activeParticles.length < this.maxParticles) {
            return new Particle(0, 0);
        }
        
        return null;
    }
    
    /**
     * 将粒子返回到对象池
     * @param {Particle} particle - 粒子对象
     */
    returnParticleToPool(particle) {
        if (this.particlePool.length < this.poolSize) {
            this.particlePool.push(particle);
        }
    }
    
    /**
     * 创建自定义粒子效果
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @param {Object} config - 粒子配置
     */
    createCustomParticle(x, y, config) {
        const particle = this.getParticleFromPool();
        if (!particle) {
            return null;
        }
        
        particle.reset(x, y, config);
        this.activeParticles.push(particle);
        
        return particle;
    }
    
    /**
     * 清除所有粒子
     */
    clear() {
        // 将所有活跃粒子返回池中
        for (const particle of this.activeParticles) {
            this.returnParticleToPool(particle);
        }
        
        this.activeParticles = [];
        this.updateStats();
        
        console.log('All particles cleared');
    }
    
    /**
     * 更新统计信息
     */
    updateStats() {
        this.stats.activeParticles = this.activeParticles.length;
        this.stats.pooledParticles = this.particlePool.length;
        this.stats.totalParticles = this.stats.activeParticles + this.stats.pooledParticles;
    }
    
    /**
     * 设置最大粒子数量
     * @param {number} maxParticles - 最大粒子数量
     */
    setMaxParticles(maxParticles) {
        this.maxParticles = Math.max(100, maxParticles);
        
        // 如果当前粒子数超过新的限制，移除多余的粒子
        while (this.activeParticles.length > this.maxParticles) {
            const particle = this.activeParticles.pop();
            this.returnParticleToPool(particle);
        }
    }
    
    /**
     * 添加自定义效果预设
     * @param {string} name - 效果名称
     * @param {Object} preset - 效果预设
     */
    addEffectPreset(name, preset) {
        this.effectPresets[name] = preset;
        console.log(`Added custom effect preset: ${name}`);
    }
    
    /**
     * 获取统计信息
     * @returns {Object} 统计信息
     */
    getStats() {
        return { ...this.stats };
    }
    
    /**
     * 启用/禁用视野剔除
     * @param {boolean} enabled - 是否启用
     */
    setCullingEnabled(enabled) {
        this.cullingEnabled = enabled;
    }
    
    /**
     * 设置视野剔除边距
     * @param {number} margin - 边距大小
     */
    setCullingMargin(margin) {
        this.cullingMargin = Math.max(0, margin);
    }
    
    /**
     * 销毁粒子系统
     */
    destroy() {
        this.clear();
        this.particlePool = [];
        this.effectPresets = {};
        
        console.log('ParticleSystem destroyed');
    }
}

export default ParticleSystem;