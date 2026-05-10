// --- variables section ---
const _gameScreen = document.getElementById("game-screen");
const _renderer = _gameScreen.getContext("2d");
let _lastTime = performance.now();

const SCREEN_WIDTH = _gameScreen.width;
const SCREEN_HEIGHT = _gameScreen.height;
const BACKGROUND_COLOR = "rgb(0, 0, 0)";

const TEXT_COLOR = "rgb(255, 255, 255)";
const TEXT_SIZE = 20;
const NAME_TEXT_TOP_MARGIN = 10;
// ------------------------

class GameObject {
    constructor(position, velocity, angle, shapeArray = [], name = "", color = "white") {
        this.position = position;
        this.velocity = velocity;
        this.angle = angle;
        this.radius = _computeRadiusFromShape(shapeArray);
        this.shapeArray = _centerPoints(shapeArray);
        this.name = name;
        this.color = color;
        this.update = null;
        this.deleted = false;
    }
}
// --- scene section ---
const _scene = [];
const _deleteQueue = new Set();
function _gameObjectAddToScene(gameObject) {
    _scene.push(gameObject);
}

function _gameObjectDelete(gameObject) {
    _deleteQueue.add(gameObject);
    gameObject.deleted = true; //add this so other objects can ignore deleted objects mid update
    gameObject.update = null;
}

function _flushDeletedObjects() {
    for (const obj of _deleteQueue) {
        const index = _scene.indexOf(obj);
        if (index !== -1) {
            _scene.splice(index, 1);
        }
    }
    _deleteQueue.clear();
}
// --- math/utility ---
function _getRotatedLocalPoint(localPoint, rotation) {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    return {
        x: localPoint.x * cos - localPoint.y * sin,
        y: localPoint.x * sin + localPoint.y * cos
    };
}
// --------------------

// --- events ---
const _handlers = {};

function _on(eventName, callback) {
    if (_handlers[eventName]) {
        console.warn(`Event '${eventName}' already has a handler. Overwriting.`);
    }
    _handlers[eventName] = callback;
}

function _emit(eventName, payload = null) {
    const handler = _handlers[eventName];
    if (!handler) {
        console.warn(`No handler for event '${eventName}'`);
        return;
    }
    handler(payload);
}
// --------------

// --- collision ---

function _resolveCollision(a, b) {
    // Bullet vs anything
    if (a.name === 'bullet' || b.name === 'bullet') {
        const bullet = a.name === 'bullet' ? a : b;
        const target = a === bullet ? b : a;

        if (target === bullet.owner) return;  // friendly fire

        engine.events.emit('bullet-hit', { bullet, target });
        return;
    }

    // Roid vs ship
    if ((a.name === 'roid' && b.name === 'ship') || (b.name === 'roid' && a.name === 'ship')) {
        engine.events.emit('roid-hit-player');
        return;
    }

    // Add more types later (bullet vs bullet bounce, roid vs roid bounce, etc.)
}

// simple AABB check
function _gameObjectOverlapping(a, b) {
    if (a.deleted || b.deleted) return false;

    const a_left = a.x - a.width / 2;
    const a_right = a.x + a.width / 2;
    const a_top = a.y - a.height / 2;
    const a_bottom = a.y + a.height / 2;

    const b_left = b.x - b.width / 2;
    const b_right = b.x + b.width / 2;
    const b_top = b.y - b.height / 2;
    const b_bottom = b.y + b.height / 2;

    if (b_right > a_left &&
        b_left < a_right &&
        b_bottom > a_top &&
        b_top < a_bottom) {
        return true;
    }
    return false;
}
function _computeRadiusFromShape(shapeArray) {
    let maxDist = 0;
    for (const p of shapeArray) {
        const dist = Math.sqrt(p.x * p.x + p.y * p.y);
        if (dist > maxDist) maxDist = dist;
    }
    
    // Scale down by ~0.75–0.85× for more forgiving collisions
    // 0.8× is usually a sweet spot: hits feel fair without being too easy
    return maxDist * 0.8;
}
function _objectsCollideCircle(a, b) {
    if (!a.radius || !b.radius) return false;  // safety
    
    const dx = a.position.x - b.position.x;
    const dy = a.position.y - b.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    return distance < (a.radius + b.radius);
}
function _handleScreenWrap(gameObject) {
    if (gameObject.position.x < 0) gameObject.position.x += SCREEN_WIDTH;
    if (gameObject.position.x > SCREEN_WIDTH) gameObject.position.x -= SCREEN_WIDTH;
    if (gameObject.position.y < 0) gameObject.position.y += SCREEN_HEIGHT;
    if (gameObject.position.y > SCREEN_HEIGHT) gameObject.position.y -= SCREEN_HEIGHT;
}
// Simple collision loop - call once per frame
function _checkCollisions() {
    for (let i = 0; i < _scene.length; i++) {
        for (let j = i + 1; j < _scene.length; j++) {  // i+1 avoids self + double-checks
            const a = _scene[i];
            const b = _scene[j];

            if (!a || !b || a.deleted || b.deleted) continue;
            if (a.name === 'roid' && b.name === 'roid') continue;
            if (a.name === 'bullet' && b.name === 'bullet') continue;

            if (_objectsCollideCircle(a, b)) {
                // Emit general 'collision' with both objects
                _resolveCollision(a, b);
            }
        }
    }
}
// --------------------

// --- drawing code section ---
// immediate mode UI
function _renderUI() {

}
function _getScreenCenter() {
    return { x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT / 2 };
}
function _immediateButton(x, y, width, height, text) {
    const over = _mouseX >= x && _mouseX <= x + width && _mouseY >= y && _mouseY <= y + height;
    const clicked = over && _mouseClicked;

    // draw button (same as before)
    _renderer.fillStyle = _mouseDown ? 'navy' : over ? 'blue' : 'darkblue';
    _renderer.fillRect(x, y, width, height);
    _renderer.font = '24px monospace';
    _renderer.fillStyle = 'white';
    _renderer.textAlign = 'center';
    _renderer.textBaseline = 'middle';
    _renderer.fillText(text, x + width / 2, y + height / 2);

    if (over) {
        _renderer.strokeStyle = 'yellow';
        _renderer.lineWidth = 3;
        _renderer.strokeRect(x, y, width, height);
    }

    return clicked;
}

// simple 2d camera, we only need one for now
let _camera = {
    x: 0,
    y: 0,
}
const _offsets = [
    { dx: 0,         dy: 0          },  // main
    { dx: -SCREEN_WIDTH, dy: 0      },  // left
    { dx:  SCREEN_WIDTH, dy: 0      },  // right
    { dx: 0,         dy: SCREEN_HEIGHT },  // top
    { dx: 0,         dy: -SCREEN_HEIGHT },  // bottom
    { dx: -SCREEN_WIDTH, dy: -SCREEN_HEIGHT },  // top-left
    { dx:  SCREEN_WIDTH, dy: -SCREEN_HEIGHT },  // top-right
    { dx: -SCREEN_WIDTH, dy:  SCREEN_HEIGHT },  // bottom-left
    { dx:  SCREEN_WIDTH, dy:  SCREEN_HEIGHT },  // bottom-right
];
function _cameraSetPosition(targetX, targetY) {
    // calculate screen center offset
    const centerX = SCREEN_WIDTH / 2;
    const centerY = SCREEN_HEIGHT / 2;
    
    //center the camera
    _camera.x = targetX - centerX;
    _camera.y = targetY - centerY;
}
function _drawLines(points, color = "white", width = 2) {
    if (points.length < 2) return;
    _renderer.beginPath();
    _renderer.moveTo(points[0].x,   points[0].y);
    for (let i = 1; i < points.length; i++) {
        _renderer.lineTo(points[i].x, points[i].y);
    }

    _renderer.closePath();
    _renderer.strokeStyle = color;
    _renderer.lineWidth = width;
    _renderer.stroke();
}


function _rotateVector(vec, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    
    const newX = vec.x * cos - vec.y * sin;
    const newY = vec.x * sin + vec.y * cos;
    
    return { x: newX, y: newY };
}
function _translatePoint(point, dx, dy) {
    return {
        x: point.x + dx,
        y: point.y + dy
    };
}
function _getCenter(points) {
    let sumX = 0;
    let sumY = 0;
    for (const p of points) {
        sumX += p.x;
        sumY += p.y;
    }
    return {
        x: sumX / points.length,
        y: sumY / points.length
    };
}
function _centerPoints(points) {
    if (points.length === 0) return points;
    let center = _getCenter(points);
    // Subtract centroid from each point
    for (const p of points) {
        p.x -= center.x;
        p.y -= center.y;
    }

    return points;  // now centered at (0,0)!
}
// Rotates a point around a given center (default center is {x:0, y:0})
function _rotateAround(vec, angle, center = {x: 0, y: 0}) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    
    // Step 1: translate so center is at origin
    const dx = vec.x - center.x;
    const dy = vec.y - center.y;
    
    // Step 2: rotate around origin
    const rotatedX = dx * cos - dy * sin;
    const rotatedY = dx * sin + dy * cos;
    
    // Step 3: translate back
    const newX = rotatedX + center.x;
    const newY = rotatedY + center.y;
    
    return { x: newX, y: newY };
}
function _renderGameObjectSeamless(gameObject) {
    if (!gameObject || gameObject.shapeArray.length < 2) return;

    const baseScreenX = gameObject.position.x - _camera.x;
    const baseScreenY = gameObject.position.y - _camera.y;

    for (const offset of _offsets) {
        const screenX = baseScreenX + offset.dx;
        const screenY = baseScreenY + offset.dy;

        _renderer.save();
        _renderer.translate(screenX, screenY);
        _renderer.rotate(gameObject.angle);

        // Draw the shape lines (your _drawLines function)
        _drawLines(gameObject.shapeArray, gameObject.color, 2);

        _renderer.restore();
    }
}
function _renderGameObject(gameObject) {
    if (!gameObject || gameObject.shapeArray.length < 2) return;

    // Convert world → screen (camera offset only once)
    const screenX = gameObject.position.x - _camera.x;
    const screenY = gameObject.position.y - _camera.y;

    _renderer.save();
    _renderer.translate(screenX, screenY);
    _renderer.rotate(gameObject.angle);  // note: use .rotation (not .angle)

    // Draw the shape once
    _drawLines(gameObject.shapeArray, gameObject.color, 2);

    _renderer.restore();
}
function _renderGame(dt) {
    _renderer.fillStyle = BACKGROUND_COLOR;
    _renderer.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    for (const gameObject of _scene) {
        if (gameObject.deleted) continue;
        if(gameObject.name === 'bullet') {
            _renderGameObject(gameObject);
            continue;
        }
        _renderGameObjectSeamless(gameObject);
    }
}

// ------------------------------

// --- input handling ---
// Track which keys are currently held (global Set for simplicity)
const _keys = new Set();
let _mouseX = 0;
let _mouseY = 0;
let _mouseDown = false;
let _mouseClicked = false;
let _previousPrimary = false;
// Listen for key presses/releases
window.addEventListener('keydown', event => {
    _keys.add(event.key.toLowerCase());
});

window.addEventListener('keyup', event => {
    _keys.delete(event.key.toLowerCase());
});

// mouse move
_gameScreen.addEventListener("mousemove", (e) => {
    const rect = _gameScreen.getBoundingClientRect();
    _mouseX = e.clientX - rect.left;
    _mouseY = e.clientY - rect.top;
});

_gameScreen.addEventListener("mousedown", () => {
    _mouseDown = true;
    _mouseClicked = true; // flag to detect single click
});

_gameScreen.addEventListener("mouseup", () => {
    _mouseDown = false;
});


const _input = {
    // We'll fill these every frame
    moveUp:    false,
    moveLeft:  false,
    moveDown:  false,
    moveRight: false,
    primary:   false,   // space / enter / A button later
    primaryJustPressed: false,
    // add more as needed: jump, dash, pause, etc.

};

function _handleInput(input) {
    // Reset or update state from raw keys each frame
    input.moveUp    = _keys.has('w') || _keys.has('arrowup');
    input.moveLeft  = _keys.has('a') || _keys.has('arrowleft');
    input.moveDown  = _keys.has('s') || _keys.has('arrowdown');
    input.moveRight = _keys.has('d') || _keys.has('arrowright');
    input.primary   = _keys.has(' ');
    
    // Optional: if you want "just pressed" later (for one-shot actions)
    input.primaryJustPressed = input.primary && !_previousPrimary;
    
    // Update previous for next frame
    _previousPrimary = input.primary;
}

// ------------------
function _update(dt) {
    for (const gameObject of _scene) {
        if (gameObject.update) {
            gameObject.update(dt);
            continue;
        }
    }
    _updateParticles(dt);
}

function _gameLoop(currentTime) {
    const timeElapsed = (currentTime - _lastTime);
    const dt = timeElapsed / 1000; 
    _flushDeletedObjects();

    _lastTime = currentTime;
    _handleInput(_input);
    _update(dt);
    _flushDeletedObjects();
    _checkCollisions();
    _renderGame(dt);
    _renderParticles();
    _renderUI();
    _mouseClicked = false;
    requestAnimationFrame(_gameLoop);
}

// feel free to get creative and think of your own name for the engine if you'd like
const engine = {
    objectAddToScene: _gameObjectAddToScene,
    objectDelete: _gameObjectDelete,
    objectOverlapping: _gameObjectOverlapping,
    cameraSetPosition: _cameraSetPosition,
    getScreenCenter: _getScreenCenter,
    handleScreenWrap: _handleScreenWrap,
    getRotatedLocalPoint: _getRotatedLocalPoint,
    events: {
        on: _on,
        emit: _emit,
    },
    start(initFn) {
        this.input = _input;
        initFn(); //call init
        _initParticlePool();
        requestAnimationFrame(_gameLoop);
    },
};