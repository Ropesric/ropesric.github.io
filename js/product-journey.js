(() => {
  const anatomy = [
    {
      key: 'interface',
      label: '01 · The people',
      title: 'A request begins in a customer app',
      description: 'The customer describes the issue, shares useful details, and sees what to expect next.',
      output: 'Customer app and staff workspace'
    },
    {
      key: 'workflow',
      label: '02 · The handoff',
      title: 'The right person picks up the work',
      description: 'A shared queue keeps ownership, timing, and progress legible as a request moves between people.',
      output: 'Request states, assignment rules, notifications'
    },
    {
      key: 'services',
      label: '03 · The logic',
      title: 'Product rules turn intent into action',
      description: 'Application services check permissions, assign work, change status, and keep each screen in sync.',
      output: 'Application services and API contracts'
    },
    {
      key: 'data',
      label: '04 · The memory',
      title: 'The product remembers useful context',
      description: 'A connected record keeps the customer, request, assignment, and history together.',
      output: 'Product data and integration map'
    },
    {
      key: 'operations',
      label: '05 · The backbone',
      title: 'The service stays ready behind the scenes',
      description: 'Deployment, monitoring, access, and recovery help the product remain available and supportable.',
      output: 'Cloud environment and operating plan'
    }
  ];

  document.querySelectorAll('[data-product-anatomy]').forEach((product) => {
    const buttons = Array.from(product.querySelectorAll('[data-anatomy-part]'));
    if (!buttons.length) return;
    const label = product.querySelector('[data-anatomy-label]');
    const title = product.querySelector('[data-anatomy-title]');
    const description = product.querySelector('[data-anatomy-description]');
    const output = product.querySelector('[data-anatomy-output]');
    const setLayer = (key) => {
      const index = anatomy.findIndex((layer) => layer.key === key);
      if (index < 0) return;
      const layer = anatomy[index];
      product.dataset.activeLayer = key;
      if (label) label.textContent = layer.label;
      if (title) title.textContent = layer.title;
      if (description) description.textContent = layer.description;
      if (output) output.textContent = layer.output;
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.anatomyPart === key));
      });
      document.dispatchEvent(new CustomEvent('ropesric:anatomychange', { detail: { ...layer, index } }));
    };
    buttons.forEach((button) => button.addEventListener('click', () => setLayer(button.dataset.anatomyPart)));
    setLayer(product.dataset.initialLayer || 'interface');
  });

  const stages = [
    {
      key: 'discovery',
      name: 'Discovery',
      title: 'Understand the opportunity',
      description: 'Learn who the product is for, what is difficult today, and what the business needs to change. Check assumptions before treating them as requirements.',
      output: 'Problem frame, user context, open questions'
    },
    {
      key: 'definition',
      name: 'Definition',
      title: 'Agree on scope and behavior',
      description: 'Turn the opportunity into goals, constraints, requirements, and scenarios the team can design and test. A BRD or BDD practice may help; neither is a universal project gate.',
      output: 'Product brief, prioritized scope, acceptance criteria'
    },
    {
      key: 'design',
      name: 'Design',
      title: 'Prototype the important paths',
      description: 'Shape information, interactions, and visual design around the tasks that matter. Review flows and edge cases before implementation.',
      output: 'User flows, interface prototype, design decisions'
    },
    {
      key: 'build',
      name: 'Build',
      title: 'Develop the product in useful slices',
      description: 'Implement the user interface, application logic, data, and integrations together in reviewable increments.',
      output: 'Working software, code review, automated checks'
    },
    {
      key: 'validate',
      name: 'Validate',
      title: 'Check the product in real conditions',
      description: 'Test core behavior, accessibility, performance, and security; use stakeholder or user feedback to find issues before release.',
      output: 'Test results, resolved issues, release candidate'
    },
    {
      key: 'operate',
      name: 'Release and operate',
      title: 'Launch with support in place',
      description: 'Prepare environments, deployment, monitoring, recovery, documentation, and ownership. Learn from real use and plan the next change.',
      output: 'Production release, runbook, improvement backlog'
    }
  ];

  document.querySelectorAll('[data-product-lifecycle]').forEach((lifecycle) => {
    const buttons = Array.from(lifecycle.querySelectorAll('[data-lifecycle-step]'));
    if (!buttons.length) return;
    const name = lifecycle.querySelector('[data-lifecycle-name]');
    const title = lifecycle.querySelector('[data-lifecycle-title]');
    const description = lifecycle.querySelector('[data-lifecycle-description]');
    const output = lifecycle.querySelector('[data-lifecycle-output]');
    const count = lifecycle.querySelector('[data-lifecycle-count]');
    const progress = lifecycle.querySelector('[data-lifecycle-progress]');
    let activeIndex = 0;

    const setStage = (index) => {
      activeIndex = Math.max(0, Math.min(stages.length - 1, index));
      const stage = stages[activeIndex];
      if (name) name.textContent = stage.name;
      if (title) title.textContent = stage.title;
      if (description) description.textContent = stage.description;
      if (output) output.textContent = stage.output;
      if (count) count.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(stages.length).padStart(2, '0')}`;
      if (progress) progress.style.setProperty('--lifecycle-progress', `${((activeIndex + 1) / stages.length) * 100}%`);
      lifecycle.dataset.activeStage = stage.key;
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.lifecycleStep === stage.key));
      });
      lifecycle.querySelectorAll('[data-lifecycle-prev]').forEach((button) => {
        button.disabled = activeIndex === 0;
      });
      lifecycle.querySelectorAll('[data-lifecycle-next]').forEach((button) => {
        button.disabled = activeIndex === stages.length - 1;
      });
    };

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const index = stages.findIndex((stage) => stage.key === button.dataset.lifecycleStep);
        if (index >= 0) setStage(index);
      });
    });
    lifecycle.querySelectorAll('[data-lifecycle-prev]').forEach((button) => {
      button.addEventListener('click', () => setStage(activeIndex - 1));
    });
    lifecycle.querySelectorAll('[data-lifecycle-next]').forEach((button) => {
      button.addEventListener('click', () => setStage(activeIndex + 1));
    });
    setStage(activeIndex);
  });
})();
