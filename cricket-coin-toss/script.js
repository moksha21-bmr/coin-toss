(() => {
  const STORAGE_KEY = 'cricket-toss-state-v1';

  const coin = document.getElementById('coin');
  const coinShadow = document.getElementById('coinShadow');
  const flipBtn = document.getElementById('flipBtn');
  const nextTossNumberEl = document.getElementById('nextTossNumber');
  const resultLine = document.getElementById('resultLine');
  const historyStrip = document.getElementById('historyStrip');
  const resetBtn = document.getElementById('resetBtn');
  const teamHomeInput = document.getElementById('teamHome');
  const teamAwayInput = document.getElementById('teamAway');

  /**
   * THE RULE (do not change): the toss sequence must always alternate
   * strictly, starting with TAILS on toss #1:
   *   toss 1 -> TAILS
   *   toss 2 -> HEADS
   *   toss 3 -> TAILS
   *   toss 4 -> HEADS
   *   ...and so on forever.
   *
   * This is guaranteed structurally, not by chance: every flip adds
   * exactly 180 degrees (plus full spins for visual flair, which are
   * multiples of 360 and therefore never change which face lands
   * forward). So the outcome never depends on randomness.
   */
  function resultForToss(tossNumber) {
    return tossNumber % 2 === 1 ? 'tails' : 'heads';
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) throw new Error('no state');
      const parsed = JSON.parse(raw);
      if (typeof parsed.flipCount !== 'number' || !Array.isArray(parsed.history) || typeof parsed.rotation !== 'number') {
        throw new Error('bad shape');
      }
      return parsed;
    } catch (e) {
      return { flipCount: 0, rotation: 0, history: [] };
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function renderHistory() {
    if (state.history.length === 0) {
      historyStrip.innerHTML = '<span class="history-empty">No tosses yet — flip to begin.</span>';
      return;
    }
    historyStrip.innerHTML = state.history
      .map(entry => {
        const cls = entry.result === 'heads' ? 'history-chip--heads' : 'history-chip--tails';
        const label = entry.result === 'heads' ? 'H' : 'T';
        return `<span class="history-chip ${cls}"><span class="chip-num">#${entry.toss}</span>${label}</span>`;
      })
      .join('');
    historyStrip.scrollLeft = historyStrip.scrollWidth;
  }

  function renderInitial() {
    coin.style.transform = `rotateY(${state.rotation}deg)`;
    nextTossNumberEl.textContent = state.flipCount + 1;
    renderHistory();
    if (state.history.length > 0) {
      const last = state.history[state.history.length - 1];
      resultLine.textContent = summaryLine(last);
    }
  }

  function summaryLine(entry) {
    const callingTeam = entry.result === 'heads' ? teamHomeInput.value.trim() || 'Team A' : teamAwayInput.value.trim() || 'Team B';
    const faceLabel = entry.result === 'heads' ? 'HEADS' : 'TAILS';
    return `${faceLabel} — ${callingTeam} wins the toss (toss #${entry.toss})`;
  }

  function randomSpins() {
    // 3 to 6 full spins purely for visual flair.
    // Full 360 turns never change which face ends up forward.
    return 3 + Math.floor(Math.random() * 4);
  }

  function doFlip() {
    flipBtn.disabled = true;

    const tossNumber = state.flipCount + 1;
    const result = resultForToss(tossNumber);

    const delta = randomSpins() * 360 + 180;
    const newRotation = state.rotation + delta;

    coin.classList.add('spinning');
    coinShadow.classList.add('spinning');
    coin.style.transform = `rotateY(${newRotation}deg)`;

    resultLine.textContent = 'Spinning…';

    const onDone = () => {
      coin.removeEventListener('transitionend', onDone);
      coin.classList.remove('spinning');
      coinShadow.classList.remove('spinning');

      state.flipCount = tossNumber;
      state.rotation = newRotation;
      state.history.push({ toss: tossNumber, result });
      saveState();

      nextTossNumberEl.textContent = state.flipCount + 1;
      const entry = state.history[state.history.length - 1];
      resultLine.textContent = summaryLine(entry);
      renderHistory();

      flipBtn.disabled = false;
    };

    coin.addEventListener('transitionend', onDone, { once: true });
  }

  flipBtn.addEventListener('click', doFlip);

  resetBtn.addEventListener('click', () => {
    state = { flipCount: 0, rotation: 0, history: [] };
    saveState();
    coin.style.transition = 'none';
    coin.style.transform = 'rotateY(0deg)';
    // force reflow so the next flip re-enables the transition cleanly
    void coin.offsetWidth;
    coin.style.transition = '';
    nextTossNumberEl.textContent = 1;
    resultLine.textContent = '\u00A0';
    renderHistory();
  });

  renderInitial();
})();
