// 获取画布和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏配置
const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// 赛车配置
const CAR_WIDTH = 40;
const CAR_HEIGHT = 60;

// 赛车状态
let car = {
    x: GAME_WIDTH / 2 - CAR_WIDTH / 2,
    y: GAME_HEIGHT - CAR_HEIGHT - 20,
    speed: 0,
    acceleration: 0.2,
    maxSpeed: 5,
    deceleration: 0.1,
    turnSpeed: 3
};

// 游戏状态
let score = 0;
let gameOver = false;
let keys = {};

// 障碍物数组
let obstacles = [];
const OBSTACLE_WIDTH = 60;
const OBSTACLE_HEIGHT = 40;
const OBSTACLE_SPEED = 3;

// 键盘事件监听
document.addEventListener('keydown', function(event) {
    keys[event.key] = true;
});

document.addEventListener('keyup', function(event) {
    keys[event.key] = false;
});

// 更新赛车位置
function updateCar() {
    // 加速
    if (keys['ArrowUp']) {
        car.speed = Math.min(car.speed + car.acceleration, car.maxSpeed);
    } else {
        car.speed = Math.max(car.speed - car.deceleration, 0);
    }

    // 转向
    if (keys['ArrowLeft']) {
        car.x = Math.max(0, car.x - car.turnSpeed);
    }
    if (keys['ArrowRight']) {
        car.x = Math.min(GAME_WIDTH - CAR_WIDTH, car.x + car.turnSpeed);
    }

    // 更新位置
    car.y = Math.max(0, Math.min(GAME_HEIGHT - CAR_HEIGHT, car.y));
}

// 生成障碍物
function generateObstacle() {
    if (Math.random() < 0.02) {
        obstacles.push({
            x: Math.random() * (GAME_WIDTH - OBSTACLE_WIDTH),
            y: -OBSTACLE_HEIGHT
        });
    }
}

// 更新障碍物
function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].y += OBSTACLE_SPEED;
        
        // 移除超出屏幕的障碍物
        if (obstacles[i].y > GAME_HEIGHT) {
            obstacles.splice(i, 1);
            score += 10;
            document.getElementById('score').textContent = score;
        }
        
        // 碰撞检测
        if (checkCollision(car, obstacles[i])) {
            gameOver = true;
        }
    }
}

// 碰撞检测
function checkCollision(car, obstacle) {
    return car.x < obstacle.x + OBSTACLE_WIDTH &&
           car.x + CAR_WIDTH > obstacle.x &&
           car.y < obstacle.y + OBSTACLE_HEIGHT &&
           car.y + CAR_HEIGHT > obstacle.y;
}

// 绘制赛车
function drawCar() {
    ctx.fillStyle = 'red';
    ctx.fillRect(car.x, car.y, CAR_WIDTH, CAR_HEIGHT);
}

// 绘制障碍物
function drawObstacles() {
    ctx.fillStyle = 'blue';
    obstacles.forEach(obstacle => {
        ctx.fillRect(obstacle.x, obstacle.y, OBSTACLE_WIDTH, OBSTACLE_HEIGHT);
    });
}

// 清空画布
function clearCanvas() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

// 游戏结束处理
function handleGameOver() {
    alert('游戏结束！得分：' + score);
    resetGame();
}

// 重置游戏
function resetGame() {
    car.x = GAME_WIDTH / 2 - CAR_WIDTH / 2;
    car.y = GAME_HEIGHT - CAR_HEIGHT - 20;
    car.speed = 0;
    obstacles = [];
    score = 0;
    gameOver = false;
    document.getElementById('score').textContent = score;
}

// 游戏主循环
function gameLoop() {
    if (!gameOver) {
        clearCanvas();
        updateCar();
        generateObstacle();
        updateObstacles();
        drawCar();
        drawObstacles();
        requestAnimationFrame(gameLoop);
    } else {
        handleGameOver();
    }
}

// 开始游戏
gameLoop();