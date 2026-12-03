'use strict';

const byId = id => document.getElementById(id);
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[character]);
const number = (value, unit = '') => value == null ? '—' : escape(value) + unit;
const names = {
  overview: ['Overview', 'Host resources, functional checks and collection status.'],
  services: ['Services', 'Functional evidence and metrics for each monitored service.'],
  containers: ['Containers', 'Runtime state, healthchecks and resource readings across both hosts.'],
};
const states = {
  verified: ['Function verified', 'good'],
  degraded: ['Function degraded', 'bad'],
  unavailable: ['API unavailable', 'warn'],
  fresh: ['Fresh sample', 'good'],
  stale: ['Stale sample', 'warn'],
  expired: ['Expired sample', 'bad'],
  missing: ['Missing data', 'warn'],
  error: ['Collection error', 'bad'],
  'tls-warning': ['TLS expiry warning', 'warn'],
  'tls-critical': ['TLS expiry critical', 'bad'],
  recovered: ['Collection recovered', 'good'],
  running: ['Running', 'good'],
  exited: ['Exited', ''],
  healthy: ['Healthy', 'good'],
  unhealthy: ['Unhealthy', 'bad'],
  none: ['No healthcheck', ''],
};

let fixtures;
let model;
let opener;
const detail = byId('detail');

function pill(state) {
  const [text, tone] = states[state];
  return '<span class="pill ' + tone + '">' + text + '</span>';
}

function serviceState(service) {
  if (['stale', 'expired', 'error'].includes(service.sample)) return service.sample;
  if (service.api === 'unavailable') return 'unavailable';
  if (service.sample === 'missing') return 'missing';
  if (service.function === 'failed') return 'degraded';
  return 'verified';
}

function tlsState(service) {
  if (!service.tls || service.sample !== 'fresh') return null;
  const {startsAt, expiresAt} = service.tls;
  const day = 86_400_000;
  const lifetime = Date.parse(expiresAt) - Date.parse(startsAt);
  const remaining = Date.parse(expiresAt) - Date.parse(fixtures.clock);
  const warning = lifetime < 30 * day ? .2 * lifetime : 30 * day;
  const critical = lifetime < 30 * day ? .05 * lifetime : 7 * day;
  if (remaining <= critical) return 'tls-critical';
  if (remaining <= warning) return 'tls-warning';
  return null;
}

function sampleTime(age) {
  return Number.isFinite(age) ? new Date(Date.parse(fixtures.clock) - age * 1000).toISOString().slice(11, 19) + ' UTC' : 'Unavailable';
}

function currentModel(scenario) {
  const merge = (items, overrides) => items.map(item => ({...item, ...overrides?.[item.id]}));
  return {
    scenario,
    hosts: merge(fixtures.hosts, scenario.hosts).map(host => ({sample: 'fresh', age: scenario.age, ...host})),
    services: merge(fixtures.services, scenario.services).map(service => ({age: scenario.age, ...service})),
    containers: merge(fixtures.containers, scenario.containers).map(container => ({age: scenario.age, ...container})),
  };
}

function hostName(id) {
  return model.hosts.find(host => host.id === id)?.name ?? '';
}

function detailButton(kind, id, name, label = 'Details') {
  return '<button class="detail-button" type="button" data-kind="' + kind +
    '" data-id="' + escape(id) + '" aria-label="' + escape(label + ': ' + name) + '">' + label + '</button>';
}

function gridMetric(label, value) {
  return '<div class="metric"><span>' + label + '</span><strong>' + value + '</strong></div>';
}

function chart(host) {
  if (!host.cpuHistory.length || !host.memoryHistory.length) {
    return '<p class="chart-caption">No historical samples available.</p>';
  }
  const points = series => series.map((value, index) =>
    ((index * 100) / (series.length - 1)).toFixed(2) + ',' + (79 - value * .75).toFixed(2)).join(' ');
  return '<div class="chart-caption"><span>Last seven samples · 0–100%</span><span>' +
    '<span class="cpu">CPU</span> · <span class="memory">Memory</span></span></div>' +
    '<svg class="chart" role="img" aria-label="CPU and memory history for ' + escape(host.name) +
    '" viewBox="0 0 100 84" preserveAspectRatio="none">' +
    '<path d="M0 4H100 M0 41.5H100 M0 79H100" stroke="#344761" stroke-width="1" vector-effect="non-scaling-stroke"/>' +
    '<polyline points="' + points(host.memoryHistory) + '" fill="none" stroke="#97b8ff" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
    '<polyline points="' + points(host.cpuHistory) + '" fill="none" stroke="#64e3ca" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
}

function hostCard(host) {
  const status = host.sample === 'fresh' && model.scenario.recovered && host.id === 'boreal' ? 'recovered' : host.sample;
  const available = host.sample === 'fresh';
  return '<article class="card"><div class="card-top"><div><h3>' + escape(host.name) + '</h3><small>' +
    escape(host.role) + '</small></div>' + pill(status) + '</div>' +
    (available ? '<div class="metrics">' + gridMetric('CPU', number(host.cpu, '%')) +
      gridMetric('Memory', number(host.memory, '%')) + gridMetric('Storage', number(host.storage, '%')) +
      gridMetric('Swap', number(host.swapUsed) + ' / ' + number(host.swapTotal, ' GiB')) +
      gridMetric('Load average', escape(host.load)) + gridMetric('Memory cache', number(host.cache, ' MiB')) +
      '</div>' + chart(host) + '<small>Observed ' + sampleTime(host.age) + '</small>' :
      '<p class="empty">Current readings unavailable.</p>' +
        (Number.isFinite(host.age) ? '<small>Last valid sample · ' + sampleTime(host.age) + ' · ' + number(host.age, ' s old') + '</small>' : '')) +
    '</article>';
}

function renderOverview() {
  const {scenario, hosts, services, containers} = model;
  const verified = services.filter(service => serviceState(service) === 'verified').length;
  const running = containers.filter(container => container.state === 'running').length;
  const healthy = containers.filter(container => container.health === 'healthy').length;
  const issues = services.filter(service => serviceState(service) !== 'verified' || tlsState(service));
  const tile = (label, value, detailText) => '<div class="tile"><span>' + label + '</span><strong>' +
    value + '</strong><small>' + detailText + '</small></div>';
  byId('overview').innerHTML =
    '<div class="tiles">' + tile('Hosts', hosts.length, 'Monitored nodes') +
    tile('Services verified', verified + ' / ' + services.length, 'Fresh functional evidence') +
    tile('Containers running', running + ' / ' + containers.length, 'Runtime inventory') +
    tile('Healthy checks', healthy, 'Docker health status') + '</div>' +
    '<div class="section-heading"><h2>Host telemetry</h2><span>CPU, memory and storage</span></div>' +
    '<div class="hosts">' + hosts.map(hostCard).join('') + '</div>' +
    '<div class="section-heading"><h2>Diagnostics</h2><span>' + issues.length + ' to review</span></div>' +
    '<div class="card"><div class="card-top"><div><h3>' + escape(scenario.label) +
    '</h3><p class="empty">' + escape(scenario.summary) + '</p></div></div>' +
    (issues.length ? '<ul class="issues">' + issues.map(service => '<li><div><strong>' + escape(service.name) +
      '</strong><p>' + (tlsState(service) ? escape(states[tlsState(service)][0]) : escape(service.note)) + '</p></div>' +
      detailButton('service', service.id, service.name, 'Inspect') + '</li>').join('') + '</ul>' : '') + '</div>';
}

function renderServices() {
  const search = byId('service-search').value.trim().toLowerCase();
  const host = byId('service-host').value;
  const state = byId('service-status').value;
  const services = model.services.filter(item =>
    (!host || item.host === host) && (!state || serviceState(item) === state) &&
    [item.name, item.category, item.probe].join(' ').toLowerCase().includes(search));
  byId('service-count').textContent = services.length + ' of ' + model.services.length + ' services';
  byId('service-grid').innerHTML = services.map(service =>
    '<article class="card"><div class="card-top"><div><h3>' + escape(service.name) + '</h3><small>' +
    escape(hostName(service.host) + ' · ' + service.category) + '</small></div>' + pill(serviceState(service)) +
    '</div><div class="metrics"><div class="metric"><span>' + escape(service.metric) + '</span><strong>' +
    serviceValue(service) + '</strong></div></div><p>' + escape(service.note) + '</p>' +
    (tlsState(service) ? '<p>' + pill(tlsState(service)) + '</p>' : '') +
    detailButton('service', service.id, service.name) + '</article>').join('') ||
    '<p class="empty">No services match the selected filters.</p>';
}

function serviceValue(service) {
  if (service.sample === 'expired') return 'Expired';
  if (service.sample === 'stale') return 'Stale · value withheld';
  if (service.sample === 'error') return 'Collection error';
  if (service.value == null) return 'Unavailable';
  return number(service.value, service.unit ? ' ' + escape(service.unit) : '');
}

function renderContainers() {
  const search = byId('container-search').value.trim().toLowerCase();
  const host = byId('container-host').value;
  const state = byId('container-state').value;
  const order = byId('container-sort').value;
  const grouped = byId('container-group').checked;
  const rows = model.containers.filter(container =>
    (!host || container.host === host) && (!state || container.state === state) &&
    (container.name + ' ' + container.image).toLowerCase().includes(search));
  const healthOrder = {unhealthy: 0, healthy: 1, none: 2};
  rows.sort((left, right) => {
    const byName = left.name.localeCompare(right.name);
    if (order === 'cpu' || order === 'memory') return ((right[order] ?? -1) - (left[order] ?? -1)) || byName;
    if (order === 'health') return (healthOrder[left.health] - healthOrder[right.health]) || byName;
    return byName;
  });
  byId('container-count').textContent = rows.length + ' of ' + model.containers.length + ' containers';
  const groups = grouped ? model.hosts.map(h => [h.name, rows.filter(row => row.host === h.id)]) : [['All matching containers', rows]];
  byId('tables').innerHTML = groups.filter(([, rows]) => rows.length).map(([label, rows]) => containerTable(label, rows)).join('') ||
    '<p class="empty">No containers match the selected filters.</p>';
}

function containerTable(label, rows) {
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="' + escape(label) + '">' +
    '<table><caption>' + escape(label) + '</caption><thead><tr>' +
    ['Container', 'Host', 'Runtime', 'Healthcheck', 'CPU', 'Memory', 'Diagnostics'].map(label =>
      '<th scope="col">' + label + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr><td class="name">' + escape(row.name) + '<small>' + escape(row.image) +
      '</small></td><td>' + escape(hostName(row.host)) + '</td><td>' + pill(row.state) + '</td><td>' +
      pill(row.health) + '</td><td class="numeric">' + number(row.cpu, '%') + '</td><td class="numeric">' +
      number(row.memory, ' MiB') + '</td><td>' + detailButton('container', row.id, row.name) + '</td></tr>').join('') +
    '</tbody></table></div>';
}

function showDetails(button) {
  const isService = button.dataset.kind === 'service';
  const item = (isService ? model.services : model.containers).find(x => x.id === button.dataset.id);
  if (!item) return;
  opener = button;
  byId('detail-title').textContent = item.name;
  byId('detail-context').textContent = hostName(item.host) + ' / ' + (isService ? 'Functional checks' : 'Container inspection');
  const service = isService ? item : model.services.find(service => service.id === item.service);
  const container = isService ? model.containers.find(container => container.service === item.id) : item;
  const fields = [];
  if (container) fields.push(['Runtime', pill(container.state)], ['Docker healthcheck', pill(container.health)]);
  if (service) fields.push(
    ['Probe', escape(service.probe)],
    ['Functional evidence', service.sample === 'fresh' ? escape(service.function) : 'No current verification'],
    ['HTTP probe', (service.sample === 'fresh' || service.sample === 'missing') ? escape(service.http) : 'No current verification'],
    ['Application API', service.sample === 'fresh' || service.sample === 'missing' ? escape(service.api) : 'No current reading'],
    ['Sample status', pill(service.sample)],
    ['Sample age', number(service.age, ' s')],
    ['Observed at', sampleTime(service.age)],
    [service.metric, serviceValue(service)],
  );
  if (service?.tls && service.sample === 'fresh') fields.push(
    ['Certificate expiry', escape(service.tls.expiresAt)],
    ['TLS status', tlsState(service) ? pill(tlsState(service)) : 'Within expiry thresholds'],
  );
  if (!isService) fields.push(
    ['CPU', number(item.cpu, '%')], ['Memory', number(item.memory, ' MiB')],
    ['Uptime', number(item.uptime)], ['Restart count', number(item.restarts)],
    ['Inventory observed at', sampleTime(item.age)],
  );
  byId('detail-content').innerHTML = (service ? '<p>' + escape(service.note) + '</p>' : '') +
    '<dl>' + fields.map(([label, value]) => '<dt>' + escape(label) + '</dt><dd>' + value + '</dd>').join('') + '</dl>';
  detail.showModal();
}

function showView() {
  const requested = location.hash.slice(1);
  const view = Object.hasOwn(names, requested) ? requested : 'overview';
  const [title, description] = names[view];
  byId('breadcrumb').textContent = title;
  byId('page-title').textContent = title;
  byId('page-description').textContent = description;
  document.title = title + ' · Homelab Control Center';
  if (model) {
    const source = view === 'overview' ? model.hosts : model[view];
    const ages = source.filter(item => !item.sample || item.sample === 'fresh').map(item => item.age).filter(Number.isFinite);
    byId('sample-time').textContent = ages.length ? 'Latest observation · ' + sampleTime(Math.min(...ages)) : 'Observation unavailable';
  }
  for (const key of Object.keys(names)) {
    byId(key).hidden = key !== view;
    document.querySelector('[data-view="' + key + '"]').setAttribute('aria-current', key === view ? 'page' : 'false');
  }
}

function render() {
  model = currentModel(fixtures.scenarios.find(scenario => scenario.id === byId('scenario').value) ?? fixtures.scenarios[0]);
  renderOverview();
  renderServices();
  renderContainers();
  showView();
}

async function start() {
  try {
    const response = await fetch('./fixtures/control-center.json');
    if (!response.ok) throw new Error('Fixture request failed');
    fixtures = await response.json();
    byId('scenario').innerHTML = fixtures.scenarios.map(s => '<option value="' + escape(s.id) + '">' +
      escape(s.label) + '</option>').join('');
    for (const id of ['service-host', 'container-host']) {
      byId(id).innerHTML = '<option value="">All hosts</option>' + fixtures.hosts.map(host =>
        '<option value="' + escape(host.id) + '">' + escape(host.name) + '</option>').join('');
    }
    byId('scenario').disabled = false;
    render();
    byId('screen').hidden = false;
    byId('load-status').hidden = true;
  } catch {
    byId('load-status').textContent = 'Could not load the synthetic fixture. Serve the demo through a static HTTP server.';
  }
}

window.addEventListener('hashchange', showView);
byId('scenario').addEventListener('change', render);
for (const id of ['service-host', 'service-status']) byId(id).addEventListener('change', renderServices);
byId('service-search').addEventListener('input', renderServices);
for (const id of ['container-host', 'container-state', 'container-sort', 'container-group']) {
  byId(id).addEventListener('change', renderContainers);
}
byId('container-search').addEventListener('input', renderContainers);
document.addEventListener('click', event => {
  const button = event.target.closest('button[data-kind]');
  if (button) showDetails(button);
});
detail.addEventListener('close', () => opener?.focus());

void start();
