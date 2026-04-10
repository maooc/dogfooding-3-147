(function(global) {
    'use strict';

    /**
     * 颜色主题配置
     * 每个主题包含主色、次色、点缀色三种颜色
     */
    const COLOR_THEMES = {
        galaxy: {
            primary: new THREE.Color(0x4fc3f7),
            secondary: new THREE.Color(0xff6b9d),
            tertiary: new THREE.Color(0xffd54f)
        },
        dataflow: {
            primary: new THREE.Color(0x00ff88),
            secondary: new THREE.Color(0x00ccff),
            tertiary: new THREE.Color(0x8844ff)
        },
        magnetic: {
            primary: new THREE.Color(0xff4444),
            secondary: new THREE.Color(0x4488ff),
            tertiary: new THREE.Color(0xffffff)
        }
    };

    /**
     * 粒子系统类
     * 使用 BufferGeometry + ShaderMaterial 实现高性能粒子渲染
     */
    class ParticleSystem {
        constructor(scene, options = {}) {
            this.scene = scene;
            this.particleCount = options.particleCount || 3000;
            this.speed = options.speed || 1.0;
            this.theme = options.theme || 'galaxy';
            
            this.geometry = null;
            this.material = null;
            this.points = null;
            
            this.positions = null;
            this.velocities = null;
            this.lifetimes = null;
            this.maxLifetimes = null;
            this.colors = null;
            this.sizes = null;
            
            this.init();
        }
        
        init() {
            this.geometry = new THREE.BufferGeometry();
            
            this.positions = new Float32Array(this.particleCount * 3);
            this.velocities = new Float32Array(this.particleCount * 3);
            this.lifetimes = new Float32Array(this.particleCount);
            this.maxLifetimes = new Float32Array(this.particleCount);
            this.colors = new Float32Array(this.particleCount * 3);
            this.sizes = new Float32Array(this.particleCount);
            
            for (let i = 0; i < this.particleCount; i++) {
                this.resetParticle(i);
            }
            
            this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
            this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
            this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
            
            this.material = new THREE.ShaderMaterial({
                uniforms: {
                    uTime: { value: 0 }
                },
                vertexShader: `
                    attribute float size;
                    attribute vec3 color;
                    varying vec3 vColor;
                    varying float vAlpha;
                    
                    void main() {
                        vColor = color;
                        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                        gl_PointSize = size * (300.0 / -mvPosition.z);
                        gl_Position = projectionMatrix * mvPosition;
                        vAlpha = clamp(1.0 - (length(position) / 50.0), 0.3, 1.0);
                    }
                `,
                fragmentShader: `
                    varying vec3 vColor;
                    varying float vAlpha;
                    
                    void main() {
                        float dist = length(gl_PointCoord - vec2(0.5));
                        if (dist > 0.5) discard;
                        
                        float alpha = smoothstep(0.5, 0.1, dist) * vAlpha;
                        gl_FragColor = vec4(vColor, alpha);
                    }
                `,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            
            this.points = new THREE.Points(this.geometry, this.material);
            this.scene.add(this.points);
        }
        
        /**
         * 重置单个粒子
         * 粒子生命周期：出生 -> 运动 -> 死亡
         * - 出生：随机位置在球形空间内，随机速度和颜色
         * - 运动：由 update() 方法控制，包含轨道运动和随机扰动
         * - 死亡：生命周期达到上限后重新调用此方法重生
         */
        resetParticle(i) {
            const i3 = i * 3;
            
            const radius = Math.random() * 30 + 5;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            this.positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            this.positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            this.positions[i3 + 2] = radius * Math.cos(phi);
            
            const speed = 0.02 + Math.random() * 0.03;
            this.velocities[i3] = (Math.random() - 0.5) * speed;
            this.velocities[i3 + 1] = (Math.random() - 0.5) * speed;
            this.velocities[i3 + 2] = (Math.random() - 0.5) * speed;
            
            this.lifetimes[i] = 0;
            this.maxLifetimes[i] = 3 + Math.random() * 7;
            
            const themeColors = COLOR_THEMES[this.theme];
            const colorChoice = Math.random();
            let color;
            if (colorChoice < 0.5) {
                color = themeColors.primary;
            } else if (colorChoice < 0.8) {
                color = themeColors.secondary;
            } else {
                color = themeColors.tertiary;
            }
            
            this.colors[i3] = color.r;
            this.colors[i3 + 1] = color.g;
            this.colors[i3 + 2] = color.b;
            
            this.sizes[i] = 2 + Math.random() * 3;
        }
        
        /**
         * 更新粒子系统
         * 核心运动逻辑：
         * 1. 累加生命周期，超时则重生
         * 2. 计算淡入淡出效果（出生渐显、死亡渐隐）
         * 3. 轨道运动：粒子绕中心旋转，距离越近速度越快
         * 4. 随机扰动：叠加随机速度，增加自然感
         */
        update(deltaTime) {
            const scaledDelta = deltaTime * this.speed;
            
            for (let i = 0; i < this.particleCount; i++) {
                const i3 = i * 3;
                
                this.lifetimes[i] += scaledDelta;
                
                if (this.lifetimes[i] >= this.maxLifetimes[i]) {
                    this.resetParticle(i);
                    continue;
                }
                
                const lifeRatio = this.lifetimes[i] / this.maxLifetimes[i];
                const fadeIn = Math.min(lifeRatio * 5, 1);
                const fadeOut = lifeRatio > 0.8 ? (1 - lifeRatio) * 5 : 1;
                const alpha = fadeIn * fadeOut;
                
                const x = this.positions[i3];
                const y = this.positions[i3 + 1];
                const z = this.positions[i3 + 2];
                
                const dist = Math.sqrt(x * x + y * y + z * z);
                const nx = x / (dist || 1);
                const ny = y / (dist || 1);
                const nz = z / (dist || 1);
                
                const tangentX = -nz;
                const tangentY = 0;
                const tangentZ = nx;
                const tangentLen = Math.sqrt(tangentX * tangentX + tangentZ * tangentZ) || 1;
                
                const orbitalSpeed = 0.3 * (1 + 10 / (dist + 1));
                
                this.positions[i3] += (tangentX / tangentLen) * orbitalSpeed * scaledDelta + this.velocities[i3] * scaledDelta;
                this.positions[i3 + 1] += this.velocities[i3 + 1] * scaledDelta;
                this.positions[i3 + 2] += (tangentZ / tangentLen) * orbitalSpeed * scaledDelta + this.velocities[i3 + 2] * scaledDelta;
                
                this.sizes[i] = (2 + Math.random() * 3) * alpha;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
            this.geometry.attributes.size.needsUpdate = true;
        }
        
        setParticleCount(count) {
            if (count === this.particleCount) return;
            
            this.scene.remove(this.points);
            this.geometry.dispose();
            this.material.dispose();
            
            this.particleCount = count;
            this.init();
        }
        
        setSpeed(speed) {
            this.speed = speed;
        }
        
        setTheme(theme) {
            this.theme = theme;
            const themeColors = COLOR_THEMES[theme];
            
            for (let i = 0; i < this.particleCount; i++) {
                const i3 = i * 3;
                const colorChoice = Math.random();
                let color;
                if (colorChoice < 0.5) {
                    color = themeColors.primary;
                } else if (colorChoice < 0.8) {
                    color = themeColors.secondary;
                } else {
                    color = themeColors.tertiary;
                }
                
                this.colors[i3] = color.r;
                this.colors[i3 + 1] = color.g;
                this.colors[i3 + 2] = color.b;
            }
            
            this.geometry.attributes.color.needsUpdate = true;
        }
        
        getParticleAtPosition(position, threshold = 2) {
            for (let i = 0; i < this.particleCount; i++) {
                const i3 = i * 3;
                const dx = this.positions[i3] - position.x;
                const dy = this.positions[i3 + 1] - position.y;
                const dz = this.positions[i3 + 2] - position.z;
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
                
                if (dist < threshold) {
                    return {
                        index: i,
                        position: {
                            x: this.positions[i3].toFixed(2),
                            y: this.positions[i3 + 1].toFixed(2),
                            z: this.positions[i3 + 2].toFixed(2)
                        },
                        lifetime: `${(this.lifetimes[i] / this.maxLifetimes[i] * 100).toFixed(1)}%`
                    };
                }
            }
            return null;
        }
        
        dispose() {
            this.scene.remove(this.points);
            this.geometry.dispose();
            this.material.dispose();
        }
    }

    global.ParticleSystem = ParticleSystem;

})(window);
