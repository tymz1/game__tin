# Pojedynek Samurajów

Projekt semestralny – gra przeglądarkowa w czystym HTML, CSS i JavaScript (bez frameworków i bibliotek).

**Autor:** Tymoteusz Bartoszak, s35439, grupa Gln I.3 32c

Bijatyka 2D dla jednego gracza (z botem) albo dla dwóch graczy przy jednej klawiaturze. Walka na rundy do dwóch wygranych, z animowanymi postaciami, zegarem, pauzą i statystykami zapisywanymi w przeglądarce.

---

## Jak uruchomić

1. Rozpakuj paczkę – grafiki są już w folderze `img/`.
2. Otwórz `index.html` w przeglądarce albo przez Live Server w VS Code.
3. Stare pliki `script.js` i `js/utils.js` nie są już potrzebne.

Gra to same pliki statyczne, więc da się ją wrzucić na GitHub Pages albo na szuflandię bez żadnej konfiguracji.

## Sterowanie

| | Gracz 1 | Gracz 2 |
|---|---|---|
| Ruch | A / D | ← / → |
| Skok | W | ↑ |
| Atak | Spacja | ↓ |

**P** albo **Esc** – pauza. **H** – pokazuje hitboxy (przydaje się do tłumaczenia kolizji).

Na telefonie i tablecie pojawiają się przyciski dotykowe: ◀ ▶ (ruch), ▲ (skok), ⚔ (atak) i II (pauza). Najlepiej grać z telefonem obróconym poziomo. Tryb dwóch graczy jest na telefonie ukryty, bo drugi gracz potrzebuje klawiatury.

## Struktura plików

```
index.html      – struktura strony: HUD, menu, pauza, ekran końca gry, canvas
style.css       – wygląd: paski życia, przyciski, nakładki, ukrywanie elementów
js/config.js    – wszystkie ustawienia i dane postaci (liczby w jednym miejscu)
js/classes.js   – klasy Sprite i Fighter (rysowanie, animacje, fizyka, atak)
js/bot.js       – klasa Bot (sztuczny przeciwnik)
js/game.js      – pętla gry, sterowanie, rundy, obsługa HTML
```

Kolejność `<script>` w HTML ma znaczenie: `game.js` korzysta ze wszystkiego, co jest w plikach wczytanych przed nim.

---

## Jak to działa – po kolei

### 1. Pętla gry
`gameLoop()` w `game.js` wywołuje się ok. 60 razy na sekundę dzięki `requestAnimationFrame`. W każdej klatce robi cztery rzeczy:
1. rysuje tło i sklep,
2. ustawia ruch postaci (z klawiatury albo od bota),
3. liczy fizykę i rysuje postacie,
4. sprawdza trafienia i czy runda się skończyła.

### 2. Animacje (spritesheety)
Każda animacja to jeden obrazek z kilkoma klatkami obok siebie. `draw()` wycina z niego jedną klatkę (`currentFrame * frameWidth`) i rysuje ją powiększoną. `nextFrame()` co 5 klatek gry przechodzi do następnej klatki animacji. Zmiana animacji (np. z biegu na skok) to podmiana obrazka w `playAnimation()`.

### 3. Fizyka
Każda postać ma pozycję i prędkość. Co klatkę: `pozycja += prędkość`. W powietrzu prędkość w dół rośnie o `GRAVITY`, więc postać spada coraz szybciej. Na ziemi prędkość pionowa jest zerowana. Skok to ustawienie prędkości na `-JUMP_POWER`. Minus, bo na canvasie oś y rośnie w dół.

### 4. Trafienia
Każda postać ma dwa prostokąty:
- **ciało** (zielony po wciśnięciu H),
- **miecz** – `attackBox` (żółty, czerwony w trakcie ataku).

Cios trafia, gdy miecz nachodzi na ciało przeciwnika (`collide()`), ale sprawdzamy to tylko w jednej klatce animacji – `hitFrame`, czyli w momencie, gdy miecz faktycznie uderza. Po sprawdzeniu `isAttacking` zmienia się na `false`, więc jeden atak trafia najwyżej raz.

### 4a. Obracanie postaci
Postacie zawsze odwracają się przodem do przeciwnika (`lookAt()`), także po przeskoczeniu nad nim. W `config.js` każda postać ma `facesRight`, czyli informację, w którą stronę patrzy na samych obrazkach. Jeśli w grze ma patrzeć w drugą stronę, `draw()` rysuje ją w lustrzanym odbiciu: `ctx.scale(-1, 1)` względem środka postaci. Hitbox miecza też jest wtedy odbijany na drugą stronę.

### 5. Bot
Bot steruje Kenjim tak samo jak człowiek – ustawia `input.left` / `input.right` i woła `attack()` albo `jump()`. Ma 3 reguły:
1. za daleko od gracza → podchodzi, za blisko → odsuwa się,
2. gracz w zasięgu → co jakiś czas atakuje (z losową szansą),
3. gracz atakuje → czasem uskakuje.

Poziom trudności to tylko inne liczby w `BOT_LEVELS` (jak często atakuje, jak często uskakuje).

### 6. Stany gry
Zmienna `state` mówi, w czym jesteśmy: `menu`, `fight`, `roundEnd`, `paused`, `gameOver`. Od niej zależy, czy działają klawisze, czy leci zegar i czy sprawdzamy trafienia. Pauza to po prostu `return` na początku pętli gry.

### 7. HTML i CSS
Gra rysuje się na canvasie, ale cały interfejs (paski życia, zegar, menu, ekrany) to zwykły HTML na wierzchu (`position: absolute`). JS zmienia szerokość paska życia (`style.width = health + '%'`), a CSS płynnie go animuje (`transition`). Ekrany pokazujemy i chowamy, dodając / usuwając klasę `hidden`.

### 7a. Responsywność
Gra ma zawsze wewnętrzny rozmiar 1024×576, a funkcja `fitToScreen()` liczy, ile razy zmieści się ona w oknie (osobno w szerokości i wysokości), i bierze mniejszą z tych liczb. Potem CSS skaluje cały kontener `.game` (`transform: scale(...)`), więc canvas, HUD i menu zmieniają rozmiar razem i nic się nie rozjeżdża. Funkcja odpala się na starcie i przy każdej zmianie rozmiaru okna albo obrocie telefonu (`resize`).

Media query `@media (hover: none) and (pointer: coarse)` wykrywa urządzenie dotykowe bez myszki. Wtedy pokazuje przyciski dotykowe (`.touch-only`) i chowa rzeczy potrzebne tylko z klawiaturą (`.keyboard-only`). Przyciski dotykowe "udają" klawisze gracza 1, czyli wołają tę samą funkcję `handleKey()` co klawiatura. Używają zdarzeń `pointerdown` / `pointerup`, które działają i dla palca, i dla myszki.

### 8. Statystyki
Bilans gier z botem zapisuje się w `localStorage`, więc zostaje po odświeżeniu strony. `localStorage` przechowuje tylko tekst, dlatego obiekt zamieniamy na JSON (`JSON.stringify`) i z powrotem (`JSON.parse`).

---

## Pytania, które może zadać prowadzący

**Czym jest canvas i `ctx`?**
`<canvas>` to element HTML, na którym można rysować z JS. `ctx` (kontekst 2D) to obiekt z metodami do rysowania, np. `fillRect`, `drawImage`.

**Czemu `requestAnimationFrame`, a nie `setInterval`?**
Przeglądarka sama wywołuje funkcję przed odświeżeniem ekranu, więc animacja jest płynna i zatrzymuje się, gdy karta jest w tle.

**Co to jest dziedziczenie i `super()`?**
`Fighter extends Sprite` – wojownik ma wszystko, co Sprite (rysowanie, animacje), plus swoje rzeczy. `super()` w konstruktorze wywołuje konstruktor Sprite. `super.nextFrame()` wywołuje wersję metody z klasy rodzica.

**Po co jest `offset`?**
Obrazek postaci jest dużo większy niż jej hitbox (ma dużo pustego miejsca). `offset` przesuwa obrazek tak, żeby postać stała dokładnie w swoim prostokącie.

**Czemu cios nie trafia kilka razy pod rząd?**
Bo zaraz po sprawdzeniu trafienia ustawiamy `isAttacking = false`.

**Czemu nie można przerwać ciosu bieganiem?**
`isBusy()` zwraca `true`, dopóki animacja ataku albo "auć" się nie skończy, a `setAnimation()` wtedy nic nie zmienia.

**Czy strona jest responsywna?**
Tak. Gra skaluje się do każdego okna z zachowaniem proporcji (`fitToScreen()` + `transform: scale`), a na urządzeniach dotykowych media query pokazuje przyciski na ekranie.

**Jak działa odbicie postaci?**
`ctx.scale(-1, 1)` odwraca oś x, więc wszystko rysuje się w lustrze. Przesuwamy "lustro" na środek postaci (`translate`), żeby odbita postać została w tym samym miejscu. `save()` i `restore()` przywracają potem normalne rysowanie.

**Czy bot oszukuje?**
Nie. Używa tych samych funkcji co gracz i ma ten sam zasięg, prędkość i obrażenia. Różni się tylko tym, że decyzje podejmuje kod.

**Czemu `event.code`, a nie `event.key`?**
`event.code` to fizyczny klawisz, więc sterowanie działa też z włączonym Caps Lockiem.

**Po co `event.preventDefault()`?**
Żeby spacja i strzałki nie przewijały strony w trakcie gry.

**Po co `try / catch` przy `localStorage`?**
Niektóre przeglądarki (np. w trybie prywatnym) mogą blokować zapis. Wtedy gra działa dalej, tylko bez statystyk.

---

## Rzeczy, które warto pokazać na żywo

- **H** w trakcie walki – widać prostokąty ciała i miecza, łatwo wytłumaczyć trafienia.
- Zmiana `GRAVITY` albo `JUMP_POWER` w `config.js` – postacie skaczą inaczej.
- Zmiana `ROUNDS_TO_WIN` na 3 – gra do trzech wygranych, kwadraciki w HUD same się dopasowują.
- Zmiana liczb w `BOT_LEVELS` – bot robi się łatwiejszy albo trudniejszy.

## Grafiki i inspiracja

- Postacie: darmowe paczki „Martial Hero” i „Martial Hero 2” (LuizMelo, itch.io).
- Tło i sklep: darmowa paczka „Oak Woods” (brullov, itch.io).
- Pomysł na grę: tutorial „Fighting Game” z kanału Chris Courses. Kod jest napisany od nowa, a menu, bot, rundy, pauza, tryb hitboxów i statystyki to rzeczy dodane w tej wersji.
