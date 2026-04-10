(function(global) {
    'use strict';

    /**
     * 主应用类
     * 负责初始化场景、相机、渲染器，协调粒子系统和交互控制
     */
    class App {
        constructor() {
            this.scene = null;
            this.camera = null;
            this.renderer = null;
            this.particleSystem = null;
            this.interactionController = null;
            
            this.clock = null;
            this.frameCount = 0;
            this.lastFpsUpdate = 0;
            this.fps = 0;
            
            this.ui = {};
            
            this.init();
        }
        
        /**
         * 初始化流程
         * 按顺序创建场景组件，避免依赖问题
         */
        init() {
            this.initScene();
            this.initCamera();
            this.initRenderer();
            this.initLights();
            this.initParticleSystem();
            this.initInteraction();
            this.initUI();
            this.hideLoader();
            
            this.clock = new THREE.Clock();
            this.animate();
        }
        
        /**
         * 初始化场景
         * 添加背景星空，增加深度感
         */
        initScene() {
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x050510);
            
            const starGeometry = new THREE.BufferGeometry();
            const starCount = 500;
            const starPositions = new Float32Array(starCount * 3);
            
            for (let i = 0; i < starCount; i++) {
                const i3 = i * 3;
                starPositions[i3] = (Math.random() - 0.5) * 200;
                starPositions[i3 + 1] = (Math.random() - 0.5) * 200;
                starPositions[i3 + 2] = (Math.random() - 0.5) * 200;
            }
            
            starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
            
            const starMaterial = new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.5,
                transparent: true,
                opacity: 0.6
            });
            
            const stars = new THREE.Points(starGeometry, starMaterial);
            this.scene.add(stars);
        }
        
        initCamera() {
            const aspect = window.innerWidth / window.innerHeight;
            this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
            this.camera.position.set(0, 15, 40);
            this.camera.lookAt(0, 0, 0);
        }
        
        /**
         * 初始化渲染器
         * - antialias：抗锯齿
         * - powerPreference：优先使用高性能 GPU
         * - setPixelRatio：限制最大像素比为 2，避免高分屏性能问题
         */
        initRenderer() {
            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                powerPreference: 'high-performance'
            });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            
            const container = document.getElementById('container');
            container.appendChild(this.renderer.domElement);
            
            window.addEventListener('resize', this.onResize.bind(this));
        }
        
        initLights() {
            const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
            this.scene.add(ambientLight);
        }
        
        initParticleSystem() {
            this.particleSystem = new ParticleSystem(this.scene, {
                particleCount: 3000,
                speed: 1.0,
                theme: 'galaxy'
            });
        }
        
        initInteraction() {
            this.interactionController = new InteractionController(
                this.camera,
                this.renderer,
                this.particleSystem
            );
            
            this.interactionController.onParticleHover = (info) => {
                this.updateParticleInfo(info);
            };
        }
        
        /**
         * 初始化 UI 控件
         * 绑定滑块和下拉框事件，实时更新粒子系统参数
         */
        initUI() {
            this.ui.particleCount = document.getElementById('particle-count');
            this.ui.particleCountValue = document.getElementById('particle-count-value');
            this.ui.speed = document.getElementById('speed');
            this.ui.speedValue = document.getElementById('speed-value');
            this.ui.theme = document.getElementById('theme');
            this.ui.fpsValue = document.getElementById('fps-value');
            this.ui.particleInfo = document.getElementById('particle-info');
            this.ui.infoPosition = document.getElementById('info-position');
            this.ui.infoLifetime = document.getElementById('info-lifetime');
            
            this.ui.particleCount.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                this.ui.particleCountValue.textContent = value;
                this.particleSystem.setParticleCount(value);
            });
            
            this.ui.speed.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                this.ui.speedValue.textContent = value.toFixed(1);
                this.particleSystem.setSpeed(value);
            });
            
            this.ui.theme.addEventListener('change', (e) => {
                this.particleSystem.setTheme(e.target.value);
            });
        }
        
        updateParticleInfo(info) {
            if (info) {
                this.ui.particleInfo.classList.remove('hidden');
                this.ui.infoPosition.textContent = `(${info.position.x}, ${info.position.y}, ${info.position.z})`;
                this.ui.infoLifetime.textContent = info.lifetime;
            } else {
                this.ui.particleInfo.classList.add('hidden');
            }
        }
        
        /**
         * FPS 计算
         * 每 0.5 秒更新一次，避免频繁 DOM 操作
         */
        updateFPS(deltaTime) {
            this.frameCount++;
            this.lastFpsUpdate += deltaTime;
            
            if (this.lastFpsUpdate >= 0.5) {
                this.fps = Math.round(this.frameCount / this.lastFpsUpdate);
                this.ui.fpsValue.textContent = this.fps;
                this.frameCount = 0;
                this.lastFpsUpdate = 0;
            }
        }
        
        hideLoader() {
            setTimeout(() => {
                const loader = document.getElementById('loader');
                loader.classList.add('hidden');
            }, 500);
        }
        
        onResize() {
            const width = window.innerWidth;
            const height = window.innerHeight;
            
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            
            this.renderer.setSize(width, height);
        }
        
        /**
         * 动画循环
         * 使用 requestAnimationFrame 实现流畅的 60fps 渲染
         * 每帧更新：FPS -> 粒子系统 -> 交互控制 -> 渲染
         */
        animate() {
            requestAnimationFrame(this.animate.bind(this));
            
            const deltaTime = this.clock.getDelta();
            
            this.updateFPS(deltaTime);
            
            this.particleSystem.update(deltaTime);
            
            this.interactionController.update();
            
            this.renderer.render(this.scene, this.camera);
        }
    }

    new App();

})(window);
