(() => {
  const product = document.querySelector('[data-product-anatomy]');
  const map = product?.querySelector('.product-map');
  if (!product || !map) return;

  const nodes = Array.from(map.querySelectorAll('[data-map-part]'));
  const routes = Array.from(map.querySelectorAll('.map-route'));
  const beacon = map.querySelector('.map-beacon');
  const fallback = product.querySelector('[data-anatomy-fallback]');
  const beaconPoints = [
    [258, 177],
    [538, 98],
    [683, 262],
    [561, 338],
    [255, 338]
  ];

  const setActivePart = (key, index = 0) => {
    map.dataset.activePart = key;
    nodes.forEach((node) => {
      node.classList.toggle('is-active', node.dataset.mapPart === key);
    });
    routes.forEach((route, routeIndex) => {
      route.classList.toggle('is-lit', routeIndex === index || routeIndex === (index + 4) % routes.length);
    });
    const point = beaconPoints[index];
    if (beacon && point) {
      beacon.setAttribute('cx', point[0]);
      beacon.setAttribute('cy', point[1]);
    }
  };

  document.addEventListener('ropesric:anatomychange', (event) => {
    const { key, index } = event.detail || {};
    if (key) setActivePart(key, index);
  });

  if (fallback) fallback.hidden = true;
  setActivePart('interface');
})();
