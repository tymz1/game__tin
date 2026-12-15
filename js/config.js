// ===== USTAWIENIA GRY =====
// wszystkie liczby w jednym miejscu – łatwo je zmienić bez szukania po kodzie

const CANVAS_WIDTH = 1024 // szerokość planszy w pikselach
const CANVAS_HEIGHT = 576 // wysokość planszy

const GRAVITY = 0.7 // o tyle co klatkę rośnie prędkość spadania
const GROUND_Y = 480 // na jakiej wysokości jest podłoga (liczone od góry ekranu)
const MOVE_SPEED = 5 // prędkość chodzenia (piksele na klatkę)
const JUMP_POWER = 20 // siła skoku

const ROUND_TIME = 60 // czas rundy w sekundach
const ROUNDS_TO_WIN = 2 // gramy do 2 wygranych rund

// odległości dla bota
const BOT_ATTACK_RANGE = 200 // gracz dalej niż to → bot podchodzi
const BOT_MIN_DISTANCE = 70 // gracz bliżej niż to → bot się odsuwa (żeby gracz też mógł go trafić)

// poziomy trudności bota
const BOT_LEVELS = {
  easy: {
    attackCooldown: 80, // ile klatek czeka między atakami (60 klatek to ok. 1 sekunda)
    attackChance: 0.5, // 50% szans, że zaatakuje, kiedy może
    dodgeChance: 0.003 // bardzo mała szansa na uskok
  },
  hard: {
    attackCooldown: 25, // atakuje dużo częściej
    attackChance: 0.9, // 90% szans na atak
    dodgeChance: 0.05 // często uskakuje przed ciosem
  }
}

// ===== POSTACIE =====
// każda animacja to jeden obrazek (spritesheet), na którym klatki są ułożone obok siebie
// attackBox.offset liczymy tak, jakby postać patrzyła w prawo – gdy patrzy w lewo, kod sam odbija hitbox

const SAMURAI = {
  name: 'MACK', // imię wyświetlane w HUD
  folder: './img/samuraiMack/', // folder z obrazkami tej postaci
  facesRight: true, // na obrazkach patrzy w prawo
  scale: 2.5, // obrazki są małe, więc je powiększamy
  offset: { x: 215, y: 157 }, // o ile przesunąć obrazek, żeby postać stała dokładnie w swoim hitboxie
  damage: 20, // ile życia zabiera jeden cios
  hitFrame: 4, // w której klatce animacji ataku miecz trafia
  attackBox: {
    offset: { x: 100, y: 50 }, // hitbox miecza jest przed postacią (po prawej)
    width: 160, // zasięg miecza
    height: 50
  },
  animations: {
    idle: { file: 'Idle.png', frames: 8 }, // stanie
    run: { file: 'Run.png', frames: 8 }, // bieg
    jump: { file: 'Jump.png', frames: 2 }, // skok w górę
    fall: { file: 'Fall.png', frames: 2 }, // spadanie
    attack: { file: 'Attack1.png', frames: 6 }, // cios
    takeHit: { file: 'Take Hit - white silhouette.png', frames: 4 }, // dostał cios
    death: { file: 'Death.png', frames: 6 } // śmierć
  }
}

const KENJI = {
  name: 'KENJI',
  folder: './img/kenji/',
  facesRight: false, // jego obrazki są narysowane patrzące w lewo
  scale: 2.5,
  offset: { x: 215, y: 167 },
  damage: 20,
  hitFrame: 2, // Kenji ma krótszy atak, więc trafia wcześniej
  attackBox: {
    offset: { x: 50, y: 50 }, // miecz zaczyna się tuż przy ciele
    width: 170,
    height: 50
  },
  animations: {
    idle: { file: 'Idle.png', frames: 4 },
    run: { file: 'Run.png', frames: 8 },
    jump: { file: 'Jump.png', frames: 2 },
    fall: { file: 'Fall.png', frames: 2 },
    attack: { file: 'Attack1.png', frames: 4 },
    takeHit: { file: 'Take hit.png', frames: 3 },
    death: { file: 'Death.png', frames: 7 }
  }
}
