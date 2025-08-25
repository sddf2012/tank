import GameObject from '../entities/GameObject.js';
import Tank from '../entities/Tank.js';
import PlayerTank from '../entities/PlayerTank.js';
import Bullet from '../entities/Bullet.js';
import CollisionSystem from '../systems/CollisionSystem.js';

/**
 * 测试套件：坦克世界游戏核心功能测试
 */
describe('Tank World Game - Core Functionality', () => {
    
    describe('GameObject', () => {
        let gameObject;
        
        beforeEach(() => {
            gameObject = new GameObject(100, 200);
        });
        
        test('should create with correct initial position', () => {
            expect(gameObject.position.x).toBe(100);
            expect(gameObject.position.y).toBe(200);
        });
        
        test('should have unique ID', () => {
            const obj2 = new GameObject();
            expect(gameObject.id).toBeDefined();
            expect(obj2.id).toBeDefined();
            expect(gameObject.id).not.toBe(obj2.id);
        });
        
        test('should handle movement correctly', () => {
            gameObject.moveTo(300, 400);
            expect(gameObject.position.x).toBe(300);
            expect(gameObject.position.y).toBe(400);
            
            gameObject.moveBy(50, -100);
            expect(gameObject.position.x).toBe(350);
            expect(gameObject.position.y).toBe(300);
        });
        
        test('should handle damage and health', () => {
            expect(gameObject.health).toBe(100);
            expect(gameObject.maxHealth).toBe(100);
            
            gameObject.takeDamage(30);
            expect(gameObject.health).toBe(70);
            
            gameObject.heal(20);
            expect(gameObject.health).toBe(90);
            
            gameObject.takeDamage(200);
            expect(gameObject.health).toBe(0);
            expect(gameObject.destroyed).toBe(true);
        });
        
        test('should handle tags correctly', () => {
            gameObject.addTag('enemy');
            gameObject.addTag('tank');
            
            expect(gameObject.hasTag('enemy')).toBe(true);
            expect(gameObject.hasTag('tank')).toBe(true);
            expect(gameObject.hasTag('player')).toBe(false);
            
            gameObject.removeTag('enemy');
            expect(gameObject.hasTag('enemy')).toBe(false);
        });
    });
    
    describe('Tank', () => {
        let tank;
        
        beforeEach(() => {
            tank = new Tank(0, 0);
        });
        
        test('should create with tank-specific properties', () => {
            expect(tank.hasTag('tank')).toBe(true);
            expect(tank.maxSpeed).toBeGreaterThan(0);
            expect(tank.weaponDamage).toBeGreaterThan(0);
            expect(tank.bullets).toEqual([]);
        });
        
        test('should handle movement direction', () => {
            tank.setMoveDirection(1);
            expect(tank.moveDirection).toBe(1);
            
            tank.setMoveDirection(-1);
            expect(tank.moveDirection).toBe(-1);
            
            tank.setMoveDirection(0);
            expect(tank.moveDirection).toBe(0);
        });
        
        test('should handle turning', () => {
            tank.setTurnDirection(1);
            expect(tank.turnDirection).toBe(1);
            
            tank.stopTurning();
            expect(tank.turnDirection).toBe(0);
        });
        
        test('should be able to shoot', () => {
            const initialBulletCount = tank.bullets.length;
            const bullet = tank.shoot();
            
            expect(bullet).toBeDefined();
            expect(tank.bullets.length).toBe(initialBulletCount + 1);
            expect(bullet.owner).toBe(tank);
        });
        
        test('should respect fire rate', () => {
            tank.shoot(); // 第一发子弹
            const secondBullet = tank.shoot(); // 立即尝试第二发
            
            // 由于火力间隔限制，第二发应该失败
            expect(secondBullet).toBeNull();
        });
        
        test('should apply power-ups correctly', () => {
            tank.applyPowerUp('speedBoost', 10, { multiplier: 1.5 });
            expect(tank.powerUps.has('speedBoost')).toBe(true);
            
            tank.applyPowerUp('health', 0, { amount: 50 });
            expect(tank.health).toBe(tank.maxHealth); // 应该是满血
        });
    });
    
    describe('PlayerTank', () => {
        let playerTank;
        let mockInputManager;
        
        beforeEach(() => {
            playerTank = new PlayerTank(100, 100);
            
            // 模拟输入管理器
            mockInputManager = {
                setActionCallback: jest.fn(),
                update: jest.fn(),
                isActionPressed: jest.fn(),
                isActionActive: jest.fn()
            };
            
            playerTank.setInputManager(mockInputManager);
        });
        
        test('should create with player-specific properties', () => {
            expect(playerTank.hasTag('player')).toBe(true);
            expect(playerTank.lives).toBe(3);
            expect(playerTank.score).toBe(0);
            expect(playerTank.level).toBe(1);
        });
        
        test('should setup input callbacks', () => {
            expect(mockInputManager.setActionCallback).toHaveBeenCalled();
            expect(mockInputManager.setActionCallback).toHaveBeenCalledWith('moveUp', expect.any(Function));
            expect(mockInputManager.setActionCallback).toHaveBeenCalledWith('shoot', expect.any(Function));
        });
        
        test('should handle scoring', () => {
            const initialScore = playerTank.score;
            const initialExp = playerTank.experience;
            
            playerTank.addScore(1000, 'test score');
            
            expect(playerTank.score).toBe(initialScore + 1000);
            expect(playerTank.experience).toBeGreaterThan(initialExp);
        });
        
        test('should handle enemy kills', () => {
            const mockEnemy = { id: 'enemy1' };
            const initialScore = playerTank.score;
            
            playerTank.onKillEnemy(mockEnemy);
            
            expect(playerTank.score).toBeGreaterThan(initialScore);
            expect(playerTank.playerStats.enemiesKilled).toBe(1);
            expect(playerTank.playerStats.currentCombo).toBe(1);
        });
        
        test('should handle respawning', () => {
            playerTank.health = 0;
            playerTank.destroyed = true;
            
            const success = playerTank.respawn(200, 300);
            
            expect(success).toBe(true);
            expect(playerTank.position.x).toBe(200);
            expect(playerTank.position.y).toBe(300);
            expect(playerTank.health).toBe(playerTank.maxHealth);
            expect(playerTank.destroyed).toBe(false);
            expect(playerTank.lives).toBe(2);
        });
        
        test('should use special abilities', () => {
            const success = playerTank.useSpecialAbility('rapidFire');
            
            expect(success).toBe(true);
            expect(playerTank.powerUps.has('rapidFire')).toBe(true);
            expect(playerTank.specialAbilities.rapidFire.available).toBe(false);
        });
    });
    
    describe('Bullet', () => {
        let bullet;
        let mockOwner;
        
        beforeEach(() => {
            mockOwner = {
                position: { x: 0, y: 0 },
                hasTag: jest.fn(() => false)
            };
            
            bullet = new Bullet(100, 100, 0, {
                damage: 50,
                speed: 400,
                owner: mockOwner
            });
        });
        
        test('should create with correct properties', () => {
            expect(bullet.position.x).toBe(100);
            expect(bullet.position.y).toBe(100);
            expect(bullet.damage).toBe(50);
            expect(bullet.speed).toBe(400);
            expect(bullet.owner).toBe(mockOwner);
        });
        
        test('should move correctly', () => {
            const initialX = bullet.position.x;
            const deltaTime = 0.1; // 100ms
            
            bullet.update(deltaTime);
            
            // 子弹应该向右移动（rotation = 0）
            expect(bullet.position.x).toBeGreaterThan(initialX);
        });
        
        test('should be destroyed when exceeding range', () => {
            bullet.distanceTraveled = bullet.maxRange + 1;
            bullet.update(0.1);
            
            expect(bullet.destroyed).toBe(true);
        });
        
        test('should hit targets correctly', () => {
            const mockTarget = {
                id: 'target1',
                destroyed: false,
                active: true,
                hasTag: jest.fn(() => false),
                takeDamage: jest.fn()
            };
            
            const hitResult = bullet.hit(mockTarget);
            
            expect(hitResult).toBe(true);
            expect(mockTarget.takeDamage).toHaveBeenCalledWith(50, bullet);
        });
        
        test('should create different bullet types', () => {
            const normalBullet = Bullet.createBullet('normal', 0, 0, 0);
            const piercingBullet = Bullet.createBullet('piercing', 0, 0, 0);
            const explosiveBullet = Bullet.createBullet('explosive', 0, 0, 0);
            
            expect(normalBullet.bulletType).toBe('normal');
            expect(piercingBullet.bulletType).toBe('piercing');
            expect(piercingBullet.piercing).toBe(true);
            expect(explosiveBullet.bulletType).toBe('explosive');
            expect(explosiveBullet.explosive).toBe(true);
        });
    });
    
    describe('CollisionSystem', () => {
        let collisionSystem;
        let obj1, obj2;
        
        beforeEach(() => {
            collisionSystem = new CollisionSystem(1000, 1000, 100);
            
            obj1 = new GameObject(100, 100);
            obj1.collider = { type: 'box', width: 32, height: 32 };
            obj1.layer = 'tanks';
            
            obj2 = new GameObject(120, 120);
            obj2.collider = { type: 'box', width: 32, height: 32 };
            obj2.layer = 'tanks';
        });
        
        test('should detect AABB collision', () => {
            const isColliding = collisionSystem.checkAABBCollision(obj1, obj2);
            expect(isColliding).toBe(true);
        });
        
        test('should not detect collision when objects are apart', () => {
            obj2.moveTo(200, 200);
            const isColliding = collisionSystem.checkAABBCollision(obj1, obj2);
            expect(isColliding).toBe(false);
        });
        
        test('should update spatial grid correctly', () => {
            const gameObjects = [obj1, obj2];
            collisionSystem.update(gameObjects, 0.016);
            
            expect(obj1._gridIndices).toBeDefined();
            expect(obj2._gridIndices).toBeDefined();
        });
        
        test('should perform raycast correctly', () => {
            const start = { x: 0, y: 100 };
            const end = { x: 200, y: 100 };
            const gameObjects = [obj1];
            
            const result = collisionSystem.raycast(start, end, gameObjects);
            
            expect(result.hit).toBe(true);
            expect(result.object).toBe(obj1);
        });
        
        test('should register and execute collision callbacks', () => {
            const callback = jest.fn();
            collisionSystem.registerCollisionCallback('GameObject', 'GameObject', callback);
            
            const gameObjects = [obj1, obj2];
            collisionSystem.update(gameObjects, 0.016);
            
            expect(callback).toHaveBeenCalled();
        });
    });
    
    describe('Integration Tests', () => {
        let playerTank, bullet, collisionSystem;
        
        beforeEach(() => {
            playerTank = new PlayerTank(100, 100);
            collisionSystem = new CollisionSystem(1000, 1000, 100);
        });
        
        test('should create and update bullet from tank', () => {
            bullet = playerTank.shoot();
            
            expect(bullet).toBeDefined();
            expect(bullet.owner).toBe(playerTank);
            
            const initialX = bullet.position.x;
            bullet.update(0.1);
            
            expect(bullet.position.x).not.toBe(initialX);
        });
        
        test('should handle tank movement with collision system', () => {
            playerTank.setMoveDirection(1);
            
            const initialX = playerTank.position.x;
            playerTank.update(0.1);
            
            expect(playerTank.position.x).not.toBe(initialX);
            expect(playerTank.isMoving).toBe(true);
        });
        
        test('should integrate collision detection with game objects', () => {
            const bullet = playerTank.shoot();
            const enemyTank = new Tank(bullet.position.x + 50, bullet.position.y);
            enemyTank.addTag('enemy');
            
            const gameObjects = [playerTank, bullet, enemyTank];
            
            // 移动子弹使其接近敌方坦克
            bullet.position.x = enemyTank.position.x - 10;
            
            collisionSystem.update(gameObjects, 0.016);
            
            // 验证系统能够处理复杂的对象交互
            expect(collisionSystem.getStats().totalChecks).toBeGreaterThan(0);
        });
    });
});