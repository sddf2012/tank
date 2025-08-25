import Tank from './Tank.js';

// AI状态枚举
const AIState = {
    PATROL: 'patrol',
    CHASE: 'chase', 
    ATTACK: 'attack',
    AVOID: 'avoid',
    SEARCH: 'search'
};

/**
 * 敌方坦克AI类
 * 实现基于状态机的智能敌方坦克行为
 */
class EnemyTank extends Tank {
    constructor(x = 0, y = 0, tankType = 'basic') {
        super(x, y);
        
        // AI坦克标签
        this.addTag('enemy');
        this.addTag('ai');
        this.removeTag('player');
        
        // 坦克类型配置
        this.tankType = tankType;
        this.applyTankTypeConfig();
        
        // AI状态机
        this.currentState = AIState.PATROL;
        this.previousState = null;
        this.stateTimer = 0;
        this.stateData = {};
        
        // AI参数
        this.aggressionLevel = 0.7; // 攻击性（0-1）
        this.accuracy = 0.6; // 射击精度（0-1）
        this.reactionTime = 0.3; // 反应时间（秒）
        this.alertRadius = 250; // 警戒半径
        this.chaseDistance = 400; // 追击距离
        this.attackRange = 200; // 攻击范围
        
        // 目标跟踪
        this.target = null;
        this.lastSeenTarget = null;
        this.lastSeenTime = 0;
        this.searchTime = 0;
        
        // 巡逻系统
        this.patrolPoints = [];
        this.currentPatrolIndex = 0;
        this.patrolSpeed = 0.5; // 巡逻速度倍数
        
        // 避障系统
        this.obstacleAvoidance = true;
        this.avoidDirection = 0;
        this.avoidTimer = 0;
        
        // 决策计时器
        this.decisionTimer = 0;
        this.decisionInterval = 0.1; // 决策频率
        
        // 初始化巡逻点（延迟初始化，等待 position 确定）
        this.patrolPointsInitialized = false;
        
        console.log(`EnemyTank created: type=${tankType}, state=${this.currentState}`);
    }
    
    /**
     * 应用坦克类型配置
     */
    applyTankTypeConfig() {
        const configs = {
            basic: {
                color: '#ff4444',
                maxHealth: 50,
                maxSpeed: 120,
                weaponDamage: 40,
                fireRate: 1.5,
                aggressionLevel: 0.5,
                accuracy: 0.5
            },
            heavy: {
                color: '#444444', 
                maxHealth: 150,
                maxSpeed: 80,
                weaponDamage: 80,
                fireRate: 2.0,
                armor: 20,
                aggressionLevel: 0.8,
                accuracy: 0.7
            },
            fast: {
                color: '#44ff44',
                maxHealth: 30,
                maxSpeed: 200,
                weaponDamage: 30,
                fireRate: 0.8,
                aggressionLevel: 0.6,
                accuracy: 0.4
            },
            sniper: {
                color: '#4444ff',
                maxHealth: 60,
                maxSpeed: 100,
                weaponDamage: 100,
                fireRate: 3.0,
                weaponRange: 1200,
                aggressionLevel: 0.3,
                accuracy: 0.9
            }
        };
        
        const config = configs[this.tankType] || configs.basic;
        
        // 应用配置
        Object.assign(this, config);
        this.health = this.maxHealth;
    }
    
    /**
     * 更新AI坦克
     * @param {number} deltaTime - 时间增量
     */
    onUpdate(deltaTime) {
        super.onUpdate(deltaTime);
        
        if (this.destroyed) return;
        
        // 初始化巡逻点（如果还未初始化）
        if (!this.patrolPointsInitialized) {
            this.generatePatrolPoints();
            this.patrolPointsInitialized = true;
        }
        
        // 更新计时器
        this.stateTimer += deltaTime;
        this.decisionTimer += deltaTime;
        
        // 扫描目标
        this.scanForTargets();
        
        // 执行AI决策
        if (this.decisionTimer >= this.decisionInterval) {
            this.makeDecision();
            this.decisionTimer = 0;
        }
        
        // 执行当前状态
        this.executeCurrentState(deltaTime);
        
        // 避障处理
        this.handleObstacleAvoidance(deltaTime);
    }
    
    /**
     * 扫描目标
     */
    scanForTargets() {
        // 这里需要从游戏场景获取可攻击目标
        // 暂时使用事件系统请求目标信息
        this.dispatchEvent('requestTargets', {
            position: this.position,
            range: this.alertRadius,
            requester: this
        });
    }
    
    /**
     * 设置目标列表（由游戏场景响应）
     * @param {Array} targets - 目标列表
     */
    setTargets(targets) {
        const validTargets = targets.filter(target => 
            target && !target.destroyed && 
            target.hasTag && target.hasTag('player') &&
            this.distanceTo(target) <= this.alertRadius
        );
        
        if (validTargets.length > 0) {
            // 选择最近的目标
            this.target = validTargets.reduce((closest, current) => 
                this.distanceTo(current) < this.distanceTo(closest) ? current : closest
            );
            
            if (this.canSeeTarget(this.target)) {
                this.lastSeenTarget = { ...this.target.position };
                this.lastSeenTime = Date.now();
            }
        } else if (this.target && this.distanceTo(this.target) > this.chaseDistance) {
            this.target = null;
        }
    }
    
    /**
     * AI决策
     */
    makeDecision() {
        const oldState = this.currentState;
        
        // 状态转换逻辑
        switch (this.currentState) {
            case AIState.PATROL:
                if (this.target && this.canSeeTarget(this.target)) {
                    if (this.distanceTo(this.target) <= this.attackRange) {
                        this.changeState(AIState.ATTACK);
                    } else {
                        this.changeState(AIState.CHASE);
                    }
                }
                break;
                
            case AIState.CHASE:
                if (!this.target) {
                    this.changeState(AIState.SEARCH);
                } else if (this.distanceTo(this.target) <= this.attackRange) {
                    this.changeState(AIState.ATTACK);
                } else if (this.distanceTo(this.target) > this.chaseDistance) {
                    this.changeState(AIState.PATROL);
                }
                break;
                
            case AIState.ATTACK:
                if (!this.target || this.distanceTo(this.target) > this.attackRange * 1.5) {
                    this.changeState(AIState.CHASE);
                }
                break;
                
            case AIState.SEARCH:
                if (this.target && this.canSeeTarget(this.target)) {
                    this.changeState(AIState.CHASE);
                } else if (this.stateTimer > 5.0) { // 搜索5秒后回到巡逻
                    this.changeState(AIState.PATROL);
                }
                break;
                
            case AIState.AVOID:
                if (this.avoidTimer <= 0) {
                    this.changeState(this.previousState || AIState.PATROL);
                }
                break;
        }
        
        if (oldState !== this.currentState) {
            console.log(`EnemyTank state changed: ${oldState} -> ${this.currentState}`);
        }
    }
    
    /**
     * 改变AI状态
     * @param {string} newState - 新状态
     */
    changeState(newState) {
        this.previousState = this.currentState;
        this.currentState = newState;
        this.stateTimer = 0;
        this.stateData = {};
        
        // 状态进入处理
        this.onStateEnter(newState);
    }
    
    /**
     * 状态进入处理
     * @param {string} state - 进入的状态
     */
    onStateEnter(state) {
        switch (state) {
            case AIState.PATROL:
                this.generatePatrolPoints();
                break;
                
            case AIState.SEARCH:
                this.searchTime = 0;
                if (this.lastSeenTarget) {
                    this.stateData.searchPoint = { ...this.lastSeenTarget };
                }
                break;
                
            case AIState.AVOID:
                this.avoidTimer = 1.0 + Math.random() * 1.0;
                this.avoidDirection = Math.random() * Math.PI * 2;
                break;
        }
    }
    
    /**
     * 执行当前状态
     * @param {number} deltaTime - 时间增量
     */
    executeCurrentState(deltaTime) {
        switch (this.currentState) {
            case AIState.PATROL:
                this.executePatrol(deltaTime);
                break;
                
            case AIState.CHASE:
                this.executeChase(deltaTime);
                break;
                
            case AIState.ATTACK:
                this.executeAttack(deltaTime);
                break;
                
            case AIState.SEARCH:
                this.executeSearch(deltaTime);
                break;
                
            case AIState.AVOID:
                this.executeAvoid(deltaTime);
                break;
        }
    }
    
    /**
     * 执行巡逻行为
     * @param {number} deltaTime - 时间增量
     */
    executePatrol(deltaTime) {
        // 检查巡逻点是否已初始化
        if (!this.patrolPoints || this.patrolPoints.length === 0) {
            this.generatePatrolPoints();
            return;
        }
        
        // 检查当前巡逻索引的有效性
        if (this.currentPatrolIndex >= this.patrolPoints.length) {
            this.currentPatrolIndex = 0;
        }
        
        const targetPoint = this.patrolPoints[this.currentPatrolIndex];
        
        // 检查目标点的有效性
        if (!targetPoint) {
            console.warn('Invalid patrol point at index', this.currentPatrolIndex);
            this.generatePatrolPoints();
            return;
        }
        
        const distance = this.distanceTo(targetPoint);
        
        if (distance < 30) {
            // 到达巡逻点，选择下一个
            this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
        } else {
            // 向巡逻点移动
            this.moveToTarget(targetPoint, this.patrolSpeed);
        }
    }
    
    /**
     * 执行追击行为
     * @param {number} deltaTime - 时间增量
     */
    executeChase(deltaTime) {
        if (!this.target) return;
        
        this.moveToTarget(this.target.position, 1.0);
        
        // 尝试射击
        if (this.canSeeTarget(this.target) && this.canShoot()) {
            this.aimAndShoot(this.target);
        }
    }
    
    /**
     * 执行攻击行为
     * @param {number} deltaTime - 时间增量
     */
    executeAttack(deltaTime) {
        if (!this.target) return;
        
        // 停止移动，专注攻击
        this.stopMoving();
        this.stopTurning();
        
        // 瞄准并射击
        if (this.canSeeTarget(this.target)) {
            this.aimAndShoot(this.target);
        }
    }
    
    /**
     * 执行搜索行为
     * @param {number} deltaTime - 时间增量
     */
    executeSearch(deltaTime) {
        this.searchTime += deltaTime;
        
        if (this.stateData.searchPoint) {
            const distance = this.distanceTo(this.stateData.searchPoint);
            
            if (distance > 50) {
                this.moveToTarget(this.stateData.searchPoint, 0.8);
            } else {
                // 到达搜索点，进行旋转搜索
                this.setTurnDirection(1);
            }
        } else {
            // 随机搜索
            this.setTurnDirection(Math.random() < 0.5 ? -1 : 1);
        }
    }
    
    /**
     * 执行避障行为
     * @param {number} deltaTime - 时间增量
     */
    executeAvoid(deltaTime) {
        this.avoidTimer -= deltaTime;
        
        // 向避障方向移动
        const targetAngle = this.avoidDirection;
        this.rotateToAngle(targetAngle);
        
        if (Math.abs(this.rotation - targetAngle) < 0.1) {
            this.moveForward();
        }
    }
    
    /**
     * 移动到目标位置
     * @param {Object} targetPos - 目标位置
     * @param {number} speedMultiplier - 速度倍数
     */
    moveToTarget(targetPos, speedMultiplier = 1.0) {
        const targetAngle = this.angleTo(targetPos);
        this.rotateToAngle(targetAngle);
        
        // 当角度接近时开始移动
        const angleDiff = Math.abs(this.rotation - targetAngle);
        if (angleDiff < Math.PI / 4) {
            this.setMoveDirection(speedMultiplier);
        } else {
            this.stopMoving();
        }
    }
    
    /**
     * 旋转到指定角度
     * @param {number} targetAngle - 目标角度
     */
    rotateToAngle(targetAngle) {
        let angleDiff = targetAngle - this.rotation;
        
        // 标准化角度差
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
        
        if (Math.abs(angleDiff) > 0.05) {
            this.setTurnDirection(angleDiff > 0 ? 1 : -1);
        } else {
            this.stopTurning();
        }
    }
    
    /**
     * 瞄准并射击
     * @param {GameObject} target - 目标
     */
    aimAndShoot(target) {
        if (!target || !this.canShoot()) return;
        
        // 预测目标位置
        const predictedPos = this.predictTargetPosition(target);
        const targetAngle = Math.atan2(
            predictedPos.y - this.position.y,
            predictedPos.x - this.position.x
        );
        
        // 添加精度误差
        const accuracyError = (1 - this.accuracy) * (Math.random() - 0.5) * 0.3;
        const aimAngle = targetAngle + accuracyError;
        
        // 检查瞄准角度是否接近
        let angleDiff = Math.abs(aimAngle - this.rotation);
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        angleDiff = Math.abs(angleDiff);
        
        if (angleDiff < 0.1) {
            // 射击
            this.shoot();
        } else {
            // 继续瞄准
            this.rotateToAngle(aimAngle);
        }
    }
    
    /**
     * 预测目标位置
     * @param {GameObject} target - 目标
     * @returns {Object} 预测位置
     */
    predictTargetPosition(target) {
        if (!target.velocity) {
            return { ...target.position };
        }
        
        const distance = this.distanceTo(target);
        const bulletTravelTime = distance / this.bulletSpeed;
        
        return {
            x: target.position.x + target.velocity.x * bulletTravelTime,
            y: target.position.y + target.velocity.y * bulletTravelTime
        };
    }
    
    /**
     * 生成巡逻点
     */
    generatePatrolPoints() {
        this.patrolPoints = [];
        const baseX = this.position.x;
        const baseY = this.position.y;
        const radius = 150;
        
        // 生成4个巡逻点
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            this.patrolPoints.push({
                x: baseX + Math.cos(angle) * radius,
                y: baseY + Math.sin(angle) * radius
            });
        }
        
        this.currentPatrolIndex = 0;
    }
    
    /**
     * 处理避障
     * @param {number} deltaTime - 时间增量
     */
    handleObstacleAvoidance(deltaTime) {
        if (!this.obstacleAvoidance || this.currentState === AIState.AVOID) return;
        
        // 简单的前方障碍检测
        const checkDistance = 60;
        const frontX = this.position.x + Math.cos(this.rotation) * checkDistance;
        const frontY = this.position.y + Math.sin(this.rotation) * checkDistance;
        
        // 通过事件请求障碍检测
        this.dispatchEvent('requestObstacleCheck', {
            fromX: this.position.x,
            fromY: this.position.y,
            toX: frontX,
            toY: frontY,
            requester: this
        });
    }
    
    /**
     * 设置障碍检测结果
     * @param {boolean} hasObstacle - 是否有障碍
     */
    setObstacleResult(hasObstacle) {
        if (hasObstacle && this.currentState !== AIState.AVOID) {
            this.changeState(AIState.AVOID);
        }
    }
    
    /**
     * 受到伤害时的AI反应
     * @param {number} damage - 伤害值
     * @param {GameObject} source - 伤害来源
     */
    onTakeDamage(damage, source) {
        super.onTakeDamage(damage, source);
        
        // 如果被攻击且没有目标，将攻击者设为目标
        if (!this.target && source && source.hasTag && source.hasTag('player')) {
            this.target = source;
            this.changeState(AIState.CHASE);
        }
        
        // 增加攻击性
        this.aggressionLevel = Math.min(1.0, this.aggressionLevel + 0.1);
    }
    
    /**
     * 渲染敌方坦克
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    onRender(ctx) {
        // 调用父类渲染
        super.onRender(ctx);
        
        // 添加AI状态指示器（调试用）
        if (this.game && this.game.debugMode) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.currentState, 0, -this.size/2 - 10);
            
            // 绘制视野范围
            ctx.strokeStyle = '#ff000040';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, this.alertRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    /**
     * 获取AI状态信息
     * @returns {Object} AI状态信息
     */
    getAIStatus() {
        return {
            ...this.getStatus(),
            currentState: this.currentState,
            tankType: this.tankType,
            hasTarget: !!this.target,
            targetDistance: this.target ? this.distanceTo(this.target) : null,
            aggressionLevel: this.aggressionLevel,
            patrolPoints: this.patrolPoints.length
        };
    }
    
    /**
     * 创建特定类型的敌方坦克
     * @param {string} type - 坦克类型
     * @param {number} x - X坐标
     * @param {number} y - Y坐标
     * @returns {EnemyTank} 敌方坦克实例
     */
    static createEnemyTank(type, x, y) {
        return new EnemyTank(x, y, type);
    }
}

export default EnemyTank;