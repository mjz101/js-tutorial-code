// --- variables ---
const screenCenter = engine.getScreenCenter();
const TURN_RATE = 2;
const THRUST_ACCEL = 60;
const MAX_SPEED = 63;
const DECEL_ACCEL = 1.8;
const FRICTION = 1;
const SHIP_BULLET_MAX = 4;
let shipBulletCount = 0;

let point_a = { x: -15, y: 26 };
let point_b = { x: 0, y: -10 };
let point_c = { x: 15, y: 26};
let point_d = { x: 0, y: 32 };
const shipPoints = [point_a, point_b, point_c, point_d];

const shipSpawnPoint = { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2};

const ship = new GameObject(shipSpawnPoint, { x: 0, y: 0 }, 0, shipPoints, 'ship');
ship.thrustTimer = 0;
ship.update = function(dt) {
    if (engine.input.moveRight) {
        this.angle += TURN_RATE * dt;
    }
    if (engine.input.moveLeft) {
        this.angle -= TURN_RATE * dt;
    }
    const thrust = engine.input.moveUp;
    let accelX = 0, accelY = 0;
    if (thrust) {
        // Forward thrust (unit vec * accel * dt)
        accelX = Math.sin(this.angle) * THRUST_ACCEL * dt;
        accelY = -Math.cos(this.angle) * THRUST_ACCEL * dt;
        const nozzleLocal = { x: 0, y: 12 };
        const nozzleWorld = engine.getRotatedLocalPoint(nozzleLocal, this.angle);
        const nozzlePos = {
            x: this.position.x + nozzleWorld.x,
            y: this.position.y + nozzleWorld.y
        };

        // Burst every ~0.06s (feels flickery-smooth @60fps)
        this.thrustTimer = (this.thrustTimer || 0) - dt;
        if (this.thrustTimer <= 0) {
            this.thrustTimer += 0.06;
            particles.spawnThrust(nozzlePos, this.angle + Math.PI, 2);
        }
    } else {
        const speed = Math.sqrt(this.velocity.x**2 + this.velocity.y**2);
        if (speed > 0.1) {  // Avoid div0
            accelX = -this.velocity.x / speed * DECEL_ACCEL * dt;
            accelY = -this.velocity.y / speed * DECEL_ACCEL * dt;
        }
    }
    if (engine.input.primaryJustPressed) {
        if(shipBulletCount >= SHIP_BULLET_MAX) return;
        const muzzleLocal = { x: 0, y: -26 };
        
        const muzzleWorld = engine.getRotatedLocalPoint(muzzleLocal, this.angle);
        
        const muzzlePos = {
            x: this.position.x + muzzleWorld.x,
            y: this.position.y + muzzleWorld.y
        };

        engine.events.emit('bullet-fired', {
            owner: this,
            position: muzzlePos,
            angle: this.angle
        });
        shipBulletCount++;
    }
    this.velocity.x += accelX;
    this.velocity.y += accelY;

    const mag = Math.sqrt(this.velocity.x**2 + this.velocity.y**2);
    if (mag > MAX_SPEED) {
        this.velocity.x = (this.velocity.x / mag) * MAX_SPEED;
        this.velocity.y = (this.velocity.y / mag) * MAX_SPEED;
    }

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    engine.handleScreenWrap(this);
};

function initGame() {
    engine.objectAddToScene(ship);
    for (let i = 0; i < 4; i++) {
        const pos = { x: Math.random() * SCREEN_WIDTH, y: Math.random() * SCREEN_HEIGHT };
        const vel = { x: (Math.random() - 0.5) * 60, y: (Math.random() - 0.5) * 60 };  // Slow orig
        const roid = createRoid(pos, vel, shape3, 'large');  // shape2=large
        engine.objectAddToScene(roid);
    }
    //const roid = createRoid({ x: 100, y: 200}, { x: -90, y: -60 }, shape, 'medium');
    //engine.objectAddToScene(roid);
    //const roid2 = createRoid({ x: 400, y: 300}, { x: 10, y: 70}, shape2, 'small');
    //engine.objectAddToScene(roid2);
    //const roid3 = createRoid({ x: 700, y: 700}, { x: 60, y: -50}, shape, 'medium');
    //engine.objectAddToScene(roid3);
    //const roid4 = createRoid( {x: SCREEN_WIDTH - 200, y: 400}, {x: -30, y: -20 }, shape3, 'large');
    //engine.objectAddToScene(roid4);
}

engine.start(initGame);