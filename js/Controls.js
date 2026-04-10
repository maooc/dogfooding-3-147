import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

// ====================================================================
// 【模块二】交互控制 Controls
// 核心职责：OrbitControls 视角控制、射线检测悬停交互
// ====================================================================
export class Controls {
    constructor(camera, domElement, particleSystem) {
        this.camera = camera
        this.domElement = domElement
        this.particleSystem = particleSystem

        // 射线检测组件 - GPU 拾取优化
        this.raycaster = new THREE.Raycaster()
        this.mouse = new THREE.Vector2()
        this.hoveredParticle = null
        this.infoPanel = document.getElementById('particle-info')

        this.initOrbitControls()   // 初始化视角控制器
        this.initHoverInteraction() // 初始化粒子悬停
    }

    // ----------------------------------------------------------------
    // 使用官方 OrbitControls，不重复造轮子
    // 阻尼效果让交互有物理惯性，体验更好
    // ----------------------------------------------------------------
    initOrbitControls() {
        this.orbitControls = new OrbitControls(this.camera, this.domElement)
        
        this.orbitControls.enableDamping = true      // 开启阻尼惯性
        this.orbitControls.dampingFactor = 0.05      // 阻尼系数，越小越滑
        this.orbitControls.minDistance = 15          // 最小缩放距离
        this.orbitControls.maxDistance = 150         // 最大缩放距离
        this.orbitControls.enablePan = true          // 中键平移
        this.orbitControls.autoRotate = false        // 默认不自动旋转
    }

    initHoverInteraction() {
        this.domElement.addEventListener('mousemove', (e) => this.onMouseMove(e))
        this.domElement.addEventListener('mouseleave', () => this.hideInfo())
    }

    onMouseMove(event) {
        const rect = this.domElement.getBoundingClientRect()
        
        // 鼠标坐标归一化到 Three.js 裁剪空间 [-1, 1]
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

        this.updateRaycast(event)
    }

    // ----------------------------------------------------------------
    // 射线检测 - GPU 加速粒子拾取
    // Three.js 内部对 Points 有专门优化的射线检测
    // ----------------------------------------------------------------
    updateRaycast(event) {
        const points = this.particleSystem.getPoints()
        
        // 从鼠标位置发射射线
        this.raycaster.setFromCamera(this.mouse, this.camera)
        
        // 射线与粒子求交，性能优化：只检测第一个命中
        const intersects = this.raycaster.intersectObject(points)

        if (intersects.length > 0) {
            const intersection = intersects[0]
            const index = intersection.index
            
            // 命中不同粒子才更新 UI，避免重绘
            if (index !== undefined && index !== this.hoveredParticle) {
                this.hoveredParticle = index
                this.showInfo(index, event)
            } else if (index === this.hoveredParticle) {
                this.updateInfoPosition(event)
            }
        } else {
            this.hideInfo()
        }
    }

    showInfo(index, event) {
        const positions = this.particleSystem.positions
        const colors = this.particleSystem.colors
        const lifetimes = this.particleSystem.lifetimes

        const i3 = index * 3
        const x = positions[i3].toFixed(2)
        const y = positions[i3 + 1].toFixed(2)
        const z = positions[i3 + 2].toFixed(2)
        
        const r = Math.round(colors[i3] * 255)
        const g = Math.round(colors[i3 + 1] * 255)
        const b = Math.round(colors[i3 + 2] * 255)
        
        const life = (lifetimes[index] * 100).toFixed(0)

        const colorHex = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)

        this.infoPanel.innerHTML = `
            <div><span class="info-label">粒子 ID:</span> #${index}</div>
            <div><span class="info-label">位置:</span> (${x}, ${y}, ${z})</div>
            <div><span class="info-label">颜色:</span> <span style="color:${colorHex}">${colorHex.toUpperCase()}</span></div>
            <div><span class="info-label">生命周期:</span> ${life}%</div>
        `

        this.infoPanel.style.display = 'block'
        this.updateInfoPosition(event)
    }

    updateInfoPosition(event) {
        // 智能定位，避免面板超出屏幕边界
        const x = event.clientX + 15
        const y = event.clientY + 15

        const panelWidth = 200
        const panelHeight = 100
        
        const maxX = window.innerWidth - panelWidth
        const maxY = window.innerHeight - panelHeight

        this.infoPanel.style.left = Math.min(x, maxX) + 'px'
        this.infoPanel.style.top = Math.min(y, maxY) + 'px'
    }

    hideInfo() {
        this.hoveredParticle = null
        this.infoPanel.style.display = 'none'
    }

    update() {
        this.orbitControls.update()
    }
}
