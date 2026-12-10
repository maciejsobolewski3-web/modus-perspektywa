const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function prepareHeading(heading) {
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  let wordIndex = 0;
  for (const node of textNodes) {
    const words = document.createDocumentFragment();
    for (const text of node.data.split(/(\s+)/)) {
      if (!text.trim()) {
        words.append(text);
        continue;
      }

      const mask = document.createElement('span');
      mask.className = 'reveal-word';
      mask.style.setProperty('--reveal-index', wordIndex++);
      const word = document.createElement('span');
      word.textContent = text;
      mask.append(word);
      words.append(mask);
    }
    node.replaceWith(words);
  }
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('is-revealed');
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px -96px 0px' });

  for (const target of document.querySelectorAll('[data-reveal-title], [data-reveal]')) {
    if (target.hasAttribute('data-reveal-title')) prepareHeading(target);
    else target.style.setProperty('--reveal-delay', `${Number(target.dataset.reveal)}ms`);
    target.classList.add('reveal-ready');
    observer.observe(target);
  }
}
