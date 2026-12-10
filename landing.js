const menuButton = document.querySelector('.menu-button');
const menu = document.querySelector('#menu');
const narrow = matchMedia('(max-width: 760px)');

function updateMenu(expanded = false) {
  menuButton.hidden = !narrow.matches;
  menuButton.setAttribute('aria-expanded', String(expanded));
}

narrow.addEventListener('change', () => updateMenu());
menuButton.addEventListener('click', () => updateMenu(menuButton.getAttribute('aria-expanded') === 'false'));
for (const link of menu.querySelectorAll('a')) {
  link.addEventListener('click', () => updateMenu());
}
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menuButton.getAttribute('aria-expanded') !== 'true') return;
  updateMenu();
  menuButton.focus();
});
updateMenu();

const siteHeader = document.querySelector('.top');
const heroEmblem = document.querySelector('.hero-emblem');
let headerFrame = 0;

function updateSiteHeader() {
  headerFrame = 0;
  const scrolled = window.scrollY > 8;
  const pastEmblem = scrolled && heroEmblem.getBoundingClientRect().bottom <= siteHeader.offsetHeight;
  siteHeader.classList.toggle('is-scrolled', scrolled);
  siteHeader.classList.toggle('is-past-emblem', pastEmblem);
}

function queueSiteHeader() {
  if (!headerFrame) headerFrame = requestAnimationFrame(updateSiteHeader);
}

updateSiteHeader();
window.addEventListener('scroll', queueSiteHeader, { passive: true });
window.addEventListener('resize', queueSiteHeader, { passive: true });
window.addEventListener('pageshow', queueSiteHeader);

const offer = document.querySelector('.services');
const services = [...offer.querySelectorAll('.service')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let offerInView = false;
let serviceFrame = 0;

function driftServices() {
  serviceFrame = 0;
  const viewportHeight = document.documentElement.clientHeight;
  const travel = narrow.matches ? 10 : 24;
  const offsets = services.map(service => {
    const box = service.getBoundingClientRect();
    const distance = box.top + box.height * 0.5 - viewportHeight * 0.55;
    return Math.max(-1, Math.min(1, distance / (viewportHeight * 0.65))) * travel;
  });
  services.forEach((service, index) => {
    const offset = offsets[index];
    service.style.setProperty('--service-image-offset', `${offset.toFixed(2)}px`);
    service.style.setProperty('--service-caption-offset', `${(offset * 0.44).toFixed(2)}px`);
  });
}

function queueServiceDrift() {
  if (offerInView && !reducedMotion.matches && !serviceFrame) {
    serviceFrame = requestAnimationFrame(driftServices);
  }
}

const offerObserver = new IntersectionObserver(([entry]) => {
  offerInView = entry.isIntersecting;
  queueServiceDrift();
}, { rootMargin: '90px 0px' });
offerObserver.observe(offer);
window.addEventListener('scroll', queueServiceDrift, { passive: true });
window.addEventListener('resize', queueServiceDrift, { passive: true });
reducedMotion.addEventListener('change', queueServiceDrift);

const serviceDetails = {
  deweloperski: {
    description: 'Pomożemy przy odbiorze technicznym lokalu od dewelopera. Potem prowadzimy wykończenie od projektu i doboru materiałów po odbiór gotowego mieszkania.',
    scope: ['Wsparcie przy odbiorze od dewelopera', 'Projekt wnętrza i dobór materiałów', 'Koordynacja prac i odbiór mieszkania'],
  },
  remont: {
    description: 'Zaczynamy od sprawdzenia instalacji i ścian. Na tej podstawie ustalamy zakres i wycenę, uwzględniając stan mieszkania i planowany układ wnętrza.',
    scope: ['Ocena instalacji i ścian przed wyceną', 'Wymiana instalacji w razie potrzeby', 'Prostowanie ścian i zmiana układu pomieszczeń'],
  },
  projekt: {
    description: 'Architekt zaczyna od rozmowy o tym, jak korzystasz z mieszkania. Na tej podstawie dopracowuje układ pomieszczeń, materiały i detale wnętrza.',
    scope: ['Układ pomieszczeń dopasowany do Twoich potrzeb', 'Dobór materiałów i wykończeń', 'Indywidualny projekt wnętrza'],
  },
  zabudowa: {
    description: 'Dopasowujemy zabudowę do wymiarów i układu pomieszczenia. Projekt, produkcję i montaż prowadzimy w ramach jednej usługi.',
    scope: ['Kuchnie i garderoby na wymiar', 'Zabudowy wnęk i szafki łazienkowe', 'Produkcja i montaż'],
  },
};

const serviceDialog = document.querySelector('#oferta-dialog');
const serviceDialogLayout = serviceDialog.querySelector('.service-dialog-layout');
const serviceDialogTitle = serviceDialog.querySelector('h2');
const serviceDialogDescription = serviceDialog.querySelector('p');
const serviceDialogImage = serviceDialog.querySelector('img');
const serviceDialogScope = serviceDialog.querySelector('.service-scope');
const contact = document.querySelector('#kontakt');

for (const trigger of offer.querySelectorAll('[data-service]')) {
  trigger.addEventListener('click', () => {
    const details = serviceDetails[trigger.dataset.service];
    const photo = trigger.querySelector('img');
    serviceDialogTitle.textContent = trigger.closest('.service').querySelector('h3').textContent;
    serviceDialogDescription.textContent = details.description;
    serviceDialogImage.src = photo.currentSrc || photo.src;
    serviceDialogScope.replaceChildren(...details.scope.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    serviceDialog.showModal();
    serviceDialogLayout.scrollTop = 0;
  });
}

let pointerOnServiceBackdrop = false;
serviceDialog.addEventListener('pointerdown', event => {
  pointerOnServiceBackdrop = event.target === serviceDialog;
});
serviceDialog.addEventListener('click', event => {
  if (pointerOnServiceBackdrop && event.target === serviceDialog) serviceDialog.close();
  pointerOnServiceBackdrop = false;
});
serviceDialog.querySelector('a').addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  serviceDialog.close();
  contact.focus({ preventScroll: true });
});

const projectDialog = document.querySelector('#projekt-dialog');
const projectTitle = document.querySelector('#projekt-dialog-tytul');
const projectImage = document.querySelector('#projekt-dialog-zdjecie');

for (const project of document.querySelectorAll('[data-project]')) {
  project.addEventListener('click', () => {
    const photo = project.querySelector('img');
    projectTitle.textContent = project.querySelector('.project-name').textContent;
    projectImage.src = photo.currentSrc || photo.src;
    projectImage.alt = photo.alt;
    projectDialog.showModal();
  });
}

const estimateDialog = document.querySelector('#wycena');
const estimate = document.querySelector('#estimate');
const area = document.querySelector('#area');
const packageSelect = document.querySelector('#package');
const result = document.querySelector('#result');
const currency = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 2 });

for (const trigger of document.querySelectorAll('[data-package]')) {
  trigger.addEventListener('click', () => {
    packageSelect.value = trigger.dataset.package;
    result.value = '';
    estimateDialog.showModal();
    area.focus();
  });
}

estimate.addEventListener('input', () => { result.value = ''; });
estimate.addEventListener('submit', event => {
  event.preventDefault();
  const rate = Number(packageSelect.selectedOptions[0].dataset.rate);
  const total = area.valueAsNumber * rate;
  result.value = Number.isFinite(total) ? `Orientacyjnie ${currency.format(total)}` : 'Podaj poprawną powierzchnię.';
});
