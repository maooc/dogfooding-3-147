import * as THREE from 'three'
import { ParticleSystem } from './ParticleSystem.js'
import { Controls } from './Controls.js'

// ====================================================================
// 【模块三】主逻辑 Main
// 核心职责：初始化 Three.js 环境、场景管理、UI 事件绑定
// ====================================================================
class App {
    constructor() {
        this.container = document.getElementById('canvas-container')
        this.clock = new THREE.Clock()
        this.isInitialized = false

        this.init()
    }

    init() {
        this.createScene()      // 创建场景和雾效
        this.createCamera()     // 创建透视相机
        this.createRenderer()   // 创建高性能渲染器
        this.createParticleSystem() // 创建粒子系统
        this.createControls()   // 创建交互控制器
        this.setupUI()          // 绑定控制面板事件
        this.setupStats()       // 性能统计

        // 窗口大小变化自适应
        window.addEventListener('resize', () => this.onResize())
        
        this.isInitialized = true
        this.hideLoading()      // 隐藏加载动画
        this.animate()          // 启动渲染循环
    }

    createScene() {
        this.scene = new THREE.Scene()
        this.scene.background = new THREE.Color(0x0a0a0f)
        // 指数雾效 - 增强空间深度感
        this.scene.fog = new THREE.FogExp2(0x0a0a0f, 0.008)
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        )
        this.camera.position.set(0, 0, 60)
    }

    // ----------------------------------------------------------------
    // 渲染器性能优化点
    // ----------------------------------------------------------------
    createRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance' // 提示浏览器使用独显
        })
        // 关键优化：限制 pixelRatio，4K 屏下性能提升 4 倍
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        // 完全禁用阴影，粒子系统不需要阴影
        this.renderer.shadowMap.enabled = false
        this.container.appendChild(this.renderer.domElement)
    }

    createParticleSystem() {
        this.particleSystem = new ParticleSystem(this.scene, {
            count: 5000,
            speed: 1.0,
            size: 2.0,
            theme: 'galaxy'
        })
    }

    createControls() {
        this.controls = new Controls(
            this.camera,
            this.renderer.domElement,
            this.particleSystem
        )
    }

    setupUI() {
        const countSlider = document.getElementById('particle-count')
        const speedSlider = document.getElementById('particle-speed')
        const sizeSlider = document.getElementById('particle-size')
        const themeBtns = document.querySelectorAll('.theme-btn')

        countSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value)
            document.getElementById('count-value').textContent = value
            this.particleSystem.updateCount(value)
        })

        speedSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value)
            document.getElementById('speed-value').textContent = value.toFixed(1)
            this.particleSystem.updateSpeed(value)
        })

        sizeSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value)
            document.getElementById('size-value').textContent = value.toFixed(1)
            this.particleSystem.updateSize(value)
        })

        themeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                themeBtns.forEach(b => b.classList.remove('active'))
                btn.classList.add('active')
                this.particleSystem.updateTheme(btn.dataset.theme)
            })
        })
    }

    setupStats() {
        this.stats = { fps: 0, frames: 0, lastTime: performance.now() }
        this.statsElement = document.getElementById('stats')
    }

    updateStats() {
        this.stats.frames++
        const now = performance.now()
        
        if (now - this.stats.lastTime >= 1000) {
            this.stats.fps = Math.round(
                (this.stats.frames * 1000) / (now - this.stats.lastTime)
            )
            this.stats.frames = 0
            this.stats.lastTime = now
            
            this.statsElement.innerHTML = `
                FPS: ${this.stats.fps} | 
                Particles: ${this.particleSystem.getCount()} | 
                Draw Calls: 1
            `
        }
    }

    hideLoading() {
        setTimeout(() => {
            document.getElementById('loading').classList.add('hidden')
        }, 500)
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight
        this.camera.updateProjectionMatrix()
        this.renderer.setSize(window.innerWidth, window.innerHeight)
    }

    animate() {
        requestAnimationFrame(() => this.animate())

        const delta = this.clock.getDelta()
        const elapsed = this.clock.getElapsedTime()

        this.controls.update()
        this.particleSystem.update(delta, elapsed)
        this.renderer.render(this.scene, this.camera)
        
        this.updateStats()
    }
}

// 启动应用
new App()
