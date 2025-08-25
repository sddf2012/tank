import PowerUp from '../src/entities/PowerUp.js';
import PowerUpManager from '../src/systems/PowerUpManager.js';

/**
 * 道具系统测试
 */
describe('PowerUp System', () => {
    describe('PowerUp Entity', () => {
        let powerUp;
        let mockPlayer;
        
        beforeEach(() => {
            powerUp = new PowerUp(100, 100, PowerUp.Type.HEALTH);
            
            mockPlayer = {
                destroyed: false,
                heal: jest.fn(),
                applyPowerUp: jest.fn(),
                constructor: { name: 'PlayerTank' }
            };
        });
        
        afterEach(() => {
            if (powerUp) {
                powerUp.destroy();
            }
        });
        
        test('应该正确初始化道具', () => {
            expect(powerUp).toBeDefined();
            expect(powerUp.powerUpType).toBe('health');
            expect(powerUp.hasTag('powerup')).toBe(true);
            expect(powerUp.collected).toBe(false);
            expect(powerUp.color).toBe('#ff4444');
        });
        
        test('应该正确应用不同道具类型的配置', () => {
            const healthPowerUp = new PowerUp(0, 0, PowerUp.Type.HEALTH);
            const armorPowerUp = new PowerUp(0, 0, PowerUp.Type.ARMOR);
            const speedPowerUp = new PowerUp(0, 0, PowerUp.Type.SPEED);
            
            expect(healthPowerUp.value).toBe(50);
            expect(healthPowerUp.duration).toBe(0);
            
            expect(armorPowerUp.value).toBe(25);
            expect(armorPowerUp.duration).toBe(15);
            
            expect(speedPowerUp.value).toBe(1.5);
            expect(speedPowerUp.duration).toBe(10);
            
            // 清理
            healthPowerUp.destroy();
            armorPowerUp.destroy();
            speedPowerUp.destroy();
        });
        
        test('应该能够被玩家收集', () => {
            const result = powerUp.collect(mockPlayer);
            
            expect(result).toBe(true);
            expect(powerUp.collected).toBe(true);
            expect(powerUp.destroyed).toBe(true);
            expect(mockPlayer.heal).toHaveBeenCalledWith(50);
        });
        
        test('已收集的道具不能再次收集', () => {
            powerUp.collect(mockPlayer);
            const result = powerUp.collect(mockPlayer);
            
            expect(result).toBe(false);
        });
        
        test('应该随时间老化并最终消失', () => {
            const originalLifeTime = powerUp.lifeTime;
            powerUp.lifeTime = 1; // 1秒生命周期
            
            powerUp.update(0.5); // 更新0.5秒
            expect(powerUp.destroyed).toBe(false);
            
            powerUp.update(0.6); // 总共1.1秒，超过生命周期
            expect(powerUp.destroyed).toBe(true);
        });
        
        test('应该在快过期时闪烁', () => {
            powerUp.lifeTime = 10;
            powerUp.blinkTime = 5;
            
            powerUp.update(6); // 进入闪烁阶段
            expect(powerUp.alpha).toBeLessThan(1);
        });
        
        test('应该能够创建随机道具', () => {
            const randomPowerUp = PowerUp.createRandomPowerUp(200, 200);
            
            expect(randomPowerUp).toBeInstanceOf(PowerUp);
            expect(randomPowerUp.position.x).toBe(200);
            expect(randomPowerUp.position.y).toBe(200);
            expect(Object.values(PowerUp.Type)).toContain(randomPowerUp.powerUpType);
            
            randomPowerUp.destroy();
        });
        
        test('应该正确应用护甲道具效果', () => {
            const armorPowerUp = new PowerUp(0, 0, PowerUp.Type.ARMOR);
            armorPowerUp.collect(mockPlayer);
            
            expect(mockPlayer.applyPowerUp).toHaveBeenCalledWith(
                'armor', 
                15, 
                { armor: 25 }
            );
            
            armorPowerUp.destroy();
        });
        
        test('应该正确应用速度道具效果', () => {
            const speedPowerUp = new PowerUp(0, 0, PowerUp.Type.SPEED);
            speedPowerUp.collect(mockPlayer);
            
            expect(mockPlayer.applyPowerUp).toHaveBeenCalledWith(
                'speedBoost', 
                10, 
                { multiplier: 1.5 }
            );
            
            speedPowerUp.destroy();
        });
    });
    
    describe('PowerUpManager', () => {
        let manager;
        let mockGameMap;
        
        beforeEach(() => {
            mockGameMap = {
                powerUpSpawnPoints: [
                    { x: 100, y: 100 },
                    { x: 200, y: 200 },
                    { x: 300, y: 300 }
                ],
                getRandomPowerUpSpawnPoint: jest.fn(() => ({ x: 150, y: 150 })),
                canMoveTo: jest.fn(() => true)
            };
            
            manager = new PowerUpManager(mockGameMap);
        });
        
        afterEach(() => {
            if (manager) {
                manager.clearAll();
            }
        });
        
        test('应该正确初始化道具管理器', () => {
            expect(manager).toBeDefined();
            expect(manager.powerUps).toEqual([]);
            expect(manager.spawnInterval).toBe(8.0);
            expect(manager.maxPowerUps).toBe(5);
        });
        
        test('应该能够生成随机道具', () => {
            const powerUp = manager.spawnRandomPowerUp();
            
            expect(powerUp).toBeInstanceOf(PowerUp);
            expect(manager.powerUps).toContain(powerUp);
            expect(manager.powerUps.length).toBe(1);
        });
        
        test('应该遵守最大道具数量限制', () => {
            manager.maxPowerUps = 2;
            
            manager.spawnRandomPowerUp();
            manager.spawnRandomPowerUp();
            const thirdPowerUp = manager.spawnPowerUp('health', 400, 400);
            
            expect(thirdPowerUp).toBeNull();
            expect(manager.powerUps.length).toBe(2);
        });
        
        test('应该能够检测道具收集', () => {
            const powerUp = manager.spawnPowerUp('health', 100, 100);
            const mockCollector = {
                position: { x: 105, y: 105 }, // 接近道具
                collider: { radius: 20 },
                destroyed: false
            };
            
            powerUp.collect = jest.fn(() => true);
            
            manager.checkCollection(mockCollector);
            
            expect(powerUp.collect).toHaveBeenCalledWith(mockCollector);
        });
        
        test('应该能够清理已销毁的道具', () => {
            const powerUp1 = manager.spawnPowerUp('health', 100, 100);
            const powerUp2 = manager.spawnPowerUp('armor', 200, 200);
            
            powerUp1.destroy();
            manager.cleanup();
            
            expect(manager.powerUps).toContain(powerUp2);
            expect(manager.powerUps).not.toContain(powerUp1);
            expect(manager.powerUps.length).toBe(1);
        });
        
        test('应该根据时间间隔生成道具', () => {
            manager.spawnTimer = 0;
            
            // 未达到生成间隔
            manager.update(4);
            expect(manager.shouldSpawnPowerUp()).toBe(false);
            
            // 达到生成间隔
            manager.update(5);
            expect(manager.shouldSpawnPowerUp()).toBe(true);
        });
        
        test('应该能够找到有效的生成点', () => {
            const spawnPoint = manager.findValidSpawnPoint();
            
            expect(spawnPoint).toBeDefined();
            expect(spawnPoint.x).toBeDefined();
            expect(spawnPoint.y).toBeDefined();
        });
        
        test('应该验证生成点的有效性', () => {
            // 添加一个道具
            manager.spawnPowerUp('health', 100, 100);
            
            // 测试距离太近的点
            const tooClose = { x: 110, y: 110 };
            expect(manager.isValidSpawnPoint(tooClose)).toBe(false);
            
            // 测试距离足够的点
            const farEnough = { x: 300, y: 300 };
            expect(manager.isValidSpawnPoint(farEnough)).toBe(true);
        });
        
        test('应该能够设置生成配置', () => {
            const newConfig = {
                spawnInterval: 5.0,
                maxPowerUps: 3,
                spawnProbabilities: {
                    common: 0.5,
                    uncommon: 0.3,
                    rare: 0.2
                }
            };
            
            manager.setSpawnConfig(newConfig);
            
            expect(manager.spawnInterval).toBe(5.0);
            expect(manager.maxPowerUps).toBe(3);
            expect(manager.spawnProbabilities.rare).toBe(0.2);
        });
        
        test('应该能够获取管理器状态', () => {
            manager.spawnPowerUp('health', 100, 100);
            manager.spawnTimer = 3;
            
            const status = manager.getStatus();
            
            expect(status.activePowerUps).toBe(1);
            expect(status.maxPowerUps).toBe(5);
            expect(status.spawnTimer).toBe(3);
            expect(status.nextSpawnIn).toBe(5); // 8 - 3 = 5
        });
        
        test('应该能够清除所有道具', () => {
            manager.spawnPowerUp('health', 100, 100);
            manager.spawnPowerUp('armor', 200, 200);
            
            expect(manager.powerUps.length).toBe(2);
            
            manager.clearAll();
            
            expect(manager.powerUps.length).toBe(0);
        });
    });
});