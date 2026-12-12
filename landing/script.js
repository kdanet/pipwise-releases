'use strict';

const select = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => [...root.querySelectorAll(query)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function enter(element, from = 'translateY(6px)') {
  if (motion.matches || !element.animate) return;
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate(
    [{ opacity: .52, transform: from }, { opacity: 1, transform: 'none' }],
    { duration: 340, easing: 'cubic-bezier(.18,.78,.25,1)' }
  );
}

function selectOne(buttons, active) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === active)));
}

// Все ссылки остаются относительными и при открытии с диска, и на /Pipwise/.
const mast = select('.mast');
const menu = select('#toggle');
function setMenu(open) {
  mast.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  select('use', menu).setAttribute('href', open ? '#close' : '#menu');
}
menu.addEventListener('click', () => {
  const open = !mast.classList.contains('menu-open');
  setMenu(open);
  if (open) select('#nav a').focus({preventScroll: true});
});
document.addEventListener('click', event => {
  if (!event.target.closest('#toggle')) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!mast.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mast.classList.contains('menu-open')) {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 825px)').addEventListener('change', () => setMenu(false));

function showInstall() {
  if (location.hash === '#install') select('#install').open = true;
}
select('footer [href="#install"]').addEventListener('click', () => {select('#install').open = true;});
window.addEventListener('hashchange', showInstall);
showInstall();

const slides = [
  ['board', 'Партия', 'Партия с Искрой на стандартной доске Pipwise'],
  ['lesson', 'Урок', 'Урок Пипа с заданием на доске'],
  ['review', 'Разбор', 'Сравнение хода игрока и хода Гросса'],
  ['book', 'Турнир', 'Полуфинал Кубка набережной и турнирная сетка'],
  ['medals', 'Награды', 'Коллекция медалей в профиле'],
];
let slide = 0;
const device = select('#hero-shot');
function step(direction) {
  slide = (slide + direction + slides.length) % slides.length;
  const [file, name, description] = slides[slide];
  const image = select('img', device);
  image.src = device.href = 'shots/' + file + '.png';
  image.alt = description;
  device.setAttribute('aria-label', 'Увеличить снимок. ' + description);
  select('.slide-name').textContent = name;
  enter(image, 'translateX(' + (direction * 12) + '%)');
}
select('.prev').addEventListener('click', () => step(-1));
select('.next').addEventListener('click', () => step(1));
select('.showcase').addEventListener('keydown', event => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  }
});
let touch;
device.addEventListener('touchstart', event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
device.addEventListener('touchend', event => {
  if (!touch) return;
  const dx = event.changedTouches[0].clientX - touch.clientX;
  const dy = event.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
    event.preventDefault();
    step(dx > 0 ? -1 : 1);
  }
  touch = null;
}, {passive:false});

// Выбор позы Fold меняет и снимок, и его увеличенную версию.
const modes = all('.modes button');
const preview = select('#postures');
const frame = select('.frame', preview);
const caption = document.createElement('p');
caption.id = 'mode-info';
caption.setAttribute('aria-live', 'polite');
caption.textContent = select('.modes [aria-pressed="true"] small').textContent;
select('.modes').after(caption);
for (const button of modes) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    selectOne(modes, button);
    const mode = button.dataset.mode;
    const image = select('img', frame);
    caption.textContent = select('small', button).textContent;
    preview.dataset.mode = mode;
    image.src = frame.href = 'shots/' + mode + '.png';
    image.alt = button.innerText.split('\n')[0] + '. ' + caption.textContent;
    enter(image, 'scale(.96)');
  });
}
select('.lens').addEventListener('click', () => frame.click());

// В упражнении видны пункты 8–1 из стартовой позиции коротких нард.
const game = select('.mini-game');
const points = all('.points button');
const hint = select('#hint');
const answer = select('#answer');
function clearAttempts() {
  points.forEach(point => point.classList.remove('miss', 'target'));
}
points.forEach(point => point.addEventListener('click', () => {
  if (game.classList.contains('solved')) return;
  clearAttempts();
  if (point.value === '5') {
    point.classList.add('target');
    game.classList.add('solved');
    answer.textContent = 'Верно! Ходы 8/5 и 6/5 закрывают пятый пункт.';
    hint.textContent = 'Ещё раз';
    points.forEach(item => item.setAttribute('aria-disabled','true'));
  } else {
    point.classList.add('miss');
    answer.textContent = 'Попробуйте ещё раз. С пункта 8 отнимите 3, а с 6 — 1.';
    enter(point, 'translateX(3px)');
  }
}));
hint.addEventListener('click', () => {
  clearAttempts();
  if (game.classList.contains('solved')) {
    game.classList.remove('solved');
    points.forEach(point => point.removeAttribute('aria-disabled'));
    answer.textContent = 'Выберите пункт на доске';
    hint.textContent = 'Подсказка';
    points[0].focus({preventScroll:true});
  } else {
    answer.textContent = 'С 8 идите на три пункта вправо, с 6 — на один. Обе шашки попадут на 5.';
    select('[value="5"]', game).classList.add('target');
  }
});

// Реплики и советы из data/Rival.kt
const opponents = {
  kubik: ["Кубик", "Ставлю на удачу. Она мне должна!", "Кубик любит рисковать. Занимайте пункты, которые он освобождает."],
  lada: ["Лада", "У меня всё по местам. А у вас?", "Пока Лада укрепляет дом, выводите дальние шашки из её половины."],
  yar: ["Яр", "Кто первым добежит до дома?", "Яр уходит вперёд. Закройте дорогу тем, кто отстал."],
  sova: ["Сова", "Люблю, когда есть и второй план, и третий.", "Сова держит несколько путей открытыми. Сначала перекройте самый короткий."],
  rif: ["Риф", "Видите проход? Пока он открыт.", "Проводите дальние шашки через разрыв, пока Риф не замкнул ряд."],
  iskra: ["Искра", "Мне хватит одной ошибки. Начнём?", "Искра давит на отставшие шашки. Выведите их пораньше."],
  vega: ["Вега", "До финиша далеко. Я уже считаю шаги.", "Считайте пипсы. Если вы отстаёте, задержите Вегу блоком."],
  baron: ["Барон", "Доска большая. Посмотрим, кому хватит места.", "Занимайте новые пункты. Высокие стопки оставляют Барону простор."],
  gross: ["Гросс", "Итак, мы встретились. Считайте на ход вперёд.", "Сравните два хода и для каждого найдите сильнейший ответ Гросса."],
};
const rivals = all('.cast button');
const bio = select('.rival-info');
for (const button of rivals) {
  button.addEventListener('click', () => {
    const [name, quote, tip] = opponents[button.dataset.id];
    selectOne(rivals, button);
    select('h3', bio).textContent = name;
    select('blockquote', bio).textContent = '«' + quote + '»';
    select('p', bio).textContent = tip;
    enter(bio);
  });
}

// Видео не загружается до нажатия. Закрытие останавливает и звук, и загрузку.
const viewer = select('#viewer');
const content = select('.media-content', viewer);
let origin;
if (typeof viewer.showModal === 'function') {
  for (const link of all('[data-zoom], [data-video]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      origin = document.activeElement;
      const video = link.hasAttribute('data-video');
      const media = document.createElement(video ? 'video' : 'img');
      if (video) {
        media.controls = true;
        media.playsInline = true;
        media.setAttribute('aria-label', 'Бросок, ход, урок и победа в Pipwise. В ролике только звуки игры.');
      } else {
        media.alt = select('img', link)?.alt || link.innerText;
      }
      select('#media-title').textContent = video ? 'Pipwise в игре' :
        link === device ? slides[slide][1] : link === frame ? 'Pipwise на Android' : link.innerText;
      media.src = link.href;
      content.replaceChildren(media);
      viewer.showModal();
      if (video) media.play().catch(() => { /* Доступны стандартные кнопки воспроизведения. */ });
    });
  }
  select('button', viewer).addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    const video = select('video', viewer);
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    content.replaceChildren();
    origin?.focus({preventScroll:true});
  });
}
