const story = document.querySelector('.process-story');
const steps = [...story.querySelectorAll('.process-step')];
const stage = story.querySelector('.process-frames');
const desktop = matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)');

const frames = steps.map(step => {
  const frame = step.querySelector('img').cloneNode();
  frame.className = 'process-frame';
  return frame;
});
stage.append(...frames);

let currentStep = -1;
let nearStory = false;
let scrollFrame = 0;

function showStep(index) {
  if (index === currentStep) return;
  if (currentStep !== -1) {
    steps[currentStep].classList.remove('is-current');
    frames[currentStep].classList.remove('is-current');
  }
  steps[index].classList.add('is-current');
  frames[index].classList.add('is-current');
  currentStep = index;
}

function trackStep() {
  scrollFrame = 0;
  const readingLine = document.documentElement.clientHeight * 0.53;
  const index = steps.findLastIndex(step => step.getBoundingClientRect().top <= readingLine);
  showStep(Math.max(0, index));
}

function queueStep() {
  if (nearStory && !scrollFrame) scrollFrame = requestAnimationFrame(trackStep);
}

function prepareFrames() {
  const useStage = desktop.matches;
  story.classList.toggle('has-sticky-stage', useStage);
  if (useStage && nearStory) {
    // All four photos share a frame, so load them before the reader reaches each step.
    for (const frame of frames) frame.loading = 'eager';
  }
  queueStep();
}

const observer = new IntersectionObserver(([entry]) => {
  nearStory = entry.isIntersecting;
  prepareFrames();
}, { rootMargin: '350px 0px' });
observer.observe(story);
window.addEventListener('scroll', queueStep, { passive: true });
window.addEventListener('resize', queueStep, { passive: true });
desktop.addEventListener('change', prepareFrames);

showStep(0);
prepareFrames();
