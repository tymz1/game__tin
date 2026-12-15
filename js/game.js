// ===== GŁÓWNY PLIK GRY =====
// tu jest: tworzenie obiektów, pętla gry, sterowanie, rundy i obsługa HTML

const canvas = document.querySelector('canvas') // bierzemy canvas z HTML
const ctx = canvas.getContext('2d') // "pędzel" do rysowania 2D
canvas.width = CANVAS_WIDTH // ustawiamy rozmiar planszy
canvas.height = CANVAS_HEIGHT

// elementy HTML, które będziemy zmieniać z JS – trzymamy je w jednym obiekcie
const ui = {
  playerHealth: document.getElementById('playerHealth'), // pasek życia gracza
  enemyHealth: document.getElementById('enemyHealth'), // pasek życia przeciwnika
  playerWins: document.getElementById('playerWins'), // kwadraciki wygranych gracza
  enemyWins: document.getElementById('enemyWins'), // kwadraciki wygranych przeciwnika
  enemyName: document.getElementById('enemyName'), // imię przeciwnika ("KENJI (BOT)")
  timer: document.getElementById('timer'), // zegar
  roundInfo: document.getElementById('roundInfo'), // "Runda 1"
  message: document.getElementById('message'), // napis na środku ekranu
  menu: document.getElementById('menu'), // ekran menu
  pauseScreen: document.getElementById('pauseScreen'), // ekran pauzy
  gameOver: document.getElementById('gameOver'), // ekran końca gry
  winnerText: document.getElementById('winnerText'), // "MACK wygrywa!"
  stats: document.getElementById('stats') // bilans z botem
}

// ===== OBIEKTY W GRZE =====
const background = new Sprite({ position: { x: 0, y: 0 }, imageSrc: './img/background.png' }) // tło
const shop = new Sprite({
  position: { x: 600, y: 128 }, // gdzie stoi sklep
  imageSrc: './img/shop.png',
  scale: 2.75,
  frames: 6 // sklep też jest animowany (dym z komina)
})
const player = new Fighter({ position: { x: 150, y: 0 }, data: SAMURAI }) // gracz po lewej
const enemy = new Fighter({ position: { x: 800, y: 0 }, data: KENJI }) // przeciwnik po prawej

// ===== STAN GRY =====
let state = 'menu' // w czym jesteśmy: 'menu', 'fight', 'roundEnd', 'paused' albo 'gameOver'
let mode = 'bot' // 'bot' = gra z botem, '2p' = dwóch graczy
let botLevel = 'easy' // poziom bota: 'easy' albo 'hard'
let bot = null // tu będzie obiekt Bot (w trybie 2 graczy zostaje null)
let round = 1 // numer rundy
let wins = { player: 0, enemy: 0 } // ile rund wygrał każdy
let timeLeft = ROUND_TIME // ile sekund zostało
let showHitboxes = false // czy rysować prostokąty kolizji (klawisz H)
let messageTimer = null // timer chowający napis na środku

// ===== PĘTLA GRY =====
// requestAnimationFrame wywołuje tę funkcję ok. 60 razy na sekundę
function gameLoop() {
  requestAnimationFrame(gameLoop) // "zawołaj mnie znowu przy następnej klatce"
  if (state === 'paused') return // pauza: nic nie liczymy, obraz stoi

  // 1. tło
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, canvas.width, canvas.height) // czyścimy ekran
  background.update() // rysujemy tło
  shop.update() // rysujemy sklep
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)' // lekka biała mgiełka...
  ctx.fillRect(0, 0, canvas.width, canvas.height) // ...żeby postacie bardziej się wyróżniały

  // 2. sterowanie
  if (state === 'fight' && bot) bot.update() // w trybie z botem bot "wciska klawisze" za Kenjiego
  moveFighter(player)
  moveFighter(enemy)
  player.lookAt(enemy) // postacie zawsze odwracają się do siebie przodem
  enemy.lookAt(player)

  // 3. fizyka i rysowanie postaci
  player.update()
  enemy.update()
  if (showHitboxes) drawHitboxes() // tryb do pokazywania kolizji

  // 4. ciosy i koniec rundy – tylko w trakcie walki
  if (state === 'fight') {
    checkHit(player, enemy) // czy gracz trafił przeciwnika
    checkHit(enemy, player) // czy przeciwnik trafił gracza
    checkRoundEnd() // czy runda się skończyła
  }
}

// ustawia prędkość i animację postaci na podstawie "wciśniętych klawiszy"
function moveFighter(fighter) {
  fighter.velocity.x = 0 // domyślnie stoi w miejscu

  if (state === 'fight' && !fighter.dead) { // ruszać się można tylko w trakcie walki
    if (fighter.input.left) fighter.velocity.x = -MOVE_SPEED // w lewo
    else if (fighter.input.right) fighter.velocity.x = MOVE_SPEED // w prawo
  }

  // wybieramy animację
  if (fighter.velocity.y < 0) fighter.setAnimation('jump') // leci w górę
  else if (fighter.velocity.y > 0) fighter.setAnimation('fall') // spada
  else if (fighter.velocity.x !== 0) fighter.setAnimation('run') // biegnie
  else fighter.setAnimation('idle') // stoi
}

// sprawdza, czy dwa prostokąty na siebie nachodzą
function collide(a, b) {
  return (
    a.position.x < b.position.x + b.width && // lewy bok a jest przed prawym bokiem b
    a.position.x + a.width > b.position.x && // prawy bok a jest za lewym bokiem b
    a.position.y < b.position.y + b.height && // góra a jest nad dołem b
    a.position.y + a.height > b.position.y // dół a jest pod górą b
  )
}

// sprawdza, czy atak trafił – tylko w tej klatce animacji, w której miecz uderza
function checkHit(attacker, defender) {
  if (!attacker.isAttacking) return // nie atakuje – nie ma czego sprawdzać
  if (attacker.currentFrame !== attacker.hitFrame) return // miecz jeszcze nie doszedł do celu

  attacker.isAttacking = false // jeden atak = najwyżej jedno trafienie

  if (collide(attacker.attackBox, defender)) { // miecz dotyka przeciwnika?
    defender.takeHit(attacker.damage) // zabieramy życie
    updateHealthBars() // odświeżamy paski w HTML
  }
}

// rysuje prostokąty kolizji – przydaje się do pokazania, jak działa trafienie
function drawHitboxes() {
  for (const fighter of [player, enemy]) { // dla obu postaci
    ctx.strokeStyle = 'lime' // zielony = ciało
    ctx.strokeRect(fighter.position.x, fighter.position.y, fighter.width, fighter.height)

    ctx.strokeStyle = fighter.isAttacking ? 'red' : 'yellow' // czerwony, gdy trwa atak, inaczej żółty
    const box = fighter.attackBox
    ctx.strokeRect(box.position.x, box.position.y, box.width, box.height) // miecz
  }
}

// ===== RUNDY =====

// start nowej gry po kliknięciu przycisku w menu
function startGame(selectedMode, level) {
  document.activeElement.blur() // zdejmujemy focus z przycisku, żeby spacja nie "klikała" go drugi raz
  mode = selectedMode
  botLevel = level

  if (mode === 'bot') {
    bot = new Bot(enemy, player, BOT_LEVELS[level]) // bot steruje przeciwnikiem i walczy z graczem
    ui.enemyName.textContent = enemy.name + ' (BOT)'
  } else {
    bot = null // dwóch graczy – bez bota
    ui.enemyName.textContent = enemy.name
  }

  wins = { player: 0, enemy: 0 } // zerujemy wynik
  round = 1
  hide(ui.menu) // chowamy wszystkie ekrany
  hide(ui.gameOver)
  hide(ui.pauseScreen)
  startRound()
}

function startRound() {
  player.reset() // postacie wracają na start
  enemy.reset()
  player.lookAt(enemy) // i od razu patrzą na siebie
  enemy.lookAt(player)
  timeLeft = ROUND_TIME // pełny czas
  updateHealthBars()
  updateHud()
  showMessage('Runda ' + round, 1200) // napis "Runda 1" na 1,2 sekundy
  state = 'fight' // zaczynamy walkę
}

function checkRoundEnd() {
  if (player.dead || enemy.dead || timeLeft <= 0) endRound() // ktoś zginął albo skończył się czas
}

function endRound() {
  state = 'roundEnd' // od teraz nie można się ruszać ani bić

  // wygrywa ten, kto ma więcej życia (działa też, gdy skończy się czas)
  let text = 'Remis'
  if (player.health > enemy.health) {
    wins.player++
    text = player.name + ' wygrywa rundę'
  } else if (enemy.health > player.health) {
    wins.enemy++
    text = enemy.name + ' wygrywa rundę'
  }

  updateHud() // dorysowujemy złoty kwadracik
  showMessage(text, 2500)

  // po 2,5 sekundy: następna runda albo koniec gry
  setTimeout(() => {
    if (wins.player >= ROUNDS_TO_WIN || wins.enemy >= ROUNDS_TO_WIN) {
      endGame() // ktoś ma już 2 wygrane
    } else {
      round++
      startRound()
    }
  }, 2500)
}

function endGame() {
  state = 'gameOver'
  const playerWon = wins.player > wins.enemy // czy wygrał gracz 1

  if (playerWon) {
    ui.winnerText.textContent = player.name + ' wygrywa!'
  } else {
    ui.winnerText.textContent = enemy.name + ' wygrywa!'
  }

  if (mode === 'bot') saveStats(playerWon) // statystyki liczymy tylko w grze z botem
  show(ui.gameOver)
}

function goToMenu() {
  state = 'menu'
  player.reset() // w tle postacie stoją na swoich miejscach
  enemy.reset()
  updateHealthBars()
  hide(ui.pauseScreen)
  hide(ui.gameOver)
  show(ui.menu)
}

function togglePause() {
  if (state === 'fight') { // walka → pauza
    state = 'paused'
    show(ui.pauseScreen)
  } else if (state === 'paused') { // pauza → walka
    state = 'fight'
    hide(ui.pauseScreen)
  }
}

// zegar: co sekundę odejmujemy 1, ale tylko w trakcie walki (w pauzie stoi)
setInterval(() => {
  if (state !== 'fight') return
  timeLeft--
  ui.timer.textContent = timeLeft
}, 1000)

// ===== HTML / HUD =====

function show(element) {
  element.classList.remove('hidden') // usuwamy klasę hidden → element widać
}

function hide(element) {
  element.classList.add('hidden') // dodajemy klasę hidden → element znika
}

// pokazuje napis na środku i chowa go po podanym czasie (w milisekundach)
function showMessage(text, duration) {
  ui.message.textContent = text
  show(ui.message)
  clearTimeout(messageTimer) // kasujemy poprzedni timer, żeby nie schował nowego napisu
  messageTimer = setTimeout(() => hide(ui.message), duration)
}

function updateHealthBars() {
  ui.playerHealth.style.width = player.health + '%' // np. 60 → "60%"
  ui.enemyHealth.style.width = enemy.health + '%'
}

function updateHud() {
  ui.timer.textContent = timeLeft
  ui.roundInfo.textContent = 'Runda ' + round
  renderWins(ui.playerWins, wins.player)
  renderWins(ui.enemyWins, wins.enemy)
}

// tworzy kwadraciki z wygranymi rundami: złoty = wygrana, pusty = jeszcze nie
function renderWins(element, count) {
  element.innerHTML = '' // usuwamy stare kwadraciki
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    const dot = document.createElement('span') // nowy element <span>
    if (i < count) {
      dot.className = 'dot won' // wygrana runda
    } else {
      dot.className = 'dot' // jeszcze niewygrana
    }
    element.appendChild(dot) // dodajemy go do HTML
  }
}

// ===== STATYSTYKI (zapisywane w przeglądarce, zostają po odświeżeniu strony) =====

function loadStats() {
  try {
    const saved = localStorage.getItem('stats') // tekst zapisany w przeglądarce albo null
    if (saved) return JSON.parse(saved) // zamieniamy tekst z powrotem na obiekt
  } catch (error) {
    // np. przeglądarka blokuje localStorage – wtedy po prostu zaczynamy od zera
  }
  return { wins: 0, losses: 0 }
}

function saveStats(playerWon) {
  const stats = loadStats()
  if (playerWon) stats.wins++
  else stats.losses++

  try {
    localStorage.setItem('stats', JSON.stringify(stats)) // localStorage trzyma tylko tekst, więc obiekt → JSON
  } catch (error) {
    // nie udało się zapisać – gra działa dalej bez statystyk
  }
  showStats()
}

function showStats() {
  const stats = loadStats()
  ui.stats.textContent = 'Bilans z botem: ' + stats.wins + ' W / ' + stats.losses + ' P'
}

// ===== STEROWANIE =====

// które klawisze robią co (event.code to fizyczny klawisz, działa też z Caps Lockiem)
const controls = {
  player: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', attack: 'Space' },
  enemy: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', attack: 'ArrowDown' }
}

// jedna funkcja do obsługi klawiszy dla obu postaci
// pressed = true przy wciśnięciu, false przy puszczeniu
function handleKey(fighter, keys, code, pressed) {
  if (code === keys.left) fighter.input.left = pressed // trzymamy lewo / puszczamy
  if (code === keys.right) fighter.input.right = pressed // trzymamy prawo / puszczamy
  if (pressed && code === keys.jump) fighter.jump() // skok tylko przy wciśnięciu
  if (pressed && code === keys.attack) fighter.attack() // atak tylko przy wciśnięciu
}

window.addEventListener('keydown', (event) => {
  const gameKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
  if (gameKeys.includes(event.code)) event.preventDefault() // spacja i strzałki nie przewijają strony

  if (event.repeat) return // przytrzymany klawisz nie spamuje ataku

  if (event.code === 'KeyP' || event.code === 'Escape') togglePause() // pauza
  if (event.code === 'KeyH') showHitboxes = !showHitboxes // włącz / wyłącz hitboxy

  if (state !== 'fight') return // poza walką reszta klawiszy nic nie robi

  handleKey(player, controls.player, event.code, true) // gracz 1 zawsze z klawiatury
  if (mode === '2p') handleKey(enemy, controls.enemy, event.code, true) // gracz 2 tylko w trybie 2 graczy
})

window.addEventListener('keyup', (event) => {
  handleKey(player, controls.player, event.code, false) // puszczenie klawisza
  if (mode === '2p') handleKey(enemy, controls.enemy, event.code, false)
})

// ===== STEROWANIE DOTYKOWE (telefon) =====
// przyciski na ekranie "udają" klawisze gracza 1 – korzystamy z tej samej funkcji handleKey

function touchControl(action, pressed) {
  if (action === 'pause') {
    if (pressed) togglePause() // pauza tylko przy wciśnięciu
    return
  }
  if (pressed && state !== 'fight') return // poza walką przyciski nic nie robią
  const code = controls.player[action] // np. 'left' → 'KeyA'
  handleKey(player, controls.player, code, pressed)
}

const touchButtons = document.querySelectorAll('.touch-btn') // wszystkie przyciski dotykowe
for (const button of touchButtons) {
  const action = button.dataset.action // wartość z data-action w HTML

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault() // bez zaznaczania i przybliżania
    touchControl(action, true) // palec na przycisku = wciśnięty klawisz
  })
  button.addEventListener('pointerup', () => touchControl(action, false)) // palec podniesiony
  button.addEventListener('pointerleave', () => touchControl(action, false)) // palec zjechał z przycisku
  button.addEventListener('pointercancel', () => touchControl(action, false)) // np. przyszło powiadomienie
}

// ===== DOPASOWANIE DO EKRANU (responsywność) =====
// gra zawsze ma 1024x576, a my ją tylko zmniejszamy albo powiększamy, żeby zmieściła się w oknie

const gameBox = document.querySelector('.game')

function fitToScreen() {
  const scaleX = window.innerWidth / CANVAS_WIDTH // ile razy gra mieści się w szerokości okna
  const scaleY = window.innerHeight / CANVAS_HEIGHT // ile razy mieści się w wysokości
  const scale = Math.min(scaleX, scaleY) // bierzemy mniejszą, żeby zmieściła się w obu
  gameBox.style.transform = 'translate(-50%, -50%) scale(' + scale + ')' // środek okna + skala całości: canvas, HUD i menu
}

window.addEventListener('resize', fitToScreen) // zmiana rozmiaru okna albo obrót telefonu
fitToScreen() // i raz na start

// ===== PRZYCISKI =====
document.getElementById('btnEasy').addEventListener('click', () => startGame('bot', 'easy'))
document.getElementById('btnHard').addEventListener('click', () => startGame('bot', 'hard'))
document.getElementById('btn2p').addEventListener('click', () => startGame('2p', botLevel))
document.getElementById('btnAgain').addEventListener('click', () => startGame(mode, botLevel)) // ten sam tryb jeszcze raz
document.getElementById('btnMenu').addEventListener('click', goToMenu)
document.getElementById('btnResume').addEventListener('click', togglePause)
document.getElementById('btnPauseMenu').addEventListener('click', goToMenu)

// ===== START =====
document.getElementById('playerName').textContent = player.name // imiona z config.js
ui.enemyName.textContent = enemy.name
updateHud() // pierwsze wypełnienie HUD
showStats() // bilans w menu
gameLoop() // odpalamy pętlę gry
