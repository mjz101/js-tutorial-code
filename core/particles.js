const PARTICLE_POOL_SIZE = 512;
const _particlePool = [];
const _activeParticles = [];

function _initParticlePool() {
    const particleShape = [
        { x: -2, y: 0 },
        { x:  2, y: 0 }
    ];

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        _particlePool.push({
            position: { x: 0, y: 0 },
            velocity: { x: 0, y: 0 },
            angle: 0,
            spinRate: 0,
            lifetime: 0,
            initialLifetime: 0,
            shape: particleShape,
            color: "white",
            active: false
        });
    }
}

function _getParticleFromPool() {
    for (const p of _particlePool) {
        if (!p.active) {
            p.active = true;
            return p;
        }
    }
    console.warn("Particle pool exhausted - creating new");
    const newP = {
        position: { x: 0, y: 0 },
        velocity: { x: 0, y: 0 },
        angle: 0,
        spinRate: 0,
        lifetime: 0,
        initialLifetime: 0,
        shape: [{ x: -2, y: 0 }, { x: 2, y: 0 }],
        color: "white",
        active: true
    };
    _particlePool.push(newP);
    return newP;
}

function _returnParticleToPool(particle) {
    particle.active = false;
}

function _updateParticles(dt) {
    for (let i = _activeParticles.length - 1; i >= 0; i--) {
        const p = _activeParticles[i];

        p.position.x += p.velocity.x * dt;
        p.position.y += p.velocity.y * dt;

        p.angle += p.spinRate * dt;

        p.lifetime -= dt;
        if (p.lifetime <= 0) {
            _returnParticleToPool(p);
            _activeParticles.splice(i, 1);
        }
    }
}

function _renderParticles() {
    for (const offset of _offsets) {
        for (const p of _activeParticles) {
            const screenX = p.position.x - _camera.x + offset.dx;
            const screenY = p.position.y - _camera.y + offset.dy;

            _renderer.save();
            _renderer.translate(screenX, screenY);
            _renderer.rotate(p.angle);

            const scale = p.lifetime / p.initialLifetime;
            _renderer.scale(scale, scale);

            _renderer.beginPath();
            _renderer.moveTo(p.shape[0].x, p.shape[0].y);
            _renderer.lineTo(p.shape[1].x, p.shape[1].y);
            _renderer.strokeStyle = p.color;
            _renderer.lineWidth = 4 * scale;
            _renderer.stroke();

            _renderer.restore();
        }
    }
}
function _spawnExplosion(centerPos, count = 32, baseSpeed = 120) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = baseSpeed + Math.random() * 100;

        const particle = _getParticleFromPool();

        particle.position.x = centerPos.x;
        particle.position.y = centerPos.y;
        particle.velocity.x = Math.sin(angle) * speed;
        particle.velocity.y = -Math.cos(angle) * speed;
        particle.angle = angle;
        particle.spinRate = (Math.random() - 0.5) * 30;
        particle.lifetime = 0.05 + Math.random() * 0.7;
        particle.initialLifetime = particle.lifetime;

        _activeParticles.push(particle);
    }
}
function _spawnThrust(centerPos, directionAngle, count = 5, baseSpeed = 200) {
    for (let i = 0; i < count; i++) {
        const coneJitter = (Math.random() - 0.5) * Math.PI / 2;
        const angle = directionAngle + coneJitter;

        const speed = baseSpeed + (Math.random() - 0.5) * 80;

        const particle = _getParticleFromPool();

        particle.position.x = centerPos.x;
        particle.position.y = centerPos.y;
        
        particle.velocity.x = Math.sin(angle) * speed;
        particle.velocity.y = -Math.cos(angle) * speed;
        
        particle.angle = angle;
        particle.spinRate = (Math.random() - 0.5) * 20;
        particle.lifetime = 0.25 + Math.random() * 0.2;
        particle.initialLifetime = particle.lifetime;
        

        _activeParticles.push(particle);
    }
}
const particles = {
    spawnExplosion: _spawnExplosion,
    spawnThrust: _spawnThrust,
};