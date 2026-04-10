/**
 * 主程序入口 - 3D 粒子可视化应用
 * 整合粒子系统、交互控制和 UI 面板
 */
class ParticleVisualization {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.loader = document.getElementById('loader');
        this.fpsElement = document.getElementById('fps-value');
        this.tooltip = document.getElementById('particle-tooltip');
        this.tooltipId = document.getElementById('tooltip-id');
        this.tooltipEnergy = document.getElementById('tooltip-energy');
        
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.fps = 60;
        this.isRunning = true;
        this.clock = new THREE.Clock();
        
        this.init();
    }
    
    init() {
        this.initRenderer();
        this.initScene();
        this.initCamera();
        this.initParticleSystem();
        this.initInteraction();
        this.initUI();
        
        setTimeout(() => this.loader.classList.add('hidden'), 500);
        this.animate();
    }
    
    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: true
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x050505, 1);
        this.renderer.shadowMap.enabled = false;
        this.renderer.autoClear = true;
        
        this.container.appendChild(this.renderer.domElement);
    }
    
    initScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x050505, 0.008);
    }
    
    initCamera() {
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 40, 100);
        this.camera.lookAt(0, 0, 0);
    }
    
    initParticleSystem() {
        this.particleSystem = new ParticleSystem(this.scene, {
            maxCount: 8000,
            initialCount: 3000,
            speed: 1.0,
            theme: 'galaxy'
        });
    }
    
    initInteraction() {
        this.interaction = new InteractionManager(
            this.camera,
            this.renderer,
            this.particleSystem,
            {
                hoverRadius: 2,
                onParticleHover: this.onParticleHover.bind(this),
                onParticleLeave: this.onParticleLeave.bind(this)
            }
        );
    }
    
    initUI() {
        document.getElementById('particle-count').addEventListener('input', (e) => {
            document.getElementById('count-value').textContent = e.target.value;
            this.particleSystem.setCount(parseInt(e.target.value));
        });
        
        document.getElementById('particle-speed').addEventListener('input', (e) => {
            document.getElementById('speed-value').textContent = parseFloat(e.target.value).toFixed(1);
            this.particleSystem.setSpeed(parseFloat(e.target.value));
        });
        
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.particleSystem.setTheme(btn.dataset.theme);
            });
        });
    }
    
    onParticleHover(index, x, y) {
        this.tooltipId.textContent = `#${index}`;
        this.tooltipEnergy.textContent = `${this.particleSystem.getEnergy(index).toFixed(1)}%`;
        this.tooltip.style.left = `${x}px`;
        this.tooltip.style.top = `${y}px`;
        this.tooltip.classList.add('visible');
        this.container.style.cursor = 'pointer';
    }
    
    onParticleLeave() {
        this.tooltip.classList.remove('visible');
        this.container.style.cursor = 'default';
    }
    
    updateFPS() {
        this.frameCount++;
        const currentTime = performance.now();
        if (currentTime - this.lastTime >= 1000) {
            this.fpsElement.textContent = Math.round((this.frameCount * 1000) / (currentTime - this.lastTime));
            this.frameCount = 0;
            this.lastTime = currentTime;
        }
    }
    
    animate() {
        if (!this.isRunning) return;
        requestAnimationFrame(this.animate.bind(this));
        
        const deltaTime = this.clock.getDelta();
        const elapsedTime = this.clock.getElapsedTime();
        
        this.particleSystem.update(deltaTime, elapsedTime);
        this.interaction.update();
        this.renderer.render(this.scene, this.camera);
        this.updateFPS();
    }
    
    dispose() {
        this.isRunning = false;
        this.particleSystem.dispose();
        this.interaction.dispose();
        this.renderer.dispose();
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    window.particleApp = new ParticleVisualization();
});
