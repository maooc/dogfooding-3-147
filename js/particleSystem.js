/**
 * 粒子系统 - 高性能 3D 粒子管理
 * 使用 BufferGeometry 实现 3000+ 粒子的流畅渲染
 */
class ParticleSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.maxCount = options.maxCount || 8000;
        this.currentCount = options.initialCount || 3000;
        this.speed = options.speed || 1.0;
        this.theme = options.theme || 'galaxy';
        
        // 粒子数据数组
        this.positions = new Float32Array(this.maxCount * 3);
        this.velocities = new Float32Array(this.maxCount * 3);
        this.colors = new Float32Array(this.maxCount * 3);
        this.sizes = new Float32Array(this.maxCount);
        this.energies = new Float32Array(this.maxCount);
        this.lifetimes = new Float32Array(this.maxCount);
        this.maxLifetimes = new Float32Array(this.maxCount);
        
        // 主题配置
        this.themes = {
            galaxy: {
                colors: [
                    new THREE.Color(0x0066ff),
                    new THREE.Color(0x00ccff),
                    new THREE.Color(0xff0066),
                    new THREE.Color(0xffcc00),
                    new THREE.Color(0xffffff)
                ],
                centerAttraction: 0.5,
                spiralStrength: 1.2
            },
            dataflow: {
                colors: [
                    new THREE.Color(0x00ff88),
                    new THREE.Color(0x00cc66),
                    new THREE.Color(0x009944),
                    new THREE.Color(0x66ffaa),
                    new THREE.Color(0xaaffcc)
                ],
                centerAttraction: 0.2,
                spiralStrength: 0.3
            },
            magnetic: {
                colors: [
                    new THREE.Color(0xff3333),
                    new THREE.Color(0xff6666),
                    new THREE.Color(0x3333ff),
                    new THREE.Color(0x6666ff),
                    new THREE.Color(0xffffff)
                ],
                centerAttraction: 0.8,
                spiralStrength: 2.0
            }
        };
        
        this.init();
    }
    
    init() {
        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
        
        this.material = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
            },
            vertexShader: this.getVertexShader(),
            fragmentShader: this.getFragmentShader(),
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true
        });
        
        this.mesh = new THREE.Points(this.geometry, this.material);
        this.mesh.frustumCulled = false;
        this.scene.add(this.mesh);
        this.resetParticles();
    }
    
    getVertexShader() {
        return `attribute float size; attribute vec3 color; varying vec3 vColor; uniform float uTime; uniform float uPixelRatio;
            void main() { vColor = color; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float sizeAttenuation = 300.0 / -mvPosition.z; gl_PointSize = size * uPixelRatio * sizeAttenuation;
            gl_PointSize = clamp(gl_PointSize, 1.0, 50.0); gl_Position = projectionMatrix * mvPosition; }`;
    }
    
    getFragmentShader() {
        return `varying vec3 vColor; void main() { vec2 center = gl_PointCoord - vec2(0.5); float dist = length(center);
            if (dist > 0.5) discard; float alpha = 1.0 - smoothstep(0.0, 0.5, dist); alpha = pow(alpha, 1.5);
            float glow = 1.0 - dist * 2.0; glow = max(glow, 0.0); vec3 finalColor = vColor + vColor * glow * 0.5;
            gl_FragColor = vec4(finalColor, alpha); }`;
    }
    
    resetParticles() {
        for (let i = 0; i < this.maxCount; i++) this.spawnParticle(i, true);
        this.updateGeometry();
    }
    
    spawnParticle(index, initial = false) {
        const theme = this.themes[this.theme];
        const i3 = index * 3;
        const angle = Math.random() * Math.PI * 2;
        const radius = initial ? Math.random() * 80 + 10 : Math.random() * 20 + 80;
        const spiralOffset = radius * 0.1;
        
        this.positions[i3] = Math.cos(angle + spiralOffset) * radius;
        this.positions[i3 + 1] = (Math.random() - 0.5) * radius * 0.3;
        this.positions[i3 + 2] = Math.sin(angle + spiralOffset) * radius;
        
        const speed = (Math.random() * 0.5 + 0.2) * this.speed;
        this.velocities[i3] = -Math.sin(angle) * speed;
        this.velocities[i3 + 1] = (Math.random() - 0.5) * 0.1;
        this.velocities[i3 + 2] = Math.cos(angle) * speed;
        
        const color = theme.colors[Math.floor(Math.random() * theme.colors.length)];
        this.colors[i3] = color.r;
        this.colors[i3 + 1] = color.g;
        this.colors[i3 + 2] = color.b;
        
        this.sizes[index] = Math.random() * 3 + 1;
        this.energies[index] = Math.random() * 100;
        this.lifetimes[index] = initial ? Math.random() * 300 : 300;
        this.maxLifetimes[index] = 300 + Math.random() * 200;
    }
    
    updateGeometry() {
        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.color.needsUpdate = true;
        this.geometry.attributes.size.needsUpdate = true;
        this.geometry.setDrawRange(0, this.currentCount);
    }
    
    update(deltaTime, elapsedTime) {
        const theme = this.themes[this.theme];
        this.material.uniforms.uTime.value = elapsedTime;
        
        for (let i = 0; i < this.currentCount; i++) {
            const i3 = i * 3;
            let x = this.positions[i3], y = this.positions[i3 + 1], z = this.positions[i3 + 2];
            const distSq = x * x + y * y + z * z, dist = Math.sqrt(distSq);
            
            if (dist > 0.1) {
                const angle = Math.atan2(z, x);
                const spiralForce = theme.spiralStrength * this.speed * 0.01;
                this.velocities[i3] += -Math.sin(angle) * spiralForce;
                this.velocities[i3 + 2] += Math.cos(angle) * spiralForce;
                const attraction = theme.centerAttraction * 0.001;
                this.velocities[i3] -= x * attraction / dist;
                this.velocities[i3 + 1] -= y * attraction / dist;
                this.velocities[i3 + 2] -= z * attraction / dist;
            }
            
            this.positions[i3] += this.velocities[i3] * deltaTime * 60;
            this.positions[i3 + 1] += this.velocities[i3 + 1] * deltaTime * 60;
            this.positions[i3 + 2] += this.velocities[i3 + 2] * deltaTime * 60;
            
            this.lifetimes[i] -= deltaTime * 60;
            if (this.lifetimes[i] <= 0 || dist > 150) this.spawnParticle(i);
            
            const lifeRatio = this.lifetimes[i] / this.maxLifetimes[i];
            this.sizes[i] = (Math.random() * 3 + 1) * Math.min(Math.min(lifeRatio * 5, 1), (1 - lifeRatio) * 3);
        }
        
        this.updateGeometry();
    }
    
    setCount(count) {
        this.currentCount = Math.min(Math.max(count, 1000), this.maxCount);
        this.updateGeometry();
    }
    
    setSpeed(speed) {
        this.speed = speed;
        this.resetParticles();
    }
    
    setTheme(themeName) {
        if (this.themes[themeName]) {
            this.theme = themeName;
            this.resetParticles();
        }
    }
    
    getPositions() { return this.positions; }
    getEnergy(index) { return this.energies[index]; }
    
    dispose() {
        this.geometry.dispose();
        this.material.dispose();
        this.scene.remove(this.mesh);
    }
}
