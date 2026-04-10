(function(global) {
    'use strict';

    /**
     * 交互控制器类
     * 封装 OrbitControls 和 Raycaster 实现视角控制和粒子悬停检测
     */
    class InteractionController {
        constructor(camera, renderer, particleSystem) {
            this.camera = camera;
            this.renderer = renderer;
            this.particleSystem = particleSystem;
            
            this.controls = null;
            this.raycaster = null;
            this.mouse = null;
            this.hoveredParticle = null;
            
            this.onParticleHover = null;
            
            this.init();
        }
        
        /**
         * 初始化交互组件
         * - OrbitControls：拖拽旋转、滚轮缩放、惯性阻尼
         * - Raycaster：射线检测，用于悬停粒子识别
         */
        init() {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.rotateSpeed = 0.8;
            this.controls.zoomSpeed = 1.2;
            this.controls.minDistance = 10;
            this.controls.maxDistance = 100;
            this.controls.enablePan = false;
            
            this.raycaster = new THREE.Raycaster();
            this.raycaster.params.Points.threshold = 2;
            
            this.mouse = new THREE.Vector2();
            
            this.bindEvents();
        }
        
        bindEvents() {
            const canvas = this.renderer.domElement;
            
            canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
            canvas.addEventListener('mouseleave', this.onMouseLeave.bind(this));
        }
        
        /**
         * 鼠标移动处理
         * 将屏幕坐标转换为归一化设备坐标 (-1 到 1)
         */
        onMouseMove(event) {
            const rect = this.renderer.domElement.getBoundingClientRect();
            this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            this.checkHover();
        }
        
        onMouseLeave() {
            this.hoveredParticle = null;
            if (this.onParticleHover) {
                this.onParticleHover(null);
            }
        }
        
        /**
         * 悬停检测
         * 使用 Raycaster 从相机发射射线，检测与粒子系统的交点
         * 找到最近的粒子并回调显示信息
         */
        checkHover() {
            this.raycaster.setFromCamera(this.mouse, this.camera);
            
            const intersects = this.raycaster.intersectObject(this.particleSystem.points);
            
            if (intersects.length > 0) {
                const point = intersects[0].point;
                const particleInfo = this.particleSystem.getParticleAtPosition(point);
                
                if (particleInfo && particleInfo !== this.hoveredParticle) {
                    this.hoveredParticle = particleInfo;
                    if (this.onParticleHover) {
                        this.onParticleHover(particleInfo);
                    }
                }
            } else {
                if (this.hoveredParticle) {
                    this.hoveredParticle = null;
                    if (this.onParticleHover) {
                        this.onParticleHover(null);
                    }
                }
            }
        }
        
        update() {
            this.controls.update();
        }
        
        dispose() {
            this.controls.dispose();
            const canvas = this.renderer.domElement;
            canvas.removeEventListener('mousemove', this.onMouseMove.bind(this));
            canvas.removeEventListener('mouseleave', this.onMouseLeave.bind(this));
        }
    }

    global.InteractionController = InteractionController;

})(window);
