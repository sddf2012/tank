/**
 * Jest测试环境设置
 * 为坦克世界游戏测试提供必要的模拟和配置
 */

// 模拟Canvas API
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    value: () => {
        return {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            scale: jest.fn(),
            fillRect: jest.fn(),
            strokeRect: jest.fn(),
            fillText: jest.fn(),
            beginPath: jest.fn(),
            closePath: jest.fn(),
            moveTo: jest.fn(),
            lineTo: jest.fn(),
            arc: jest.fn(),
            fill: jest.fn(),
            stroke: jest.fn(),
            createLinearGradient: jest.fn(() => ({
                addColorStop: jest.fn()
            })),
            createRadialGradient: jest.fn(() => ({
                addColorStop: jest.fn()
            })),
            setTransform: jest.fn(),
            clearRect: jest.fn(),
            globalAlpha: 1,
            fillStyle: '#000000',
            strokeStyle: '#000000',
            lineWidth: 1,
            font: '10px sans-serif',
            textAlign: 'start'
        };
    }
});

// 模拟requestAnimationFrame
global.requestAnimationFrame = jest.fn((callback) => {
    return setTimeout(callback, 16); // 模拟60fps
});

// 模拟cancelAnimationFrame
global.cancelAnimationFrame = jest.fn((id) => {
    clearTimeout(id);
});

// 模拟performance API
if (!global.performance) {
    global.performance = {
        now: jest.fn(() => Date.now())
    };
}

// 模拟localStorage
const localStorageMock = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
    length: 0,
    key: jest.fn()
};

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock
});

// 模拟window对象的其他属性
Object.defineProperty(window, 'devicePixelRatio', {
    value: 1
});

// 模拟DOM事件
Object.defineProperty(document, 'addEventListener', {
    value: jest.fn()
});

Object.defineProperty(document, 'removeEventListener', {
    value: jest.fn()
});

// 模拟CustomEvent
global.CustomEvent = jest.fn().mockImplementation((event, params) => {
    return {
        type: event,
        detail: params?.detail,
        preventDefault: jest.fn(),
        stopPropagation: jest.fn()
    };
});

// 设置测试超时
jest.setTimeout(10000);

// 全局测试实用工具
global.testUtils = {
    /**
     * 等待指定时间
     * @param {number} ms - 毫秒数
     */
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
    
    /**
     * 创建模拟的游戏对象
     * @param {Object} overrides - 覆盖属性
     */
    createMockGameObject: (overrides = {}) => {
        return {
            id: 'mock-' + Math.random().toString(36).substr(2, 9),
            position: { x: 0, y: 0 },
            rotation: 0,
            scale: { x: 1, y: 1 },
            active: true,
            visible: true,
            destroyed: false,
            health: 100,
            maxHealth: 100,
            collider: { type: 'box', width: 32, height: 32 },
            layer: 'default',
            tags: new Set(),
            hasTag: function(tag) { return this.tags.has(tag); },
            addTag: function(tag) { this.tags.add(tag); },
            removeTag: function(tag) { this.tags.delete(tag); },
            getBounds: function() {
                return {
                    x: this.position.x - this.collider.width / 2,
                    y: this.position.y - this.collider.height / 2,
                    width: this.collider.width,
                    height: this.collider.height
                };
            },
            update: jest.fn(),
            render: jest.fn(),
            destroy: jest.fn(() => { this.destroyed = true; }),
            dispatchEvent: jest.fn(),
            ...overrides
        };
    },
    
    /**
     * 创建模拟的输入管理器
     */
    createMockInputManager: () => {
        return {
            keys: new Map(),
            mouse: { x: 0, y: 0, leftButton: false, rightButton: false },
            setActionCallback: jest.fn(),
            removeActionCallback: jest.fn(),
            isKeyDown: jest.fn(),
            isKeyPressed: jest.fn(),
            isActionActive: jest.fn(),
            isActionPressed: jest.fn(),
            update: jest.fn(),
            startListening: jest.fn(),
            stopListening: jest.fn(),
            cleanup: jest.fn()
        };
    },
    
    /**
     * 创建模拟的渲染上下文
     */
    createMockRenderContext: () => {
        return {
            save: jest.fn(),
            restore: jest.fn(),
            translate: jest.fn(),
            rotate: jest.fn(),
            scale: jest.fn(),
            fillRect: jest.fn(),
            strokeRect: jest.fn(),
            fillText: jest.fn(),
            beginPath: jest.fn(),
            closePath: jest.fn(),
            moveTo: jest.fn(),
            lineTo: jest.fn(),
            arc: jest.fn(),
            fill: jest.fn(),
            stroke: jest.fn(),
            setTransform: jest.fn(),
            clearRect: jest.fn(),
            globalAlpha: 1,
            fillStyle: '#000000',
            strokeStyle: '#000000',
            lineWidth: 1,
            font: '10px sans-serif',
            textAlign: 'start'
        };
    }
};

console.log('Jest test environment setup completed');