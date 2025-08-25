import EnemyTank from '../src/entities/EnemyTank.js';

/**
 * 敌方坦克AI系统测试
 */
describe('EnemyTank AI System', () => {
    let enemyTank;
    let mockGameMap;
    let mockTarget;
    
    beforeEach(() => {
        // 创建基础敌方坦克
        enemyTank = new EnemyTank(100, 100, 'basic');
        
        // 模拟地图对象
        mockGameMap = {
            canMoveTo: jest.fn(() => true),
            raycast: jest.fn(() => ({ hit: false, distance: 100 })),
            getRandomEnemySpawnPoint: jest.fn(() => ({ x: 200, y: 200 }))
        };
        
        // 模拟目标对象
        mockTarget = {
            position: { x: 150, y: 150 },
            velocity: { x: 0, y: 0 },
            hasTag: jest.fn(() => true),
            destroyed: false
        };
    });
    
    afterEach(() => {
        if (enemyTank) {
            enemyTank.destroy();
        }
    });
    
    test('应该正确初始化敌方坦克', () => {
        expect(enemyTank).toBeDefined();
        expect(enemyTank.hasTag('enemy')).toBe(true);
        expect(enemyTank.hasTag('ai')).toBe(true);
        expect(enemyTank.currentState).toBe('patrol');
        expect(enemyTank.tankType).toBe('basic');
    });
    
    test('应该正确应用不同坦克类型的配置', () => {
        const heavyTank = new EnemyTank(0, 0, 'heavy');
        const fastTank = new EnemyTank(0, 0, 'fast');
        const sniperTank = new EnemyTank(0, 0, 'sniper');
        
        // 验证重型坦克配置
        expect(heavyTank.maxHealth).toBe(150);
        expect(heavyTank.maxSpeed).toBe(80);
        expect(heavyTank.armor).toBe(20);
        
        // 验证快速坦克配置
        expect(fastTank.maxHealth).toBe(30);
        expect(fastTank.maxSpeed).toBe(200);
        expect(fastTank.fireRate).toBe(0.8);
        
        // 验证狙击坦克配置
        expect(sniperTank.weaponRange).toBe(1200);
        expect(sniperTank.accuracy).toBe(0.9);
        
        // 清理
        heavyTank.destroy();
        fastTank.destroy();
        sniperTank.destroy();
    });
    
    test('应该能够正确设置目标', () => {
        const targets = [mockTarget];
        
        enemyTank.setTargets(targets);
        
        expect(enemyTank.target).toBe(mockTarget);
    });
    
    test('应该能够执行状态转换', () => {
        expect(enemyTank.currentState).toBe('patrol');
        
        // 设置目标并检测到目标
        enemyTank.target = mockTarget;
        enemyTank.canSeeTarget = jest.fn(() => true);
        enemyTank.distanceTo = jest.fn(() => 100); // 在攻击范围内
        
        // 模拟决策
        enemyTank.makeDecision();
        
        expect(enemyTank.currentState).toBe('attack');
    });
    
    test('应该能够从巡逻状态转换到追击状态', () => {
        enemyTank.target = mockTarget;
        enemyTank.canSeeTarget = jest.fn(() => true);
        enemyTank.distanceTo = jest.fn(() => 300); // 超出攻击范围但在追击范围内
        
        enemyTank.makeDecision();
        
        expect(enemyTank.currentState).toBe('chase');
    });
    
    test('应该能够生成巡逻点', () => {
        enemyTank.generatePatrolPoints();
        
        expect(enemyTank.patrolPoints).toHaveLength(4);
        expect(enemyTank.currentPatrolIndex).toBe(0);
        
        // 验证巡逻点围绕坦克位置分布
        enemyTank.patrolPoints.forEach(point => {
            const distance = Math.sqrt(
                Math.pow(point.x - enemyTank.position.x, 2) + 
                Math.pow(point.y - enemyTank.position.y, 2)
            );
            expect(distance).toBeCloseTo(150, 0); // 巡逻半径为150
        });
    });
    
    test('应该能够预测目标位置', () => {
        const movingTarget = {
            position: { x: 100, y: 100 },
            velocity: { x: 50, y: 0 } // 向右移动
        };
        
        enemyTank.distanceTo = jest.fn(() => 200);
        enemyTank.bulletSpeed = 400;
        
        const predictedPos = enemyTank.predictTargetPosition(movingTarget);
        
        // 子弹到达时间 = 距离 / 子弹速度 = 200 / 400 = 0.5秒
        // 预测位置 = 当前位置 + 速度 * 时间 = 100 + 50 * 0.5 = 125
        expect(predictedPos.x).toBeCloseTo(125, 1);
        expect(predictedPos.y).toBe(100);
    });
    
    test('应该能够处理避障状态', () => {
        enemyTank.changeState('avoid');
        
        expect(enemyTank.currentState).toBe('avoid');
        expect(enemyTank.avoidTimer).toBeGreaterThan(0);
    });
    
    test('应该能够响应伤害并设置攻击者为目标', () => {
        const attacker = {
            hasTag: jest.fn(() => true),
            position: { x: 200, y: 200 }
        };
        
        // 模拟受到伤害
        enemyTank.onTakeDamage(25, attacker);
        
        expect(enemyTank.target).toBe(attacker);
        expect(enemyTank.currentState).toBe('chase');
        expect(enemyTank.aggressionLevel).toBeGreaterThan(0.7); // 初始值增加了0.1
    });
    
    test('应该能够设置障碍检测结果', () => {
        enemyTank.setObstacleResult(true);
        
        expect(enemyTank.currentState).toBe('avoid');
    });
    
    test('应该在搜索状态超时后返回巡逻', () => {
        enemyTank.changeState('search');
        enemyTank.stateTimer = 6.0; // 超过5秒限制
        
        enemyTank.makeDecision();
        
        expect(enemyTank.currentState).toBe('patrol');
    });
    
    test('应该能够获取AI状态信息', () => {
        const aiStatus = enemyTank.getAIStatus();
        
        expect(aiStatus).toHaveProperty('currentState');
        expect(aiStatus).toHaveProperty('tankType');
        expect(aiStatus).toHaveProperty('hasTarget');
        expect(aiStatus).toHaveProperty('aggressionLevel');
        expect(aiStatus).toHaveProperty('patrolPoints');
        
        expect(aiStatus.currentState).toBe('patrol');
        expect(aiStatus.tankType).toBe('basic');
        expect(aiStatus.hasTarget).toBe(false);
    });
    
    test('应该能够使用工厂方法创建不同类型的敌方坦克', () => {
        const basicTank = EnemyTank.createEnemyTank('basic', 0, 0);
        const heavyTank = EnemyTank.createEnemyTank('heavy', 50, 50);
        
        expect(basicTank.tankType).toBe('basic');
        expect(heavyTank.tankType).toBe('heavy');
        
        expect(basicTank.position.x).toBe(0);
        expect(heavyTank.position.x).toBe(50);
        
        // 清理
        basicTank.destroy();
        heavyTank.destroy();
    });
});