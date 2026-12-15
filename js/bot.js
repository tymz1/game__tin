// ===== BOT =====
// Bot nie oszukuje – steruje postacią tak samo jak człowiek:
// "wciska" lewo/prawo (fighter.input) i wywołuje attack() albo jump().
// Ma 3 proste reguły, które sprawdza w każdej klatce gry.

class Bot {
  constructor(fighter, target, level) {
    this.fighter = fighter // postać, którą steruje bot
    this.target = target // gracz, z którym walczy
    this.level = level // ustawienia trudności z BOT_LEVELS (config.js)
    this.cooldown = 0 // ile klatek musi jeszcze minąć do następnego ataku
  }

  // wywoływane w każdej klatce gry
  update() {
    const me = this.fighter // krótsza nazwa, żeby kod był czytelniejszy
    const playerOnLeft = this.target.position.x < me.position.x // po której stronie jest gracz
    const distance = Math.abs(this.target.position.x - me.position.x) // odległość (zawsze dodatnia)

    // na początku każdej klatki "puszczamy klawisze"
    me.input.left = false
    me.input.right = false

    if (me.dead || this.target.dead) return // ktoś nie żyje – bot nic nie robi

    // Reguła 1: ustaw się w dobrej odległości od gracza
    if (distance > BOT_ATTACK_RANGE) {
      // za daleko → idź w stronę gracza
      if (playerOnLeft) me.input.left = true
      else me.input.right = true
    } else if (distance < BOT_MIN_DISTANCE) {
      // za blisko → odsuń się od gracza
      if (playerOnLeft) me.input.right = true
      else me.input.left = true
    }

    // Reguła 2: kiedy gracz jest w zasięgu, co jakiś czas atakuj
    if (this.cooldown > 0) this.cooldown-- // odliczamy czas do następnego ataku

    const inRange = distance >= BOT_MIN_DISTANCE && distance <= BOT_ATTACK_RANGE // czy gracz jest w zasięgu miecza
    if (inRange && this.cooldown === 0) {
      if (Math.random() < this.level.attackChance) me.attack() // losujemy, czy atakuje (Math.random() daje liczbę 0–1)
      this.cooldown = this.level.attackCooldown // i tak czekamy, zanim znowu "pomyśli" o ataku
    }

    // Reguła 3: kiedy gracz atakuje, czasem uskocz
    if (this.target.isAttacking && Math.random() < this.level.dodgeChance) {
      me.jump()
    }
  }
}
