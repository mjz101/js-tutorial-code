const BULLET_SPEED = 400;
const bulletShape = [
    { x: 0, y: -5 },
    { x: 0, y: 0},
];
function createBullet(owner, position, angle) { 
    const velocity = {
        x: Math.sin(angle) * BULLET_SPEED,
        y: -Math.cos(angle) * BULLET_SPEED,
    }

    const result = new GameObject(position, velocity, angle, bulletShape, "bullet", "white");

    result.lifetime = 1.3;
    result.owner = owner;
    result.update = _updateBullet;
    return result;
}
function _updateBullet(dt) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) {
        engine.objectDelete(this);
        if(this.owner.name === 'ship') shipBulletCount--;
        return;
    }

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    engine.handleScreenWrap(this);
}
engine.events.on('bullet-fired', (payload) => {
    const { owner, position, angle } = payload;
    const bullet = createBullet(owner, position, angle);
    engine.objectAddToScene(bullet);
});

engine.events.on('bullet-hit', (payload) => {
    const { bullet, target } = payload;
    engine.objectDelete(bullet);
    particles.spawnExplosion(bullet.position);
    engine.objectDelete(target);
    if (bullet.owner?.name === 'ship') shipBulletCount--;
    if (target.name === 'roid') engine.events.emit('roid-destroyed', { target });
});