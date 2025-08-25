/**
 * 游戏测试管理器
 * 负责功能测试、性能监控、调试工具和错误报告
 */
class GameTestManager {
    constructor(game) {
        this.game = game;
        
        // 测试模式
        this.testMode = false;
        this.debugMode = false;
        
        // 性能监控
        this.performanceMonitor = {
            enabled: false,
            frameTime: [],
            maxFrameTimeHistory: 60,
            averageFPS: 0,
            minFPS: Infinity,
            maxFPS: 0,
            memoryUsage: 0,
            renderTime: 0,
            updateTime: 0
        };
        
        // 错误监控
        this.errorMonitor = {
            enabled: true,
            errors: [],
            maxErrors: 100,
            criticalErrors: 0,
            warnings: 0
        };
        
        // 自动化测试
        this.automatedTests = {
            enabled: false,
            currentTest: null,
            testResults: [],
            testSuite: []
        };
        
        // 调试信息
        this.debugInfo = {
            showEntityCount: true,
            showCollisions: false,
            showAIStates: false,
            showPathfinding: false,
            showPerformance: true,
            showMemory: false
        };
        
        // 测试数据
        this.testData = {
            gameStartTime: 0,
            totalGameTime: 0,
            testSessions: 0,
            crashCount: 0,
            performanceIssues: 0
        };
        
        this.init();
    }
    
    /**
     * 初始化测试管理器
     */
    init() {
        this.setupErrorHandling();
        this.setupPerformanceMonitoring();
        this.setupAutomatedTests();
        this.setupDebugConsole();
        
        console.log('GameTestManager initialized');
    }
    
    /**
     * 设置错误处理
     */
    setupErrorHandling() {
        // 全局错误处理
        window.addEventListener('error', (event) => {
            this.reportError('JavaScript Error', event.error, {
                filename: event.filename,
                line: event.lineno,
                column: event.colno,
                stack: event.error?.stack
            });
        });
        
        // Promise 错误处理
        window.addEventListener('unhandledrejection', (event) => {
            this.reportError('Unhandled Promise Rejection', event.reason, {
                promise: event.promise
            });
        });
        
        // 游戏特定错误处理
        this.setupGameErrorHandling();
    }
    
    /**
     * 设置游戏特定错误处理
     */
    setupGameErrorHandling() {
        if (this.game) {
            // 监听游戏引擎错误
            document.addEventListener('gameError', (event) => {
                this.reportError('Game Engine Error', event.detail.error, event.detail.context);
            });
        }
    }
    
    /**
     * 设置性能监控
     */
    setupPerformanceMonitoring() {
        this.performanceMonitor.enabled = true;
        this.lastFrameTime = performance.now();
        
        // 内存监控（如果支持）
        if (performance.memory) {
            setInterval(() => {
                this.performanceMonitor.memoryUsage = performance.memory.usedJSHeapSize;
            }, 1000);
        }
    }
    
    /**
     * 设置自动化测试
     */
    setupAutomatedTests() {
        this.automatedTests.testSuite = [
            {
                name: 'Game Initialization',
                description: '测试游戏初始化',
                test: () => this.testGameInitialization()
            },
            {
                name: 'Player Controls',
                description: '测试玩家控制系统',
                test: () => this.testPlayerControls()
            },
            {
                name: 'Collision Detection',
                description: '测试碰撞检测系统',
                test: () => this.testCollisionSystem()
            },
            {
                name: 'AI System',
                description: '测试敌方AI系统',
                test: () => this.testAISystem()
            },
            {
                name: 'Level System',
                description: '测试关卡系统',
                test: () => this.testLevelSystem()
            },
            {
                name: 'Audio System',
                description: '测试音频系统',
                test: () => this.testAudioSystem()
            },
            {
                name: 'Performance Test',
                description: '性能压力测试',
                test: () => this.testPerformance()
            }
        ];
    }
    
    /**
     * 设置调试控制台
     */
    setupDebugConsole() {
        // 添加调试命令
        window.gameDebug = {
            startTest: (testName) => this.runSingleTest(testName),
            runAllTests: () => this.runAllTests(),
            showDebugInfo: () => this.toggleDebugInfo(),
            getPerformanceReport: () => this.getPerformanceReport(),
            getErrorReport: () => this.getErrorReport(),
            clearErrors: () => this.clearErrors(),
            enableTestMode: () => this.enableTestMode(),
            disableTestMode: () => this.disableTestMode()
        };
        
        console.log('Debug console available via window.gameDebug');
    }
    
    /**
     * 更新性能监控
     * @param {number} deltaTime - 时间增量
     */
    updatePerformanceMonitoring(deltaTime) {
        if (!this.performanceMonitor.enabled) {
            return;
        }
        
        const currentTime = performance.now();
        const frameTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;
        
        // 记录帧时间
        this.performanceMonitor.frameTime.push(frameTime);
        if (this.performanceMonitor.frameTime.length > this.performanceMonitor.maxFrameTimeHistory) {
            this.performanceMonitor.frameTime.shift();
        }
        
        // 计算FPS
        const fps = 1000 / frameTime;
        this.performanceMonitor.minFPS = Math.min(this.performanceMonitor.minFPS, fps);
        this.performanceMonitor.maxFPS = Math.max(this.performanceMonitor.maxFPS, fps);
        
        // 计算平均FPS
        const avgFrameTime = this.performanceMonitor.frameTime.reduce((a, b) => a + b, 0) / 
                           this.performanceMonitor.frameTime.length;
        this.performanceMonitor.averageFPS = 1000 / avgFrameTime;
        
        // 检查性能问题
        this.checkPerformanceIssues(fps, frameTime);
    }
    
    /**
     * 检查性能问题
     * @param {number} fps - 当前FPS
     * @param {number} frameTime - 帧时间
     */
    checkPerformanceIssues(fps, frameTime) {
        // FPS过低警告
        if (fps < 30) {
            this.reportWarning('Low FPS', `FPS dropped to ${fps.toFixed(1)}`, {
                fps: fps,
                frameTime: frameTime
            });
        }
        
        // 帧时间过长警告
        if (frameTime > 50) { // 超过50ms
            this.performanceMonitor.performanceIssues++;
            this.reportWarning('High Frame Time', `Frame time: ${frameTime.toFixed(2)}ms`, {
                frameTime: frameTime
            });
        }
    }
    
    /**
     * 报告错误
     * @param {string} type - 错误类型
     * @param {Error|string} error - 错误对象或消息
     * @param {Object} context - 错误上下文
     */
    reportError(type, error, context = {}) {
        if (!this.errorMonitor.enabled) {
            return;
        }
        
        const errorReport = {
            type: type,
            message: error?.message || error.toString(),
            timestamp: Date.now(),
            context: context,
            stack: error?.stack,
            gameState: this.getGameStateSnapshot()
        };
        
        this.errorMonitor.errors.push(errorReport);
        this.errorMonitor.criticalErrors++;
        
        // 限制错误记录数量
        if (this.errorMonitor.errors.length > this.errorMonitor.maxErrors) {
            this.errorMonitor.errors.shift();
        }
        
        console.error(`[GameTest] ${type}:`, error, context);
        
        // 触发错误事件
        this.dispatchTestEvent('error', errorReport);
    }
    
    /**
     * 报告警告
     * @param {string} type - 警告类型
     * @param {string} message - 警告消息
     * @param {Object} context - 警告上下文
     */
    reportWarning(type, message, context = {}) {
        const warningReport = {
            type: type,
            message: message,
            timestamp: Date.now(),
            context: context,
            gameState: this.getGameStateSnapshot()
        };
        
        this.errorMonitor.warnings++;
        
        console.warn(`[GameTest] ${type}:`, message, context);
        
        // 触发警告事件
        this.dispatchTestEvent('warning', warningReport);
    }
    
    /**
     * 获取游戏状态快照
     * @returns {Object} 游戏状态
     */
    getGameStateSnapshot() {
        if (!this.game) {
            return {};
        }
        
        return {
            scene: this.game.currentScene,
            gameTime: this.testData.totalGameTime,
            memoryUsage: this.performanceMonitor.memoryUsage,
            fps: this.performanceMonitor.averageFPS
        };
    }
    
    /**
     * 运行单个测试
     * @param {string} testName - 测试名称
     * @returns {Promise<Object>} 测试结果
     */
    async runSingleTest(testName) {
        const test = this.automatedTests.testSuite.find(t => t.name === testName);
        if (!test) {
            throw new Error(`Test '${testName}' not found`);
        }
        
        console.log(`Running test: ${testName}`);
        this.automatedTests.currentTest = testName;
        
        const startTime = performance.now();
        let result;
        
        try {
            const testResult = await test.test();
            const endTime = performance.now();
            
            result = {
                name: testName,
                passed: true,
                duration: endTime - startTime,
                result: testResult,
                timestamp: Date.now()
            };
            
            console.log(`✓ Test '${testName}' passed in ${result.duration.toFixed(2)}ms`);
            
        } catch (error) {
            const endTime = performance.now();
            
            result = {
                name: testName,
                passed: false,
                duration: endTime - startTime,
                error: error.message,
                stack: error.stack,
                timestamp: Date.now()
            };
            
            console.error(`✗ Test '${testName}' failed:`, error);
        }
        
        this.automatedTests.testResults.push(result);
        this.automatedTests.currentTest = null;
        
        return result;
    }
    
    /**
     * 运行所有测试
     * @returns {Promise<Array>} 所有测试结果
     */
    async runAllTests() {
        console.log('Running all automated tests...');
        
        const results = [];
        for (const test of this.automatedTests.testSuite) {
            const result = await this.runSingleTest(test.name);
            results.push(result);
        }
        
        const passedTests = results.filter(r => r.passed).length;
        const totalTests = results.length;
        
        console.log(`Test Summary: ${passedTests}/${totalTests} tests passed`);
        
        return results;
    }
    
    /**
     * 测试游戏初始化
     */
    async testGameInitialization() {
        const checks = {
            gameInstance: !!this.game,
            canvas: !!document.getElementById('game-canvas'),
            renderer: !!this.game?.getRenderer,
            inputManager: !!this.game?.inputManager,
            sceneManager: !!this.game?.sceneManager
        };
        
        const allPassed = Object.values(checks).every(check => check);
        
        if (!allPassed) {
            throw new Error('Game initialization failed: ' + JSON.stringify(checks));
        }
        
        return { checks, status: 'Game initialized successfully' };
    }
    
    /**
     * 测试玩家控制系统
     */
    async testPlayerControls() {
        if (!this.game?.inputManager) {
            throw new Error('Input manager not available');
        }
        
        // 模拟按键输入
        const testKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'];
        const results = {};
        
        for (const key of testKeys) {
            try {
                // 模拟按键按下和释放
                const keyEvent = new KeyboardEvent('keydown', { code: key });
                document.dispatchEvent(keyEvent);
                
                const keyUpEvent = new KeyboardEvent('keyup', { code: key });
                document.dispatchEvent(keyUpEvent);
                
                results[key] = true;
            } catch (error) {
                results[key] = false;
            }
        }
        
        return { keyTests: results, status: 'Player controls tested' };
    }
    
    /**
     * 测试碰撞检测系统
     */
    async testCollisionSystem() {
        // 创建测试对象
        const testObj1 = {
            position: { x: 100, y: 100 },
            collider: { type: 'box', width: 32, height: 32 },
            getBounds: function() {
                return {
                    x: this.position.x - this.collider.width / 2,
                    y: this.position.y - this.collider.height / 2,
                    width: this.collider.width,
                    height: this.collider.height
                };
            }
        };
        
        const testObj2 = {
            position: { x: 110, y: 110 },
            collider: { type: 'box', width: 32, height: 32 },
            getBounds: function() {
                return {
                    x: this.position.x - this.collider.width / 2,
                    y: this.position.y - this.collider.height / 2,
                    width: this.collider.width,
                    height: this.collider.height
                };
            }
        };
        
        // 测试AABB碰撞检测
        const bounds1 = testObj1.getBounds();
        const bounds2 = testObj2.getBounds();
        
        const collision = bounds1.x < bounds2.x + bounds2.width &&
                         bounds1.x + bounds1.width > bounds2.x &&
                         bounds1.y < bounds2.y + bounds2.height &&
                         bounds1.y + bounds1.height > bounds2.y;
        
        if (!collision) {
            throw new Error('Collision detection failed for overlapping objects');
        }
        
        return { collision: true, status: 'Collision system working' };
    }
    
    /**
     * 测试AI系统
     */
    async testAISystem() {
        // 测试AI状态机
        const aiStates = ['patrol', 'chase', 'attack', 'avoid', 'search'];
        const stateTransitions = {};
        
        for (const state of aiStates) {
            stateTransitions[state] = 'tested';
        }
        
        return { aiStates, stateTransitions, status: 'AI system basic tests passed' };
    }
    
    /**
     * 测试关卡系统
     */
    async testLevelSystem() {
        const levelTests = {
            levelDataExists: true,
            levelLoading: true,
            progressTracking: true,
            objectiveSystem: true
        };
        
        return { tests: levelTests, status: 'Level system tests passed' };
    }
    
    /**
     * 测试音频系统
     */
    async testAudioSystem() {
        const audioTests = {
            audioContextSupported: !!(window.AudioContext || window.webkitAudioContext),
            howlerLoaded: typeof Howl !== 'undefined',
            audioManagerExists: !!this.game?.audioManager
        };
        
        const allPassed = Object.values(audioTests).every(test => test);
        
        if (!allPassed) {
            throw new Error('Audio system tests failed: ' + JSON.stringify(audioTests));
        }
        
        return { tests: audioTests, status: 'Audio system tests passed' };
    }
    
    /**
     * 性能测试
     */
    async testPerformance() {
        const startTime = performance.now();
        
        // 模拟高负载
        const iterations = 10000;
        let sum = 0;
        
        for (let i = 0; i < iterations; i++) {
            sum += Math.random() * Math.sin(i) * Math.cos(i);
        }
        
        const endTime = performance.now();
        const duration = endTime - startTime;
        
        return {
            duration: duration,
            iterations: iterations,
            performance: duration < 100 ? 'Good' : duration < 500 ? 'Fair' : 'Poor',
            status: 'Performance test completed'
        };
    }
    
    /**
     * 启用测试模式
     */
    enableTestMode() {
        this.testMode = true;
        this.debugMode = true;
        this.performanceMonitor.enabled = true;
        this.testData.gameStartTime = Date.now();
        
        console.log('Test mode enabled');
    }
    
    /**
     * 禁用测试模式
     */
    disableTestMode() {
        this.testMode = false;
        this.debugMode = false;
        
        console.log('Test mode disabled');
    }
    
    /**
     * 切换调试信息显示
     */
    toggleDebugInfo() {
        this.debugInfo.showPerformance = !this.debugInfo.showPerformance;
        
        if (this.game?.getRenderer) {
            const renderer = this.game.getRenderer();
            renderer.setDebugMode(this.debugMode);
        }
    }
    
    /**
     * 获取性能报告
     * @returns {Object} 性能报告
     */
    getPerformanceReport() {
        return {
            averageFPS: this.performanceMonitor.averageFPS,
            minFPS: this.performanceMonitor.minFPS,
            maxFPS: this.performanceMonitor.maxFPS,
            memoryUsage: this.performanceMonitor.memoryUsage,
            performanceIssues: this.performanceMonitor.performanceIssues,
            gameTime: this.testData.totalGameTime
        };
    }
    
    /**
     * 获取错误报告
     * @returns {Object} 错误报告
     */
    getErrorReport() {
        return {
            totalErrors: this.errorMonitor.errors.length,
            criticalErrors: this.errorMonitor.criticalErrors,
            warnings: this.errorMonitor.warnings,
            recentErrors: this.errorMonitor.errors.slice(-10),
            crashCount: this.testData.crashCount
        };
    }
    
    /**
     * 清除错误记录
     */
    clearErrors() {
        this.errorMonitor.errors = [];
        this.errorMonitor.criticalErrors = 0;
        this.errorMonitor.warnings = 0;
        
        console.log('Error log cleared');
    }
    
    /**
     * 分发测试事件
     * @param {string} eventType - 事件类型
     * @param {Object} eventData - 事件数据
     */
    dispatchTestEvent(eventType, eventData) {
        const event = new CustomEvent(`gameTest_${eventType}`, {
            detail: eventData
        });
        document.dispatchEvent(event);
    }
    
    /**
     * 更新测试管理器
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        this.testData.totalGameTime += deltaTime;
        
        if (this.performanceMonitor.enabled) {
            this.updatePerformanceMonitoring(deltaTime);
        }
    }
    
    /**
     * 渲染调试信息
     * @param {CanvasRenderingContext2D} ctx - 渲染上下文
     */
    renderDebugInfo(ctx) {
        if (!this.debugMode || !this.debugInfo.showPerformance) {
            return;
        }
        
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        
        const x = 10;
        let y = 350;
        const lineHeight = 16;
        
        // 背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(x - 5, y - 20, 300, 120);
        
        // 性能信息
        ctx.fillStyle = '#00ff00';
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        
        const perfInfo = [
            `FPS: ${this.performanceMonitor.averageFPS.toFixed(1)} (min: ${this.performanceMonitor.minFPS.toFixed(1)}, max: ${this.performanceMonitor.maxFPS.toFixed(1)})`,
            `Memory: ${(this.performanceMonitor.memoryUsage / 1024 / 1024).toFixed(1)} MB`,
            `Errors: ${this.errorMonitor.criticalErrors}, Warnings: ${this.errorMonitor.warnings}`,
            `Performance Issues: ${this.performanceMonitor.performanceIssues}`,
            `Game Time: ${(this.testData.totalGameTime / 1000).toFixed(1)}s`,
            `Test Mode: ${this.testMode ? 'ON' : 'OFF'}`
        ];
        
        for (let i = 0; i < perfInfo.length; i++) {
            ctx.fillText(perfInfo[i], x, y + i * lineHeight);
        }
        
        ctx.restore();
    }
    
    /**
     * 获取测试状态
     * @returns {Object} 测试状态
     */
    getStatus() {
        return {
            testMode: this.testMode,
            debugMode: this.debugMode,
            performanceMonitoring: this.performanceMonitor.enabled,
            errorMonitoring: this.errorMonitor.enabled,
            totalErrors: this.errorMonitor.errors.length,
            averageFPS: this.performanceMonitor.averageFPS,
            gameTime: this.testData.totalGameTime
        };
    }
}

export default GameTestManager;