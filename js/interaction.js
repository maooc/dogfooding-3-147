/**
 * 交互控制模块 - 处理相机控制和粒子悬停检测
 */
class InteractionManager {
    constructor(camera, renderer, particleSystem, options = {}) {
        this.camera = camera;
        this.renderer = renderer;
        this.particleSystem = particleSystem;
        this.container = renderer.domElement;
        
        this.hoverRadius = options.hoverRadius || 2;
        this.onParticleHover = options.onParticleHover || (() => {});
        this.onParticleLeave = options.onParticleLeave || (() => {});
        
        this.hoveredParticle = null;
        this.mouse = new THREE.Vector2();
        
        this.initControls();
        this.initEventListeners();
    }
    
    initControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.container);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enablePan = false;
        this.controls.minDistance = 20;
        this.controls.maxDistance = 200;
        this.controls.zoomSpeed = 0.8;
        this.controls.enableKeys = false;
    }
    
    initEventListeners() {
        this.container.addEventListener('mousemove', this.onMouseMove.bind(this), { passive: true });
        this.container.addEventListener('mouseleave', this.onMouseLeave.bind(this), { passive: true });
        window.addEventListener('resize', this.onWindowResize.bind(this), { passive: true });
        this.container.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    
    onMouseMove(event) {
        const rect = this.container.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        this.checkHover(event.clientX, event.clientY);
    }
    
    onMouseLeave() {
        if (this.hoveredParticle !== null) {
            this.onParticleLeave();
            this.hoveredParticle = null;
        }
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }
    
    checkHover(mouseX, mouseY) {
        const positions = this.particleSystem.getPositions();
        const currentCount = this.particleSystem.currentCount;
        
        let closestIndex = null;
        let closestDistance = Infinity;
        let closestScreenPos = null;
        
        for (let i = 0; i < currentCount; i++) {
            const i3 = i * 3;
            const worldPos = new THREE.Vector3(positions[i3], positions[i3 + 1], positions[i3 + 2]);
            const screenPos = worldPos.project(this.camera);
            
            if (screenPos.z > 1) continue;
            
            const dx = screenPos.x - this.mouse.x;
            const dy = screenPos.y - this.mouse.y;
            const screenDist = Math.sqrt(dx * dx + dy * dy);
            
            if (screenDist < 0.03 && screenDist < closestDistance) {
                closestDistance = screenDist;
                closestIndex = i;
                closestScreenPos = screenPos;
            }
        }
        
        if (closestIndex !== this.hoveredParticle) {
            if (this.hoveredParticle !== null) {
                this.onParticleLeave();
            }
            
            this.hoveredParticle = closestIndex;
            
            if (closestIndex !== null) {
                const rect = this.container.getBoundingClientRect();
                const tooltipX = ((closestScreenPos.x + 1) / 2) * rect.width;
                const tooltipY = ((-closestScreenPos.y + 1) / 2) * rect.height;
                this.onParticleHover(closestIndex, tooltipX, tooltipY);
            }
        }
    }
    
    update() {
        this.controls.update();
    }
    
    dispose() {
        this.controls.dispose();
    }
}
