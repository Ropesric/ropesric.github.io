(() => {
  const board = document.getElementById('puzzle-board');
  if (!board) return;

  const stages = [
    { key: 'idea', name: 'Idea', note: 'Find the opportunity' },
    { key: 'brd', name: 'BRD', note: 'Agree on business needs' },
    { key: 'bdd', name: 'BDD', note: 'Make behavior testable' },
    { key: 'design', name: 'Design', note: 'Shape the solution' },
    { key: 'ux', name: 'UX', note: 'Map the user journey' },
    { key: 'backend', name: 'Backend', note: 'Build product behavior' },
    { key: 'infrastructure', name: 'Infrastructure', note: 'Prepare for real use' },
    { key: 'customer-ready', name: 'Customer ready', note: 'Support the launch' }
  ];

  const startButton = document.getElementById('game-start');
  const intro = document.getElementById('game-intro');
  const play = document.getElementById('game-play');
  const complete = document.getElementById('game-complete');
  const status = document.getElementById('game-status');
  const progressCount = document.getElementById('game-progress-count');
  const progressBar = document.getElementById('game-progress-bar');
  const progress = document.querySelector('.game-progress');
  const moveEarlier = document.getElementById('move-earlier');
  const moveLater = document.getElementById('move-later');
  const hintButton = document.getElementById('game-hint');
  const restartButton = document.getElementById('game-restart');
  const playAgainButton = document.getElementById('game-play-again');
  let order = [];
  let selectedKey = null;
  let started = false;

  const shuffleStages = () => {
    let shuffled;
    do {
      shuffled = [...stages];
      for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
      }
    } while (shuffled.every((stage, index) => stage.key === stages[index].key));
    return shuffled;
  };

  const setStatus = (message) => {
    if (status) status.textContent = message;
  };

  const selectedIndex = () => order.findIndex((stage) => stage.key === selectedKey);

  const renderBoard = () => {
    const correctCount = order.reduce((total, stage, index) => total + Number(stage.key === stages[index].key), 0);
    if (progressCount) progressCount.textContent = String(correctCount);
    if (progressBar) progressBar.style.width = `${(correctCount / stages.length) * 100}%`;
    if (progress) progress.setAttribute('aria-valuenow', String(correctCount));
    if (moveEarlier) moveEarlier.disabled = !selectedKey || selectedIndex() === 0;
    if (moveLater) moveLater.disabled = !selectedKey || selectedIndex() === order.length - 1;

    board.replaceChildren(...order.map((stage, index) => {
      const item = document.createElement('li');
      item.className = 'puzzle-slot';
      const tile = document.createElement('button');
      tile.className = 'puzzle-tile';
      tile.type = 'button';
      tile.dataset.puzzleStage = stage.key;
      tile.setAttribute('aria-pressed', String(stage.key === selectedKey));
      const isCorrect = stage.key === stages[index].key;
      tile.setAttribute('aria-label', `Position ${index + 1}: ${stage.name}${isCorrect ? ', correct position' : ''}`);
      if (isCorrect) tile.classList.add('is-correct');

      const name = document.createElement('span');
      name.className = 'puzzle-tile-name';
      name.textContent = stage.name;
      const note = document.createElement('span');
      note.className = 'puzzle-tile-note';
      note.textContent = stage.note;
      tile.append(name, note);
      item.append(tile);
      return item;
    }));

    if (correctCount === stages.length && started) finishGame();
  };

  const startGame = () => {
    order = shuffleStages();
    selectedKey = null;
    started = true;
    if (intro) intro.hidden = true;
    if (complete) complete.hidden = true;
    if (play) play.hidden = false;
    setStatus('Choose a stage to move it. Tap a second stage to swap their places.');
    renderBoard();
    board.querySelector('button')?.focus();
  };

  const finishGame = () => {
    started = false;
    selectedKey = null;
    if (play) play.hidden = true;
    if (complete) complete.hidden = false;
    document.getElementById('game-complete-title')?.focus();
  };

  const moveSelected = (offset) => {
    const from = selectedIndex();
    const to = from + offset;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    const movedStage = order[to];
    renderBoard();
    board.querySelector(`[data-puzzle-stage="${movedStage.key}"]`)?.focus();
    setStatus(`${movedStage.name} moved to position ${to + 1}.`);
  };

  startButton?.addEventListener('click', startGame);
  restartButton?.addEventListener('click', startGame);
  playAgainButton?.addEventListener('click', startGame);
  moveEarlier?.addEventListener('click', () => moveSelected(-1));
  moveLater?.addEventListener('click', () => moveSelected(1));

  board.addEventListener('click', (event) => {
    const tile = event.target.closest('[data-puzzle-stage]');
    if (!tile) return;
    const key = tile.dataset.puzzleStage;
    if (!selectedKey) {
      selectedKey = key;
      renderBoard();
      board.querySelector(`[data-puzzle-stage="${key}"]`)?.focus();
      const stage = order.find((item) => item.key === key);
      setStatus(`${stage.name} selected. Choose another stage to swap, or use the move controls.`);
      return;
    }
    if (selectedKey === key) {
      selectedKey = null;
      renderBoard();
      board.querySelector(`[data-puzzle-stage="${key}"]`)?.focus();
      setStatus('Selection cleared. Choose a stage to move.');
      return;
    }

    const sourceIndex = order.findIndex((stage) => stage.key === selectedKey);
    const targetIndex = order.findIndex((stage) => stage.key === key);
    [order[sourceIndex], order[targetIndex]] = [order[targetIndex], order[sourceIndex]];
    selectedKey = null;
    renderBoard();
    board.querySelector(`[data-puzzle-stage="${key}"]`)?.focus();
    setStatus(`Swapped positions ${sourceIndex + 1} and ${targetIndex + 1}.`);
  });

  hintButton?.addEventListener('click', () => {
    const nextIndex = order.findIndex((stage, index) => stage.key !== stages[index].key);
    if (nextIndex < 0) return;
    setStatus(`Hint: position ${nextIndex + 1} should be ${stages[nextIndex].name}.`);
  });
})();
