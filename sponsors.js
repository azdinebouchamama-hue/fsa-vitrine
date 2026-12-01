(() => {
  const viewport = document.getElementById('sponsors-viewport');
  const list = viewport.querySelector('.sponsors-list');
  const toggle = document.getElementById('sponsors-toggle');
  const pauseLabel = toggle.querySelector('[data-i="sponsorsPause"]');
  const resumeLabel = toggle.querySelector('[data-i="sponsorsResume"]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover)');
  const duplicate = list.cloneNode(true);
  duplicate.setAttribute('aria-hidden', 'true');
  duplicate.querySelectorAll('a').forEach(link => link.setAttribute('tabindex', '-1'));

  let paused = false;
  let visible = false;
  let frame = 0;
  let previousTime = 0;
  let position = 0;

  function setPaused(value) {
    paused = value;
    pauseLabel.hidden = value;
    resumeLabel.hidden = !value;
  }

  function advance(time) {
    frame = requestAnimationFrame(advance);
    const elapsed = previousTime ? Math.min(time - previousTime, 50) : 0;
    previousTime = time;

    if (paused || viewport.matches(':focus-within') ||
        (canHover.matches && viewport.matches(':hover'))) {
      position = viewport.scrollLeft;
      return;
    }

    // Keep fractional progress even when scrollLeft is rounded by the browser.
    position = (position + elapsed * 0.035) % list.getBoundingClientRect().width;
    viewport.scrollLeft = position;
  }

  function updateAnimation() {
    if (visible && !reducedMotion.matches) {
      if (!frame) {
        position = viewport.scrollLeft;
        previousTime = 0;
        frame = requestAnimationFrame(advance);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function updateMotionPreference() {
    const looping = !reducedMotion.matches;
    viewport.classList.toggle('is-looping', looping);
    toggle.hidden = !looping;

    if (looping) {
      list.after(duplicate);
      viewport.tabIndex = 0;
    } else {
      duplicate.remove();
      viewport.removeAttribute('tabindex');
      viewport.scrollLeft = 0;
    }
    updateAnimation();
  }

  toggle.addEventListener('click', () => setPaused(!paused));
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      setPaused(true);
    }
  });
  reducedMotion.addEventListener('change', updateMotionPreference);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateAnimation();
  }).observe(viewport);

  updateMotionPreference();
})();
