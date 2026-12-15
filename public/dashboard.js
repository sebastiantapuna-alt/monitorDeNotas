const searchInput = document.querySelector('#student-search');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const studentRows = [...document.querySelectorAll('.student-row')];
const emptyState = document.querySelector('#empty-state');
const visibleCount = document.querySelector('#visible-count');
const toast = document.querySelector('#toast');
let activeFilter = 'todos';
let toastTimeout;

function updateStudentList() {
  const query = searchInput.value.trim().toLocaleLowerCase('es');
  let visible = 0;

  studentRows.forEach((row) => {
    const matchesSearch = row.dataset.search.includes(query);
    const matchesFilter = activeFilter === 'todos'
      || row.dataset.category === activeFilter
      || row.dataset.category === 'ambos';
    const shouldShow = matchesSearch && matchesFilter;

    row.hidden = !shouldShow;
    if (shouldShow) visible += 1;
  });

  visibleCount.textContent = String(visible);
  emptyState.hidden = visible !== 0;
}

searchInput.addEventListener('input', updateStudentList);
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isSelected = filterButton === button;
      filterButton.classList.toggle('selected', isSelected);
      filterButton.setAttribute('aria-pressed', String(isSelected));
    });
    updateStudentList();
  });
});

document.querySelector('#clear-filters').addEventListener('click', () => {
  searchInput.value = '';
  activeFilter = 'todos';
  filterButtons.forEach((button) => {
    const isSelected = button.dataset.filter === 'todos';
    button.classList.toggle('selected', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  });
  updateStudentList();
  searchInput.focus();
});

document.querySelector('#review-button').addEventListener('click', () => {
  toast.textContent = 'La revisión de Google Sheets y los avisos de WhatsApp aún no están conectados. Los resultados son ejemplos simulados.';
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 4500);
});

document.querySelectorAll('.row-action').forEach((button) => {
  button.addEventListener('click', () => {
    toast.textContent = 'El detalle estará disponible cuando se conecten los datos de estudiantes.';
    toast.classList.add('visible');
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 4500);
  });
});

const sidebar = document.querySelector('#sidebar');
const menuButton = document.querySelector('#mobile-menu');
menuButton.addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
});

sidebar.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    sidebar.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
  });
});
