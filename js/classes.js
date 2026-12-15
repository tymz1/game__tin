// ===== KLASY =====
// Sprite  – wszystko, co rysujemy z obrazka (tło, sklep, postacie)
// Fighter – wojownik: Sprite + ruch, grawitacja, życie i atak (dziedziczy po Sprite)

class Sprite {
  // w nawiasie dostajemy obiekt z ustawieniami; jak czegoś nie podamy, bierze wartość po "="
  constructor({ position, imageSrc, scale = 1, frames = 1, offset = { x: 0, y: 0 } }) {
    this.position = position // pozycja na ekranie { x, y }
    this.image = new Image() // tworzymy obrazek
    this.image.src = imageSrc // przeglądarka zaczyna go wczytywać
    this.scale = scale // powiększenie (2.5 = 2,5 raza większy)
    this.offset = offset // przesunięcie obrazka przy rysowaniu

    this.frames = frames // ile klatek animacji jest na obrazku
    this.currentFrame = 0 // która klatka jest teraz rysowana
    this.frameCounter = 0 // licznik klatek gry
    this.frameDelay = 5 // co 5 klatek gry zmieniamy klatkę animacji (inaczej animacja byłaby za szybka)
    this.animationDone = false // zmieni się na true, gdy animacja dojdzie do końca
  }

  // rysuje aktualną klatkę na canvasie
  draw() {
    if (!this.image.complete || this.image.naturalWidth === 0) return // obrazek się jeszcze nie wczytał – nie rysujemy

    const frameWidth = this.image.width / this.frames // szerokość jednej klatki

    ctx.drawImage(
      this.image, // co rysujemy
      this.currentFrame * frameWidth, // skąd wycinamy klatkę – x na obrazku
      0, // y na obrazku – zawsze od góry
      frameWidth, // szerokość wycinka (jedna klatka)
      this.image.height, // wysokość wycinka
      this.position.x - this.offset.x, // gdzie rysujemy na canvasie – x
      this.position.y - this.offset.y, // gdzie rysujemy na canvasie – y
      frameWidth * this.scale, // szerokość po powiększeniu
      this.image.height * this.scale // wysokość po powiększeniu
    )
  }

  // przechodzi do następnej klatki animacji
  nextFrame() {
    this.frameCounter++ // minęła jedna klatka gry
    if (this.frameCounter % this.frameDelay !== 0) return // zmieniamy klatkę tylko co frameDelay razy

    if (this.currentFrame < this.frames - 1) {
      this.currentFrame++ // następna klatka
    } else {
      this.currentFrame = 0 // to była ostatnia – wracamy na początek
      this.animationDone = true // zapamiętujemy, że animacja się skończyła
    }
  }

  // wywoływane w każdej klatce gry
  update() {
    this.draw()
    this.nextFrame()
  }
}

class Fighter extends Sprite {
  constructor({ position, data }) {
    // super() wywołuje konstruktor klasy Sprite (rodzica)
    super({
      position: { x: position.x, y: position.y }, // kopia pozycji, żeby nie zmieniać oryginału
      imageSrc: data.folder + data.animations.idle.file, // na start obrazek "idle"
      scale: data.scale,
      frames: data.animations.idle.frames,
      offset: data.offset
    })

    this.name = data.name // imię postaci
    this.facesRight = data.facesRight // w którą stronę patrzy postać na samych obrazkach
    this.lookingLeft = false // w którą stronę patrzy teraz w grze (ustawia to lookAt)
    this.startPosition = { x: position.x, y: position.y } // tu postać wraca na początku rundy
    this.velocity = { x: 0, y: 0 } // prędkość w poziomie i w pionie
    this.width = 50 // hitbox ciała – szerokość
    this.height = 150 // hitbox ciała – wysokość
    this.damage = data.damage // ile zabiera jeden cios
    this.hitFrame = data.hitFrame // w której klatce ataku miecz trafia

    // prostokąt miecza – w nim musi być przeciwnik, żeby cios trafił
    this.attackBox = {
      position: { x: 0, y: 0 }, // liczona w update(), bo przesuwa się razem z postacią
      offset: data.attackBox.offset,
      width: data.attackBox.width,
      height: data.attackBox.height
    }

    this.input = { left: false, right: false } // "wciśnięte klawisze" – ustawia je klawiatura albo bot

    // wczytujemy od razu wszystkie animacje, żeby potem tylko podmieniać obrazek
    this.animations = {}
    for (const name in data.animations) { // name to po kolei: 'idle', 'run', 'jump'...
      const image = new Image()
      image.src = data.folder + data.animations[name].file // np. './img/kenji/' + 'Run.png'
      this.animations[name] = { image: image, frames: data.animations[name].frames }
    }

    this.reset() // ustawiamy wszystko jak na start rundy
  }

  // ustawia postać jak na początku rundy
  reset() {
    this.position.x = this.startPosition.x // wracamy na swoje miejsce
    this.position.y = this.startPosition.y
    this.velocity.x = 0 // zatrzymujemy postać
    this.velocity.y = 0
    this.health = 100 // pełne życie
    this.dead = false
    this.isAttacking = false
    this.input.left = false // "puszczamy" klawisze
    this.input.right = false
    this.playAnimation('idle') // stoi spokojnie
  }

  // wywoływane w każdej klatce gry
  update() {
    this.draw() // rysujemy postać
    this.nextFrame() // przesuwamy animację

    // ruch: pozycja zmienia się o prędkość
    this.position.x += this.velocity.x
    this.position.y += this.velocity.y

    // nie pozwalamy wyjść poza ekran
    if (this.position.x < 0) this.position.x = 0 // lewa krawędź
    if (this.position.x > CANVAS_WIDTH - this.width) this.position.x = CANVAS_WIDTH - this.width // prawa krawędź

    // grawitacja
    if (this.isOnGround()) {
      this.position.y = GROUND_Y - this.height // stawiamy postać równo na podłodze
      this.velocity.y = 0 // na ziemi nie spada
    } else {
      this.velocity.y += GRAVITY // w powietrzu spada coraz szybciej
    }

    // hitbox miecza przesuwa się razem z postacią
    if (this.lookingLeft) {
      // patrzy w lewo → miecz jest po lewej (lustrzane odbicie hitboxa)
      this.attackBox.position.x = this.position.x + this.width - this.attackBox.offset.x - this.attackBox.width
    } else {
      // patrzy w prawo → miecz jest przed nim, po prawej
      this.attackBox.position.x = this.position.x + this.attackBox.offset.x
    }
    this.attackBox.position.y = this.position.y + this.attackBox.offset.y
  }

  // nadpisujemy draw() ze Sprite: jeśli trzeba, rysujemy postać w lustrzanym odbiciu
  draw() {
    const needsFlip = this.lookingLeft === this.facesRight // obrazek patrzy w inną stronę niż postać w grze

    if (!needsFlip) {
      super.draw() // zwykłe rysowanie
      return
    }

    const centerX = this.position.x + this.width / 2 // środek postaci
    ctx.save() // zapamiętujemy ustawienia "pędzla"
    ctx.translate(centerX, 0) // stawiamy "lustro" na środku postaci
    ctx.scale(-1, 1) // odbijamy wszystko w poziomie
    ctx.translate(-centerX, 0) // wracamy, żeby rysować w tym samym miejscu
    super.draw() // rysujemy normalnie – wyjdzie odbite
    ctx.restore() // przywracamy normalny "pędzel"
  }

  // obraca postać w stronę przeciwnika (ale nie w trakcie ciosu)
  lookAt(other) {
    if (this.dead || this.isBusy()) return
    this.lookingLeft = other.position.x < this.position.x // przeciwnik po lewej → patrzymy w lewo
  }

  // nadpisujemy metodę z Sprite: animacja śmierci ma się zatrzymać na ostatniej klatce (postać leży)
  nextFrame() {
    if (this.animation === 'death' && this.currentFrame === this.frames - 1) return
    super.nextFrame() // w każdym innym wypadku robimy to samo co Sprite
  }

  // czy postać stoi na ziemi?
  isOnGround() {
    return this.position.y + this.height >= GROUND_Y // dół postaci sięga podłogi
  }

  jump() {
    if (this.dead || !this.isOnGround()) return // martwy nie skacze, w powietrzu też nie (brak podwójnego skoku)
    this.velocity.y = -JUMP_POWER // minus = w górę (y na canvasie rośnie w dół)
  }

  attack() {
    if (this.dead || this.isBusy()) return // nie można atakować w trakcie innego ataku albo po dostaniu ciosu
    this.isAttacking = true // od teraz sprawdzamy, czy cios trafi
    this.playAnimation('attack')
  }

  // wywoływane, gdy przeciwnik nas trafi
  takeHit(damage) {
    if (this.dead) return // martwego już nie bijemy

    this.health -= damage // odejmujemy życie
    if (this.health < 0) this.health = 0 // żeby nie zeszło poniżej zera
    this.isAttacking = false // nasz przerwany atak już nie trafi

    if (this.health === 0) {
      this.dead = true
      this.playAnimation('death')
    } else {
      this.playAnimation('takeHit')
    }
  }

  // czy trwa animacja, której nie wolno przerwać (cios albo "auć")?
  isBusy() {
    const important = this.animation === 'attack' || this.animation === 'takeHit'
    return important && !this.animationDone // ważna i jeszcze się nie skończyła
  }

  // zmiana zwykłej animacji (idle, run, jump, fall) – tylko jeśli wolno
  setAnimation(name) {
    if (this.dead) return // po śmierci animacja się już nie zmienia
    if (this.isBusy()) return // nie przerywamy ciosu ani "auć"
    if (this.animation === name) return // ta animacja już leci – nie zaczynamy jej od nowa
    this.playAnimation(name)
  }

  // odpala animację od pierwszej klatki
  playAnimation(name) {
    this.animation = name // zapamiętujemy nazwę, np. 'run'
    this.image = this.animations[name].image // podmieniamy obrazek
    this.frames = this.animations[name].frames // i liczbę klatek
    this.currentFrame = 0 // od początku
    this.animationDone = false
  }
}
