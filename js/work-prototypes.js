(() => {
  document.querySelectorAll('[data-dispatch-demo]').forEach((demo) => {
    const requests = {
      cooling: {
        title: 'Cooling system check',
        location: 'Northside Studio · 09:15',
        owner: 'Alex Morgan',
        priority: 'Needs assignment',
        status: 0
      },
      access: {
        title: 'Access panel reset',
        location: 'Harbor House · 10:40',
        owner: 'Jordan Lee',
        priority: 'On the schedule',
        status: 1
      },
      inspection: {
        title: 'Quarterly inspection',
        location: 'Elm Workshop · 13:00',
        owner: 'Sam Rivera',
        priority: 'Planned visit',
        status: 1
      }
    };
    const statusNames = ['New', 'Assigned', 'In progress', 'Complete'];
    const actionNames = ['Assign request', 'Start work', 'Mark complete', 'Completed'];
    const title = demo.querySelector('[data-dispatch-title]');
    const location = demo.querySelector('[data-dispatch-location]');
    const owner = demo.querySelector('[data-dispatch-owner]');
    const priority = demo.querySelector('[data-dispatch-priority]');
    const action = demo.querySelector('[data-dispatch-action]');
    const feedback = demo.querySelector('[data-dispatch-feedback]');
    const items = Array.from(demo.querySelectorAll('[data-dispatch-item]'));
    let activeKey = 'cooling';

    const render = () => {
      const request = requests[activeKey];
      title.textContent = request.title;
      location.textContent = request.location;
      owner.textContent = request.owner;
      priority.textContent = request.status === 3 ? 'Resolved' : request.priority;
      action.textContent = actionNames[request.status];
      action.disabled = request.status === 3;
      feedback.textContent = request.status === 0
        ? 'Ready for a team member to review.'
        : request.status === 3
          ? 'Request resolved in this sample.'
          : `Status: ${statusNames[request.status]}.`;
      items.forEach((item) => {
        const selected = item.dataset.dispatchItem === activeKey;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
        item.querySelector('.dispatch-item-status').textContent = statusNames[requests[item.dataset.dispatchItem].status];
      });
    };

    items.forEach((item) => {
      item.addEventListener('click', () => {
        activeKey = item.dataset.dispatchItem;
        render();
      });
    });
    action.addEventListener('click', () => {
      const request = requests[activeKey];
      if (request.status < 3) request.status += 1;
      render();
    });
    render();
  });

  document.querySelectorAll('[data-booking-demo]').forEach((demo) => {
    const slots = Array.from(demo.querySelectorAll('[data-booking-slot]'));
    const confirm = demo.querySelector('[data-booking-confirm]');
    const feedback = demo.querySelector('[data-booking-feedback]');
    const title = demo.querySelector('.booking-content h3');
    const date = demo.querySelector('.booking-date');
    const progress = Array.from(demo.querySelectorAll('.booking-progress span'));
    let selectedTime = slots.find((slot) => slot.getAttribute('aria-pressed') === 'true')?.dataset.bookingSlot || '09:30';
    let confirmed = false;

    slots.forEach((slot) => {
      slot.addEventListener('click', () => {
        selectedTime = slot.dataset.bookingSlot;
        confirmed = false;
        slots.forEach((option) => option.setAttribute('aria-pressed', String(option === slot)));
        title.textContent = 'Choose a time that works.';
        date.innerHTML = 'Wednesday, May 22 <span>Change date</span>';
        progress[1].classList.add('is-current');
        progress[2].classList.remove('is-current');
        confirm.innerHTML = 'Continue <span aria-hidden="true">→</span>';
        feedback.textContent = `Selected: ${selectedTime}`;
      });
    });

    confirm.addEventListener('click', () => {
      if (confirmed) {
        confirmed = false;
        title.textContent = 'Choose a time that works.';
        date.innerHTML = 'Wednesday, May 22 <span>Change date</span>';
        progress[1].classList.add('is-current');
        progress[2].classList.remove('is-current');
        confirm.innerHTML = 'Continue <span aria-hidden="true">→</span>';
        feedback.textContent = `Selected: ${selectedTime}`;
        return;
      }
      confirmed = true;
      title.textContent = 'You have a time reserved.';
      date.textContent = `Wednesday, May 22 · ${selectedTime}`;
      progress[1].classList.remove('is-current');
      progress[2].classList.add('is-current');
      confirm.textContent = 'Choose another time';
      feedback.textContent = `Sample booking ready for ${selectedTime}.`;
    });
  });

  document.querySelectorAll('[data-inventory-demo]').forEach((demo) => {
    const filter = demo.querySelector('[data-inventory-filter]');
    const rows = Array.from(demo.querySelectorAll('[data-stock-status]'));
    const feedback = demo.querySelector('[data-inventory-feedback]');
    const refresh = demo.querySelector('[data-inventory-refresh]');
    const render = () => {
      const visibleRows = rows.filter((row) => {
        const visible = filter.value === 'all' || row.dataset.stockStatus === filter.value;
        row.hidden = !visible;
        return visible;
      }).length;
      const label = filter.selectedOptions[0].textContent.toLowerCase();
      feedback.textContent = filter.value === 'all'
        ? 'Showing all sample stock.'
        : `Showing ${visibleRows} items: ${label}.`;
    };
    filter.addEventListener('change', render);
    refresh.addEventListener('click', () => {
      feedback.textContent = 'View refreshed · sample stock is unchanged.';
    });
    render();
  });
})();
