document.addEventListener('DOMContentLoaded', () => {
  const filterButtons = document.querySelectorAll('[data-filter]');
  const taskCards = Array.from(document.querySelectorAll('[data-task-card]'));
  const sortSelect = document.getElementById('taskSort');

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      filterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');

      const filter = button.dataset.filter;
      taskCards.forEach((card) => {
        const isVisible = filter === 'all' || card.dataset.status === filter;
        card.hidden = !isVisible;
      });
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      const list = document.getElementById('taskList');
      if (!list) return;

      const priorityWeight = { High: 1, Medium: 2, Low: 3 };
      const sortedCards = [...taskCards].sort((a, b) => {
        if (sortSelect.value === 'due') {
          return (a.dataset.due || '9999-12-31').localeCompare(b.dataset.due || '9999-12-31');
        }

        if (sortSelect.value === 'priority') {
          return (priorityWeight[a.dataset.priority] || 4) - (priorityWeight[b.dataset.priority] || 4);
        }

        return String(b.dataset.created).localeCompare(String(a.dataset.created));
      });

      sortedCards.forEach((card) => list.appendChild(card));
    });
  }

  document.querySelectorAll('[data-auto-submit]').forEach((select) => {
    select.addEventListener('change', () => select.form.submit());
  });

  document.querySelectorAll('[data-confirm-delete]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm('Delete this QA task?')) {
        event.preventDefault();
      }
    });
  });
});
