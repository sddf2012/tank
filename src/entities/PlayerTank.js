import Tank from './Tank.js';

/**
 * 玩家坦克类
 * 由玩家输入控制的坦克，具有特殊的控制响应和游戏机制
 */
class PlayerTank extends Tank {
    constructor(x = 0, y = 0) {
        super(x, y);
        
        // 玩家坦克特有属性
        this.lives = 3; // 生命数
        this.score = 0; // 得分
        this.level = 1; // 当前关卡
        
        // 增强的基础属性
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.maxSpeed = 200; // 比基础坦克稍快
        this.acceleration = 400;
        this.weaponDamage = 50;
        this.fireRate = 0.8; // 射击更快
        
        // 玩家控制状态
        this.inputState = {
            up: false,
            down: false,
            left: false,
            right: false,
            shoot: false
        };
        
        // 连续射击控制
        this.autoFire = false;
        this.shootHeld = false;
        
        // 移动优化
        this.smoothMovement = true;
        this.diagonalSpeedFactor = 0.707; // √2/2，对角线移动时的速度调整
        
        // 玩家特殊能力
        this.specialAbilities = {
            rapidFire: { available: true, cooldown: 30, duration: 5 },
            shield: { available: true, cooldown: 45, duration: 3 },
            speedBoost: { available: true, cooldown: 20, duration: 8 }
        };
        
        // 能力冷却计时器
        this.abilityCooldowns = new Map();
        
        // 视觉效果
        this.color = '#2ecc71'; // 绿色，区别于敌方坦克
        this.trailEffect = true;
        this.muzzleFlash = false;
        this.muzzleFlashTime = 0;
        
        // 玩家标签
        this.addTag('player');
        this.removeTag('enemy'); // 确保不被误认为敌人
        
        // 复活保护
        this.respawnProtection = false;
        this.respawnProtectionTime = 0;
        
        // 经验和升级系统
        this.experience = 0;
        this.experienceToNextLevel = 1000;
        this.skillPoints = 0;
        
        // 技能升级
        this.skills = {
            damage: 1,      // 伤害倍数
            speed: 1,       // 速度倍数
            fireRate: 1,    // 射击速度倍数
            health: 1,      // 生命值倍数
            armor: 0        // 护甲值
        };
        
        // 统计扩展
        this.playerStats = {
            ...this.stats,
            enemiesKilled: 0,
            powerUpsCollected: 0,
            accuracyRate: 0,
            survivalTime: 0,
            highestCombo: 0,
            currentCombo: 0,
            totalScore: 0
        };
        
        console.log('PlayerTank created at position:', this.position);
    }
    
    /**
     * 设置输入管理器
     * @param {InputManager} inputManager - 输入管理器实例
     */
    setInputManager(inputManager) {
        this.inputManager = inputManager;
        this.setupInputCallbacks();
    }
    
    /**
     * 设置输入回调
     */
    setupInputCallbacks() {
        if (!this.inputManager) {
            console.warn('InputManager not set for PlayerTank');
            return;
        }
        
        // 移动控制回调
        this.inputManager.setActionCallback('moveUp', (type) => {
            this.inputState.up = (type === 'keydown');
        });
        
        this.inputManager.setActionCallback('moveDown', (type) => {
            this.inputState.down = (type === 'keydown');
        });
        
        this.inputManager.setActionCallback('moveLeft', (type) => {
            this.inputState.left = (type === 'keydown');
        });
        
        this.inputManager.setActionCallback('moveRight', (type) => {
            this.inputState.right = (type === 'keydown');
        });
        
        // 射击控制回调
        this.inputManager.setActionCallback('shoot', (type) => {
            if (type === 'keydown') {
                this.inputState.shoot = true;
                this.shootHeld = true;
                this.handleShoot();
            } else if (type === 'keyup') {
                this.inputState.shoot = false;
                this.shootHeld = false;
            }
        });
    }
    
    /**
     * 更新玩家坦克
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        // 调用父类更新
        super.onUpdate(deltaTime);
        
        // 更新玩家特有逻辑
        this.updateInput(deltaTime);
        this.updateAbilities(deltaTime);
        this.updateEffects(deltaTime);
        this.updatePlayerStats(deltaTime);
        
        // 处理连续射击
        if (this.autoFire && this.shootHeld) {
            this.handleShoot();
        }
    }
    
    /**
     * 更新输入处理
     * @param {number} deltaTime - 时间增量
     */
    updateInput(deltaTime) {
        if (this.destroyed || !this.inputManager) {
            return;
        }
        
        // 重置移动和转向
        this.setMoveDirection(0);
        this.setTurnDirection(0);
        
        // 处理移动输入
        let moveX = 0;
        let moveY = 0;
        
        if (this.inputState.up) moveY -= 1;
        if (this.inputState.down) moveY += 1;
        if (this.inputState.left) moveX -= 1;
        if (this.inputState.right) moveX += 1;
        
        // 处理移动
        this.handleMovement(moveX, moveY, deltaTime);
    }
    
    /**
     * 处理移动
     * @param {number} moveX - X方向输入
     * @param {number} moveY - Y方向输入
     * @param {number} deltaTime - 时间增量
     */
    handleMovement(moveX, moveY, deltaTime) {
        if (moveX === 0 && moveY === 0) {
            return;
        }
        
        // 计算目标角度
        const targetAngle = Math.atan2(moveY, moveX);
        
        // 平滑旋转到目标角度
        this.smoothRotateToAngle(targetAngle, deltaTime);
        
        // 计算移动速度（考虑对角线移动）
        let speed = this.getActualSpeed();
        if (Math.abs(moveX) > 0 && Math.abs(moveY) > 0) {
            speed *= this.diagonalSpeedFactor;
        }
        
        // 应用移动力
        const forceX = Math.cos(this.rotation) * this.acceleration;
        const forceY = Math.sin(this.rotation) * this.acceleration;
        
        this.applyForce(forceX * deltaTime, forceY * deltaTime);
        
        // 限制速度
        const currentSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2);
        if (currentSpeed > speed) {
            const scale = speed / currentSpeed;
            this.velocity.x *= scale;
            this.velocity.y *= scale;
        }
    }
    
    /**
     * 平滑旋转到目标角度
     * @param {number} targetAngle - 目标角度
     * @param {number} deltaTime - 时间增量
     */
    smoothRotateToAngle(targetAngle, deltaTime) {
        // 计算角度差
        let angleDiff = targetAngle - this.rotation;
        
        // 标准化角度差到 [-π, π] 范围
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
        
        // 如果角度差很小，直接设置
        if (Math.abs(angleDiff) < 0.1) {
            this.rotation = targetAngle;
            return;
        }
        
        // 平滑旋转
        const rotationSpeed = this.turnSpeed * 2; // 玩家坦克转向更快
        const maxRotation = rotationSpeed * deltaTime;
        
        if (Math.abs(angleDiff) <= maxRotation) {
            this.rotation = targetAngle;
        } else {
            this.rotation += Math.sign(angleDiff) * maxRotation;
        }
    }
    
    /**
     * 处理射击
     */
    handleShoot() {
        const bullet = this.shoot();
        if (bullet) {
            // 枪口闪光效果
            this.muzzleFlash = true;
            this.muzzleFlashTime = 0.1;
            
            // 轻微后坐力
            const recoilForce = 20;
            this.applyForce(-Math.cos(this.rotation) * recoilForce, 
                           -Math.sin(this.rotation) * recoilForce);
        }
    }
    
    /**
     * 更新能力系统
     * @param {number} deltaTime - 时间增量
     */
    updateAbilities(deltaTime) {
        // 更新能力冷却
        for (const [ability, timeLeft] of this.abilityCooldowns) {
            const newTime = timeLeft - deltaTime;
            if (newTime <= 0) {
                this.abilityCooldowns.delete(ability);
                this.specialAbilities[ability].available = true;
            } else {
                this.abilityCooldowns.set(ability, newTime);
            }
        }
        
        // 更新复活保护
        if (this.respawnProtection) {
            this.respawnProtectionTime -= deltaTime;
            if (this.respawnProtectionTime <= 0) {
                this.respawnProtection = false;
                this.alpha = 1.0;
            } else {
                // 闪烁效果
                this.alpha = 0.3 + 0.7 * Math.sin(this.respawnProtectionTime * 15);
            }
        }
    }
    
    /**
     * 更新视觉效果
     * @param {number} deltaTime - 时间增量
     */
    updateEffects(deltaTime) {
        // 更新枪口闪光
        if (this.muzzleFlash) {
            this.muzzleFlashTime -= deltaTime;
            if (this.muzzleFlashTime <= 0) {
                this.muzzleFlash = false;
            }
        }
    }
    
    /**
     * 更新玩家统计
     * @param {number} deltaTime - 时间增量
     */
    updatePlayerStats(deltaTime) {
        this.playerStats.survivalTime += deltaTime;
        this.playerStats.totalScore = this.score;
        
        // 计算准确率
        if (this.playerStats.shotsFired > 0) {
            this.playerStats.accuracyRate = (this.playerStats.shotsHit / this.playerStats.shotsFired) * 100;
        }
    }
    
    /**
     * 使用特殊能力
     * @param {string} ability - 能力名称
     * @returns {boolean} 是否成功使用
     */
    useSpecialAbility(ability) {
        if (!this.specialAbilities[ability] || !this.specialAbilities[ability].available) {
            return false;
        }
        
        const abilityData = this.specialAbilities[ability];
        
        switch (ability) {
            case 'rapidFire':
                this.applyPowerUp('rapidFire', abilityData.duration);
                break;
                
            case 'shield':
                this.applyPowerUp('shield', abilityData.duration);
                break;
                
            case 'speedBoost':
                this.applyPowerUp('speedBoost', abilityData.duration);
                break;
                
            default:
                return false;
        }
        
        // 设置冷却
        this.specialAbilities[ability].available = false;
        this.abilityCooldowns.set(ability, abilityData.cooldown);
        
        // 触发能力使用事件
        this.dispatchEvent('abilityUsed', { ability, cooldown: abilityData.cooldown });
        
        return true;
    }
    
    /**
     * 获得经验值
     * @param {number} amount - 经验值数量
     */
    gainExperience(amount) {
        this.experience += amount;
        
        // 检查升级
        while (this.experience >= this.experienceToNextLevel) {
            this.levelUp();
        }
        
        this.dispatchEvent('experienceGained', { amount, total: this.experience });
    }
    
    /**
     * 升级
     */
    levelUp() {
        this.experience -= this.experienceToNextLevel;
        this.level++;
        this.skillPoints++;
        this.experienceToNextLevel = Math.floor(this.experienceToNextLevel * 1.5);
        
        // 升级奖励
        this.heal(50); // 恢复生命值
        
        this.dispatchEvent('levelUp', { 
            level: this.level, 
            skillPoints: this.skillPoints,
            nextLevelExp: this.experienceToNextLevel 
        });
        
        console.log(`Player leveled up to level ${this.level}!`);
    }
    
    /**
     * 升级技能
     * @param {string} skill - 技能名称
     * @returns {boolean} 是否成功升级
     */
    upgradeSkill(skill) {
        if (this.skillPoints <= 0 || !this.skills.hasOwnProperty(skill)) {
            return false;
        }
        
        this.skillPoints--;
        this.skills[skill]++;
        
        // 应用技能效果
        this.applySkillEffects();
        
        this.dispatchEvent('skillUpgraded', { skill, level: this.skills[skill] });
        
        return true;
    }
    
    /**
     * 应用技能效果
     */
    applySkillEffects() {
        // 重新计算属性
        this.weaponDamage = 50 * this.skills.damage;
        this.maxSpeed = 200 * this.skills.speed;
        this.fireRate = 0.8 / this.skills.fireRate;
        this.maxHealth = 100 * this.skills.health;
        this.armor = (this.skills.armor - 1) * 10; // 每级减少10点伤害
        
        // 如果当前生命值比新的最大值高，调整当前生命值
        if (this.health > this.maxHealth) {
            this.health = this.maxHealth;
        }
    }
    
    /**
     * 增加分数
     * @param {number} points - 分数
     * @param {string} reason - 得分原因
     */
    addScore(points, reason = '') {
        this.score += points;
        this.gainExperience(points * 0.1); // 分数的10%转换为经验值
        
        this.dispatchEvent('scoreAdded', { points, reason, totalScore: this.score });
    }
    
    /**
     * 击杀敌人
     * @param {GameObject} enemy - 被击杀的敌人
     */
    onKillEnemy(enemy) {
        this.playerStats.enemiesKilled++;
        this.playerStats.currentCombo++;
        
        if (this.playerStats.currentCombo > this.playerStats.highestCombo) {
            this.playerStats.highestCombo = this.playerStats.currentCombo;
        }
        
        // 根据连击数计算额外分数
        const baseScore = 100;
        const comboBonus = Math.min(this.playerStats.currentCombo * 10, 500);
        const totalScore = baseScore + comboBonus;
        
        this.addScore(totalScore, `Enemy Kill (Combo x${this.playerStats.currentCombo})`);
        
        this.dispatchEvent('enemyKilled', { 
            enemy, 
            combo: this.playerStats.currentCombo,
            scoreEarned: totalScore 
        });
    }
    
    /**
     * 重置连击
     */
    resetCombo() {
        this.playerStats.currentCombo = 0;
        this.dispatchEvent('comboReset');
    }
    
    /**
     * 收集道具
     * @param {Object} powerUp - 道具对象
     */
    collectPowerUp(powerUp) {
        this.playerStats.powerUpsCollected++;
        
        // 应用道具效果
        this.applyPowerUp(powerUp.type, powerUp.duration, powerUp.effect);
        
        // 额外分数
        this.addScore(50, `Power-up: ${powerUp.type}`);
        
        this.dispatchEvent('powerUpCollected', { powerUp });
    }
    
    /**
     * 复活
     * @param {number} x - 复活位置X
     * @param {number} y - 复活位置Y
     */
    respawn(x, y) {
        if (this.lives <= 0) {
            return false;
        }
        
        this.lives--;
        this.health = this.maxHealth;
        this.destroyed = false;
        this.active = true;
        this.visible = true;
        
        this.moveTo(x, y);
        this.setVelocity(0, 0);
        this.rotation = 0;
        
        // 复活保护
        this.respawnProtection = true;
        this.respawnProtectionTime = 3.0; // 3秒无敌时间
        
        // 重置连击
        this.resetCombo();
        
        // 清理所有子弹
        this.bullets = [];
        
        this.dispatchEvent('respawn', { lives: this.lives, position: this.position });
        
        console.log(`Player respawned. Lives remaining: ${this.lives}`);
        return true;
    }
    
    /**
     * 受到伤害（重写）
     * @param {number} damage - 伤害值
     * @param {GameObject} source - 伤害来源
     */
    takeDamage(damage, source = null) {
        // 复活保护期间不受伤害
        if (this.respawnProtection) {
            return;
        }
        
        super.takeDamage(damage, source);
        
        // 被攻击时重置连击
        this.resetCombo();
    }
    
    /**
     * 玩家特有的受伤处理
     * @param {number} damage - 实际伤害
     * @param {GameObject} source - 伤害来源
     */
    onTakeDamage(damage, source) {
        super.onTakeDamage(damage, source);
        
        // 屏幕震动效果（可以通过事件通知游戏系统）
        this.dispatchEvent('screenShake', { intensity: damage * 0.1 });
    }
    
    /**
     * 渲染玩家坦克
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        // 调用父类渲染
        super.onRender(ctx);
        
        // 绘制枪口闪光
        if (this.muzzleFlash) {
            ctx.save();
            ctx.globalAlpha = this.muzzleFlashTime / 0.1;
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(this.barrelLength + 5, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        
        // 绘制生命值条
        this.renderHealthBar(ctx);
        
        // 绘制能力冷却指示器
        this.renderAbilityCooldowns(ctx);
    }
    
    /**
     * 渲染生命值条
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderHealthBar(ctx) {
        const barWidth = this.size + 10;
        const barHeight = 6;
        const barY = -this.size/2 - 15;
        
        // 背景
        ctx.fillStyle = '#333333';
        ctx.fillRect(-barWidth/2, barY, barWidth, barHeight);
        
        // 生命值
        const healthPercent = this.health / this.maxHealth;
        const healthWidth = barWidth * healthPercent;
        
        // 根据生命值变色
        if (healthPercent > 0.6) {
            ctx.fillStyle = '#2ecc71'; // 绿色
        } else if (healthPercent > 0.3) {
            ctx.fillStyle = '#f39c12'; // 橙色
        } else {
            ctx.fillStyle = '#e74c3c'; // 红色
        }
        
        ctx.fillRect(-barWidth/2, barY, healthWidth, barHeight);
        
        // 边框
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(-barWidth/2, barY, barWidth, barHeight);
    }
    
    /**
     * 渲染能力冷却指示器
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderAbilityCooldowns(ctx) {
        let offsetX = -this.size/2;
        const offsetY = this.size/2 + 10;
        const indicatorSize = 8;
        const spacing = 12;
        
        for (const [ability, data] of Object.entries(this.specialAbilities)) {
            const isAvailable = data.available;
            const cooldownPercent = this.abilityCooldowns.get(ability) || 0;
            
            // 背景圆圈
            ctx.fillStyle = isAvailable ? '#2ecc71' : '#7f8c8d';
            ctx.beginPath();
            ctx.arc(offsetX, offsetY, indicatorSize/2, 0, Math.PI * 2);
            ctx.fill();
            
            // 冷却时间指示
            if (!isAvailable && cooldownPercent > 0) {
                const cooldownAngle = (cooldownPercent / data.cooldown) * Math.PI * 2;
                ctx.fillStyle = '#e74c3c';
                ctx.beginPath();
                ctx.moveTo(offsetX, offsetY);
                ctx.arc(offsetX, offsetY, indicatorSize/2, -Math.PI/2, -Math.PI/2 + cooldownAngle);
                ctx.closePath();
                ctx.fill();
            }
            
            // 能力标识
            ctx.fillStyle = '#ffffff';
            ctx.font = '8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(ability[0].toUpperCase(), offsetX, offsetY + 2);
            
            offsetX += spacing;
        }
    }
    
    /**
     * 治疗
     * @param {number} amount - 治疗量
     */
    heal(amount) {
        const oldHealth = this.health;
        this.health = Math.min(this.maxHealth, this.health + amount);
        const actualHeal = this.health - oldHealth;
        
        if (actualHeal > 0) {
            this.dispatchEvent('healed', { amount: actualHeal, newHealth: this.health });
            
            // 触发治疗粒子效果
            const healEvent = new CustomEvent('heal', {
                detail: {
                    position: { x: this.position.x, y: this.position.y },
                    amount: actualHeal
                }
            });
            document.dispatchEvent(healEvent);
            
            console.log(`Player healed for ${actualHeal} HP`);
        }
    }
    
    /**
     * 获取玩家状态
     * @returns {Object} 玩家状态信息
     */
    getPlayerStatus() {
        return {
            ...this.getStatus(),
            lives: this.lives,
            score: this.score,
            level: this.level,
            experience: this.experience,
            experienceToNextLevel: this.experienceToNextLevel,
            skillPoints: this.skillPoints,
            skills: { ...this.skills },
            abilities: this.getAbilityStatus(),
            stats: { ...this.playerStats }
        };
    }
    
    /**
     * 获取能力状态
     * @returns {Object} 能力状态
     */
    getAbilityStatus() {
        const status = {};
        for (const [ability, data] of Object.entries(this.specialAbilities)) {
            status[ability] = {
                available: data.available,
                cooldown: this.abilityCooldowns.get(ability) || 0,
                maxCooldown: data.cooldown
            };
        }
        return status;
    }
}

export default PlayerTank;