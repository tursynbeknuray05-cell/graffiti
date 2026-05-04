let dogImg, playerDrawImg, playerWinImg, bgImg;

const GAME_W = 760;
const GAME_H = 460;

const SETTINGS = {
  startInterval: 4100,
  minInterval: 2200,
  intervalDrop: 100,
  baseDogSpeed: 38,
  speedPerPoint: 1,
  speedJitter: 30,
  dogWidth: 105,
  dogHeight: 79,
  playerWidth: 95,
  playerHeight: 142,
  hitZoneOffset: 125,
  drawPanelHeight: 130,
  bubbleColor: [245, 166, 35, 242],
  letterColor: '#1a1020',
  strokeColor: '#f5a623',
  strokeWidth: 9,
  livesTotal: 5,
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

let game = {};
let drawLayer;
let feedback = { text: '', color: '#fff', timer: 0 };
let drawing = false;
let hasStrokes = false;

let clearBtn, submitBtn, playBtn;

function preload() {
  dogImg = loadImage('dog run 1.png');
  playerDrawImg = loadImage('player draw 1.png');
  playerWinImg = loadImage('player win 1.png');
  bgImg = loadImage('subway bg.jpeg');
}

function setup() {
  const canvas = createCanvas(GAME_W, GAME_H);
  canvas.style('display', 'block');
  canvas.style('margin', '0 auto');

  document.body.style.margin = '0';
  document.body.style.background = 'black';
  document.body.style.overflow = 'hidden';

  imageMode(CORNER);

  drawLayer = createGraphics(GAME_W, SETTINGS.drawPanelHeight - 52);
  setupDrawLayer();

  setupButtons();
  game = newGame();
}

function setupDrawLayer() {
  drawLayer.clear();
  drawLayer.stroke(SETTINGS.strokeColor);
  drawLayer.strokeWeight(SETTINGS.strokeWidth);
  drawLayer.strokeCap(ROUND);
  drawLayer.strokeJoin(ROUND);
  drawLayer.noFill();
}

function useUIFont() {
  textFont('Rubik Spray Paint');
}

function windowResized() {
  layoutButtons();
}

function canvasLeft() {
  return (windowWidth - width) / 2;
}

function canvasTop() {
  return 0;
}

function newGame() {
  return {
    running: false,
    score: 0,
    lives: SETTINGS.livesTotal,
    dogs: [],
    spawnTimer: 0,
    spawnInterval: SETTINGS.startInterval,
    playerSpray: false,
    playerSprayTimer: 0,
  };
}

function setupButtons() {
  clearBtn = createButton('Clear');
  clearBtn.mousePressed(clearDraw);
  styleSmallButton(clearBtn);

  submitBtn = createButton('Submit');
  submitBtn.mousePressed(submitDrawing);
  styleSubmitButton(submitBtn);

  playBtn = createButton('Play!');
  playBtn.mousePressed(startGame);
  stylePlayButton(playBtn);

  layoutButtons();
}

function styleSmallButton(btn) {
  btn.style('padding', '4px 16px');
  btn.style('border', '1px solid rgba(255,255,255,0.25)');
  btn.style('border-radius', '8px');
  btn.style('font-size', '13px');
  btn.style('font-family', 'Arial, sans-serif');
  btn.style('cursor', 'pointer');
  btn.style('background', 'rgba(255,255,255,0.12)');
  btn.style('color', 'white');
}

function styleSubmitButton(btn) {
  btn.style('padding', '4px 16px');
  btn.style('border', 'none');
  btn.style('border-radius', '8px');
  btn.style('font-size', '13px');
  btn.style('font-family', 'Arial, sans-serif');
  btn.style('cursor', 'pointer');
  btn.style('background', '#f5a623');
  btn.style('color', '#000');
  btn.style('font-weight', 'bold');
}

function stylePlayButton(btn) {
  btn.style('padding', '10px 34px');
  btn.style('background', '#f5a623');
  btn.style('color', '#000');
  btn.style('border', 'none');
  btn.style('border-radius', '10px');
  btn.style('font-size', '18px');
  btn.style('font-family', 'Arial, sans-serif');
  btn.style('cursor', 'pointer');
}

function layoutButtons() {
  const left = canvasLeft();
  const top = canvasTop();

  clearBtn.position(left + width / 2 - 105, top + height - 34);
  submitBtn.position(left + width / 2 + 8, top + height - 34);

  const playW = 120;
  playBtn.position(left + width / 2 - playW / 2, top + height / 2 + 60);
}

function startGame() {
  game = newGame();
  game.running = true;
  clearDraw();
  spawnDog();
  playBtn.hide();
}

function endGame() {
  game.running = false;
  playBtn.html('Play Again');
  playBtn.show();
}

function draw() {
  background(0);

  if (bgImg) {
    image(bgImg, 0, 0, width, height);
  }

  const gameH = height - SETTINGS.drawPanelHeight;

  if (game.running) {
    updateGame(deltaTime / 1000);
  }

  drawDogs();
  drawPlayer(gameH);
  drawHUD();
  drawDrawPanel();
  drawFeedback();

  if (!game.running) {
    drawOverlay();
  }
}

function updateGame(dt) {
  game.spawnTimer += dt * 1000;

  if (game.spawnTimer >= game.spawnInterval) {
    game.spawnTimer = 0;
    game.spawnInterval = max(
      SETTINGS.minInterval,
      SETTINGS.startInterval - game.score * SETTINGS.intervalDrop
    );
    spawnDog();
  }

  for (let i = game.dogs.length - 1; i >= 0; i--) {
    const d = game.dogs[i];
    d.wobble += dt * 13;

    if (d.solved) {
      d.solvedVY -= 400 * dt;
      d.y += d.solvedVY * dt;
      d.solvedAlpha -= dt * 2.5;

      if (d.solvedAlpha <= 0) {
        game.dogs.splice(i, 1);
        continue;
      }
    } else {
      if (d.fromRight) {
        d.x -= d.speed * dt;
        if (d.x < width / 2 + SETTINGS.hitZoneOffset) {
          game.dogs.splice(i, 1);
          loseLife();
          if (!game.running) return;
        }
      } else {
        d.x += d.speed * dt;
        if (d.x > width / 2 - SETTINGS.hitZoneOffset) {
          game.dogs.splice(i, 1);
          loseLife();
          if (!game.running) return;
        }
      }
    }
  }

  if (game.playerSpray) {
    game.playerSprayTimer -= dt;
    if (game.playerSprayTimer <= 0) {
      game.playerSpray = false;
    }
  }

  if (feedback.timer > 0) {
    feedback.timer -= dt;
  }
}

function loseLife() {
  game.lives--;
  showFeedback('CAUGHT! -1 ♥', '#e74c3c');

  if (game.lives <= 0) {
    endGame();
  }
}

function spawnDog() {
  const gameH = height - SETTINGS.drawPanelHeight;
  const fromRight = random() > 0.5;

  game.dogs.push({
    x: fromRight ? width + 90 : -90,
    y: gameH - 12,
    letter: random(LETTERS),
    speed:
      SETTINGS.baseDogSpeed +
      game.score * SETTINGS.speedPerPoint +
      random(SETTINGS.speedJitter),
    fromRight: fromRight,
    solved: false,
    solvedAlpha: 1,
    solvedVY: -60,
    wobble: random(TWO_PI),
  });
}

function drawPlayer(gameH) {
  const img = game.playerSpray ? playerWinImg : playerDrawImg;
  const px = width / 2;
  const py = gameH;
  const pw = SETTINGS.playerWidth;
  const ph = SETTINGS.playerHeight;

  if (img && img.width > 0) {
    image(img, px - pw / 2, py - ph, pw, ph);
  } else {
    fill('#4a9eff');
    noStroke();
    rect(px - 12, py - 65, 24, 65);
  }
}

function drawDogs() {
  for (const d of game.dogs) {
    drawDog(d);
  }
}

function drawDog(d) {
  const bounce = sin(d.wobble) * 5;
  const dw = SETTINGS.dogWidth;
  const dh = SETTINGS.dogHeight;

  push();

  if (d.solved) {
    tint(255, 255 * d.solvedAlpha);
  } else {
    noTint();
  }

  if (dogImg && dogImg.width > 0) {
    if (d.fromRight) {
      push();
      translate(d.x + dw / 2, d.y + bounce);
      scale(-1, 1);
      image(dogImg, -dw / 2, -dh, dw, dh);
      pop();
    } else {
      image(dogImg, d.x - dw / 2, d.y + bounce - dh, dw, dh);
    }
  } else {
    noStroke();
    fill('#8B5E3C');
    rect(d.x - 40, d.y + bounce - dh, 80, dh);
  }

  noTint();

  if (!d.solved) {
    const bx = d.x;
    const by = d.y + bounce - dh - 10;
    const bw = 44;
    const bh = 36;

    fill(...SETTINGS.bubbleColor);
    stroke(255, 255, 255, 160);
    strokeWeight(1.3);
    rect(bx - bw / 2, by - bh, bw, bh, 9);

    noStroke();
    fill(...SETTINGS.bubbleColor);
    triangle(bx - 7, by, bx + 7, by, bx, by + 10);

    fill(SETTINGS.letterColor);
    noStroke();
    useUIFont();
    textAlign(CENTER, CENTER);
    textSize(24);
    textStyle(BOLD);
    text(d.letter, bx, by - bh / 2 + 1);
  }

  pop();
}

function drawHUD() {
  push();
  useUIFont();
  fill(255);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(18);
  textStyle(BOLD);

  let livesText = '';
  for (let i = 0; i < SETTINGS.livesTotal; i++) {
    livesText += i < game.lives ? '♥ ' : '♡ ';
  }
  text(livesText.trim(), 14, 10);

  textAlign(RIGHT, TOP);
  text(`Score: ${game.score}`, width - 14, 10);
  pop();
}

function drawDrawPanel() {
  const panelY = height - SETTINGS.drawPanelHeight;

  noStroke();
  fill(5, 5, 20, 237);
  rect(0, panelY, width, SETTINGS.drawPanelHeight);

  stroke(150, 150, 255, 80);
  strokeWeight(2);
  line(0, panelY, width, panelY);

  noStroke();
  fill(200, 200, 255, 150);
  useUIFont();
  textAlign(CENTER, TOP);
  textSize(11);
  textStyle(NORMAL);
  text('Draw the letter above the dog, then tap Submit', width / 2, panelY + 5);

  image(drawLayer, 0, panelY + 22);

  noFill();
  stroke(255, 255, 255, 30);
  rect(0, panelY + 22, drawLayer.width, drawLayer.height);
}

function drawFeedback() {
  if (feedback.timer <= 0) return;

  push();
  useUIFont();
  fill(feedback.color);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(34);
  textStyle(BOLD);
  text(feedback.text, width / 2, height * 0.3);
  pop();
}

function showFeedback(txt, color) {
  feedback.text = txt;
  feedback.color = color;
  feedback.timer = 0.7;
}

function drawOverlay() {
  push();
  fill(0, 0, 0, 220);
  noStroke();
  rect(0, 0, width, height);

  useUIFont();
  fill('#f5a623');
  textAlign(CENTER, CENTER);
  textSize(34);
  textStyle(BOLD);

  if (game.lives <= 0 && game.score > 0) {
    text('Game Over!', width / 2, height / 2 - 70);
    fill(255);
    textSize(20);
    text(`Final score: ${game.score}`, width / 2, height / 2 - 28);
  } else {
    text('Letter Dodge', width / 2, height / 2 - 80);
    fill(255, 255, 255, 210);
    textSize(13);
    textStyle(NORMAL);
    text(
      'Dogs are charging at you from both sides!\nDraw the letter shown above each dog before it reaches you.',
      width / 2,
      height / 2 - 20
    );
  }

  pop();
}

function clearDraw() {
  drawLayer.clear();
  setupDrawLayer();
  hasStrokes = false;
}

function submitDrawing() {
  if (!game.running || !hasStrokes) return;

  let closestDog = null;
  let minDist = Infinity;

  for (const d of game.dogs) {
    if (d.solved) continue;
    const dist = d.fromRight ? d.x - width / 2 : width / 2 - d.x;
    if (dist < minDist) {
      minDist = dist;
      closestDog = d;
    }
  }

  if (!closestDog) {
    clearDraw();
    return;
  }

  if (analyzeDrawing(closestDog.letter)) {
    closestDog.solved = true;
    game.score++;
    game.playerSpray = true;
    game.playerSprayTimer = 0.8;
    showFeedback('✓ Nice!', '#2ecc71');
  } else {
    showFeedback('✗ Try again!', '#e74c3c');
  }

  clearDraw();
}

function analyzeDrawing(targetLetter) {
  const img = drawLayer.get();
  img.loadPixels();

  const w0 = img.width;
  const h0 = img.height;

  let minX = w0;
  let maxX = 0;
  let minY = h0;
  let maxY = 0;
  let count = 0;

  for (let y = 0; y < h0; y++) {
    for (let x = 0; x < w0; x++) {
      const idx = 4 * (y * w0 + x);
      const a = img.pixels[idx + 3];

      if (a > 20) {
        minX = min(minX, x);
        maxX = max(maxX, x);
        minY = min(minY, y);
        maxY = max(maxY, y);
        count++;
      }
    }
  }

  if (count < 25) return false;

  const bw = maxX - minX;
  const bh = maxY - minY;
  const coverage = count / (w0 * h0);

  return coverage > 0.006 && bw > 20 && bh > 30;
}

function mousePressed() {
  if (!isInDrawArea(mouseX, mouseY)) return;
  drawing = true;
  hasStrokes = true;
  drawLayer.line(mouseX, mouseY - drawAreaTop(), mouseX, mouseY - drawAreaTop());
}

function mouseDragged() {
  if (!drawing) return;
  if (!isInDrawArea(mouseX, mouseY)) return;

  drawLayer.line(
    pmouseX,
    pmouseY - drawAreaTop(),
    mouseX,
    mouseY - drawAreaTop()
  );
}

function mouseReleased() {
  drawing = false;
}

function touchStarted() {
  if (!isInDrawArea(mouseX, mouseY)) return false;
  drawing = true;
  hasStrokes = true;
  drawLayer.line(mouseX, mouseY - drawAreaTop(), mouseX, mouseY - drawAreaTop());
  return false;
}

function touchMoved() {
  if (!drawing) return false;
  if (!isInDrawArea(mouseX, mouseY)) return false;

  drawLayer.line(
    pmouseX,
    pmouseY - drawAreaTop(),
    mouseX,
    mouseY - drawAreaTop()
  );
  return false;
}

function touchEnded() {
  drawing = false;
  return false;
}

function drawAreaTop() {
  return height - SETTINGS.drawPanelHeight + 22;
}

function isInDrawArea(x, y) {
  const top = drawAreaTop();
  return x >= 0 && x <= width && y >= top && y <= top + drawLayer.height;
}