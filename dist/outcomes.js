(() => {
  // Only one sequence plays at a time so readers can follow its evidence.
  let pauseActive = () => {};
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.outcome').forEach(panel => {
    const play = panel.querySelector('.outcome-play');
    const steps = [...panel.querySelectorAll('ol li')];
    const startLabel = play.textContent;
    let index = -1;
    let timer;
    function pause() {
      clearInterval(timer);
      timer = null;
      play.textContent = motion.matches ? 'Next step →' : startLabel;
    }
    function advance() {
      index = (index + 1) % steps.length;
      steps.forEach((step, i) => {
        step.classList.toggle('current', i === index);
        if (i === index) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      if (index === steps.length - 1) pause();
    }
    play.hidden = false;
    pause();
    play.addEventListener('click', () => {
      if (timer) { pause(); return; }
      pauseActive();
      pauseActive = pause;
      if (!motion.matches) {
        play.textContent = 'Ⅱ Pause';
        timer = setInterval(advance, panel.classList.contains('harm') ? 6500 : 2300);
      }
      advance();
    });
    motion.addEventListener('change', pause);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  });
})();
