let totalRoids = 0;

const shape2 = [
    { x:   7.40, y:   9.06 },
    { x:  12.34, y:  -0.18 },
    { x:   6.83, y:  -3.85 },
    { x:   9.98, y: -13.23 },
    { x:   1.31, y: -14.49 },
    { x:  -3.86, y: -9.98 },
    { x: -11.42, y:  -9.79 },
    { x: -15.14, y:   3.26 },
    { x:  -8.40, y:   6.30 },
    { x:  -4.23, y:  10.90 },
    { x:   7.40, y:   9.06 }
];

const shape = [
    { x:   0.00, y: -27.72 },
    { x:   5.15, y: -26.24 },
    { x:  10.89, y: -22.77 },
    { x:   8.42, y: -18.32 },
    { x:  16.63, y: -19.60 },
    { x:  19.80, y: -11.39 },
    { x:  15.35, y:   4.75 },
    { x:   3.56, y:  12.08 },
    { x: -10.89, y:   9.70 },
    { x:  -7.43, y:  -0.70 },
    { x: -16.34, y:   4.55 },
    { x: -21.29, y:  -6.93 },
    { x: -16.24, y: -23.27 },
    { x:  -8.32, y: -23.47 },
    { x:   0.00, y: -27.72 }
];

const shape3 = [
    { x:  29.12, y:  14.77 },
    { x:  36.26, y:  19.46 },
    { x:  29.47, y:  38.01 },
    { x:  14.00, y:  35.00 },
    { x:   8.75, y:  45.64 },
    { x:  -7.84, y:  46.83 },
    { x: -25.20, y:  34.30 },
    { x: -33.95, y:  36.47 },
    { x: -43.40, y:  14.07 },
    { x: -38.50, y:   7.00 },
    { x: -40.60, y:  -8.89 },
    { x: -26.18, y: -21.00 },
    { x: -18.41, y: -16.03 },
    { x:  -7.84, y: -14.49 },
    { x:   2.31, y: -22.40 },
    { x:  17.50, y: -17.50 },
    { x:  19.11, y:  -4.48 },
    { x:  29.05, y:   2.87 },
    { x:  29.12, y:  14.77 }
];

function createRoid(position, velocity, shape, size = 'large') {
    const angle = Math.random() * Math.PI * 2;
    const result = new GameObject(position, velocity, angle, shape, "roid");
    result.size = size;
    result.points = { large: 20, medium: 50, small: 100 }[size];
    result.update = _updateRoid;

    totalRoids++;
    return result;
}

function _updateRoid(dt) {
    this.angle += dt / 1.3;
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    engine.handleScreenWrap(this);
}

engine.events.on('roid-hit-player', function() {
    engine.objectDelete(ship); 
});

engine.events.on('roid-destroyed', ({ target }) => {
    totalRoids--;

    let nextSize, nextShape;

    if (target.size === 'large') {
        nextSize = 'medium';
        nextShape = shape;
    } else if (target.size === 'medium') {
        nextSize = 'small';
        nextShape = shape2;
    } else {
        if (totalRoids === 0) {
            engine.events.emit('wave-cleared');
        }
        return;
    }

    const wantChildren = 2;
    const numChildren = (totalRoids + wantChildren > 26) ? 1 : wantChildren;

    for (let i = 0; i < numChildren; i++) {
        const burstX = (Math.random() - 0.5) * 150;
        const burstY = (Math.random() - 0.5) * 150;

        const childVel = {
            x: target.velocity.x + burstX,
            y: target.velocity.y + burstY
        };

        const nudgeAngle = (i * Math.PI) + (Math.random() - 0.5) * 0.8;
        const nudgeDistance = 10 + Math.random() * 12;

        const childPos = {
            x: target.position.x + Math.cos(nudgeAngle) * nudgeDistance,
            y: target.position.y + Math.sin(nudgeAngle) * nudgeDistance
        };

        const child = createRoid(childPos, childVel, nextShape, nextSize);

        if (child) {
            engine.objectAddToScene(child);
        }
    }

    if (totalRoids === 0) {
        engine.events.emit('wave-cleared');
    }
});