(function () {
  'use strict';
  const puzzle = globalThis.CircuitPuzzle;
  const labels = globalThis.CircuitLabels;
  const app = document.querySelector('#app');
  const picker = document.querySelector('#language');
  const contact = 'https://t.me/AlexanderD_Tech';
  const timeLimit = 90;
  const key = 'ad-circuit-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}') ?? {}; } catch { /* Storage is optional. */ }
  let locale = Object.hasOwn(labels, saved.locale) ? saved.locale : 'en';
  let t = labels[locale];
  let best = Number.isInteger(saved.best) && saved.best >= 0 && saved.best <= 100 ? saved.best : 0;
  let mode = 'home';
  let stage = 0;
  let score = 0;
  let deadline = 0;
  let board = puzzle.makeBoard(puzzle.training);
  let timer = null;
  let telegram;

  function save() {
    try { localStorage.setItem(key, JSON.stringify({ locale, best })); } catch { /* The current game still works. */ }
  }

  function clock() {
    return puzzle.secondsLeft(deadline, Date.now());
  }

  function formatTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function endRound() {
    clearInterval(timer);
    mode = 'result';
    best = Math.max(best, score);
    save();
    render(true);
  }

  function expire() {
    if (mode !== 'round' || clock() > 0) return false;
    score += puzzle.terminalCount(board) * 10;
    endRound();
    return true;
  }

  function tick() {
    if (expire()) return;
    const counter = document.querySelector('#time-left');
    if (counter) {
      const value = formatTime(clock());
      if (counter.textContent !== value) counter.textContent = value;
    }
  }

  function start(next) {
    clearInterval(timer);
    mode = next;
    stage = 0;
    score = 0;
    board = puzzle.makeBoard(next === 'round' ? puzzle.rounds[0] : puzzle.training);
    if (next === 'round') {
      deadline = Date.now() + timeLimit * 1000;
      timer = setInterval(tick, 150);
    }
    render(true);
  }

  function nextCircuit(commitPoints) {
    if (mode !== 'round' || expire()) return;
    if (commitPoints) score += puzzle.terminalCount(board) * 10;
    if (stage === puzzle.rounds.length - 1) return endRound();
    stage += 1;
    board = puzzle.makeBoard(puzzle.rounds[stage]);
    render(true);
  }

  function stats() {
    const cards = mode === 'round'
      ? [[t.stage, `${stage + 1} / ${puzzle.rounds.length}`], [t.score, score], [t.timer, formatTime(clock()), 'time-left']]
      : [[t.best, best], [t.terminals, `${puzzle.terminalCount(board)} / 2`]];
    return `<dl class="stats">${cards.map(([label, value, id]) =>
      `<div><dt>${label}</dt><dd ${id ? 'id="time-left"' : ''}>${value}</dd></div>`).join('')}</dl>`;
  }

  function boardContent(interactive) {
    const connected = puzzle.powered(board);
    const cells = board.masks.map((mask, index) => {
      if (!mask) return '<div class="tile blank" aria-hidden="true"></div>';
      const role = index === board.source ? 'source' : board.terminals.includes(index) ? 'terminal' : 'wire';
      const live = connected.has(index);
      const exits = t.directions.filter((_, direction) => mask & (1 << direction));
      const label = `${role === 'wire' ? t.tile : t[role]} ${Math.floor(index / 4) + 1},${index % 4 + 1}: ${exits.join(', ')} · ${t[live ? 'live' : 'idle']}`;
      const parts = t.directions.map((_, direction) => mask & (1 << direction)
        ? `<i class="trace trace-${direction}" aria-hidden="true"></i>` : '').join('');
      const content = `${parts}<i class="junction" aria-hidden="true"></i>`;
      const classes = `tile ${role}${live ? ' powered' : ''}`;
      return role === 'wire' && interactive
        ? `<button type="button" class="${classes}" aria-label="${label}" data-cell="${index}">${content}</button>`
        : `<div class="${classes}" ${interactive && role !== 'wire' ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${content}</div>`;
    });
    return `<div class="board" ${interactive ? `role="group" aria-label="${t.board}"` : 'aria-hidden="true"'}>${cells.join('')}</div>`;
  }

  function button(action, label, primary, disabled = false) {
    return `<button type="button" class="${primary ? 'primary' : 'secondary'}" data-action="${action}"${disabled ? ' disabled' : ''}>${label}</button>`;
  }

  function gameScreen() {
    const home = mode === 'home';
    const practice = mode === 'practice';
    const connected = puzzle.terminalCount(board);
    const heading = home ? t.ready : practice ? t.practice : `${t.stage} ${stage + 1} / ${puzzle.rounds.length}`;
    const hint = home ? t.instructions : practice ? t.practiceIntro : t.liveIntro;
    const controls = home ? button('round', t.start, true) + button('practice', t.practice, false)
      : practice ? button('home', t.exit, false)
      : button('commit', stage === puzzle.rounds.length - 1 ? t.finish : t.commit, true, !connected)
        + button('skip', t.skip, false) + button('home', t.exit, false);
    return `<div class="game-layout"><section class="board-panel">${boardContent(!home)}</section>
      <section class="controls"><h2 id="screen-title" tabindex="-1">${heading}</h2>
      <p>${hint}</p>${stats()}
      ${mode === 'round' ? `<p class="terminals" role="status">${t.terminals}: <strong>${connected} / 2</strong></p>` : ''}
      <div class="actions">${controls}</div></section></div>`;
  }

  function resultScreen() {
    if (mode === 'practice-done') {
      return `<section class="result"><h2 id="screen-title" tabindex="-1">${t.practiceComplete}</h2>
        <p>${t.practiceWin}</p><div class="actions">${button('round', t.start, true) + button('home', t.exit, false)}</div></section>`;
    }
    const reward = puzzle.discount(score);
    const percent = new Intl.NumberFormat(locale, { style: 'percent' }).format(reward / 100);
    return `<section class="result"><h2 id="screen-title" tabindex="-1">${t.result}</h2>
      <div class="result-stats"><div><strong>${score}</strong><span>${t.score}</span></div>
      <div><strong>${percent}</strong><span>${t.resultText}</span></div></div>
      <p>${reward ? t.demo : t.noDiscount}</p>
      <div class="actions">${button('round', t.tryAgain, true)}
      <a class="secondary" id="contact" href="${contact}" target="_blank" rel="noopener noreferrer">${t.talk}</a>
      ${button('home', t.exit, false)}</div></section>`;
  }

  function render(focusHeading = false) {
    app.innerHTML = `<div class="heading"><p class="eyebrow">${t.channel}</p>
      <h1>${t.game}</h1><p>${t.intro}</p></div>
      ${mode === 'result' || mode === 'practice-done' ? resultScreen() : gameScreen()}`;
    const footer = document.querySelector('#foot');
    footer.textContent = t.demo;
    footer.hidden = mode === 'result' && score > 0;
    if (focusHeading) document.querySelector('#screen-title').focus({ preventScroll: true });
    if (['practice', 'round'].includes(mode)) telegram?.BackButton?.show();
    else telegram?.BackButton?.hide();
  }

  function setLanguage(nextLocale) {
    locale = nextLocale;
    t = labels[locale];
    document.documentElement.lang = locale;
    document.title = `${t.game} · AD Build Log`;
    document.querySelector('#language-label').textContent = t.language;
    picker.value = locale;
    render();
  }

  picker.addEventListener('change', () => {
    setLanguage(picker.value);
    save();
  });
  app.addEventListener('click', event => {
    const control = event.target.closest('[data-action], [data-cell], #contact');
    if (!control) return;
    if (control.id === 'contact' && telegram?.openTelegramLink) {
      event.preventDefault();
      telegram.openTelegramLink(contact);
    }
    if (control.dataset.cell !== undefined) {
      if (!['practice', 'round'].includes(mode) || expire()) return;
      const index = Number(control.dataset.cell);
      board.masks[index] = puzzle.rotate(board.masks[index]);
      if (mode === 'practice' && puzzle.terminalCount(board) === 2) {
        mode = 'practice-done';
        return render(true);
      }
      render();
      app.querySelector(`[data-cell="${index}"]`)?.focus({ preventScroll: true });
    } else {
      const { action } = control.dataset;
      if (action === 'commit' || action === 'skip') nextCircuit(action === 'commit');
      else if (action) start(action);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (mode === 'round') tick();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const bridge = window.Telegram?.WebApp;
    if (!bridge?.platform || bridge.platform === 'unknown') return;
    telegram = bridge;
    telegram.BackButton?.onClick(() => start('home'));
    telegram.ready();
    telegram.expand();
  });
  setLanguage(locale);
}());
