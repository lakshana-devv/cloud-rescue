const canvas = document.querySelector("#rescue-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Cloud Rescue could not find its canvas element.");
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("Cloud Rescue could not initialize a 2D canvas context.");
}

const missionTimer = document.querySelector("#mission-timer");
const missionClock = document.querySelector(".timer");
const gameMenu = document.querySelector("#game-menu");
const soundToggleButton = document.querySelector("#sound-toggle");
const soundToggleSymbol = document.querySelector("#sound-toggle-symbol");
const soundToggleLabel = document.querySelector("#sound-toggle-label");
const mainMenuScreen = document.querySelector("#main-menu-screen");
const levelSelectScreen = document.querySelector("#level-select-screen");
const startGameButton = document.querySelector("#menu-start");
const openLevelSelectButton = document.querySelector("#menu-level-select");
const levelTwoStartButton = document.querySelector("#level-two-start");
const levelTwoStatus = document.querySelector("#level-two-status");
const levelProgressStatus = document.querySelector("#level-progress-status");
const levelSelectBackButton = document.querySelector("#level-select-back");
const missionTitleName = document.querySelector("#mission-title-name");
const missionTitleId = document.querySelector("#mission-title-id");
const serverNetworkCount = document.querySelector("#server-network-count");
const missionState = document.querySelector("#mission-state");
const missionStateLabel = document.querySelector("#mission-state-label");
const missionPauseButton = document.querySelector("#mission-pause");
const missionRestartButton = document.querySelector("#mission-restart");
const retryLevelButton = document.querySelector("#retry-level");
const nextLevelButton = document.querySelector("#next-level");
const resultMainMenuButton = document.querySelector("#result-main-menu");
const rescueScoreValue = document.querySelector("#rescue-score-value");
const rescuedServiceCount = document.querySelector("#rescued-service-count");
const endangeredServiceCount = document.querySelector("#endangered-service-count");
const rescueProgressMeter = document.querySelector("#rescue-progress-meter");
const rescueProgressFill = document.querySelector("#rescue-progress-fill");
const rescueProgressCaption = document.querySelector("#rescue-progress-caption");
const missionResult = document.querySelector("#mission-result");
const missionResultTitle = document.querySelector("#mission-result-title");
const missionResultMessage = document.querySelector("#mission-result-message");
const missionResultBonus = document.querySelector("#mission-result-bonus");
const missionFinalScore = document.querySelector("#mission-final-score");
const serverGrid = document.querySelector("#server-grid");
const connectionGrid = document.querySelector("#connection-grid");
const networkWarning = document.querySelector("#network-warning");
const transferFeedback = document.querySelector("#transfer-feedback");
const serviceInspector = document.querySelector("#service-inspector");
const serviceInspectorEmpty = document.querySelector("#service-inspector-empty");
const serviceInspectorInfo = document.querySelector("#service-inspector-info");
const selectedServiceFields = {
  name: document.querySelector("#selected-service-name"),
  id: document.querySelector("#selected-service-id"),
  server: document.querySelector("#selected-service-server"),
  size: document.querySelector("#selected-service-size"),
  status: document.querySelector("#selected-service-status"),
};
let missionDuration = 4 * 60 + 32;
const LEVEL_PROGRESS_STORAGE_KEY = "g0474";
const NETWORK_TOPOLOGY_INTERVAL_SECONDS = 10;
const NETWORK_WARNING_DURATION_SECONDS = 3;
const RESCUE_POINTS_PER_GB = 100;
const TRANSFER_SCORE_COST = 25;
const TIME_BONUS_POINTS_PER_SECOND = 10;
const MAX_EFFICIENCY_BONUS = 500;
const UNNECESSARY_MOVE_PENALTY = 100;
const HAS_TOUCH_INPUT = navigator.maxTouchPoints > 0;
const AUDIO_SUPPORTED = typeof window.AudioContext === "function";
let audioContext = null;
let audioUnavailable = !AUDIO_SUPPORTED;
let isSoundMuted = false;
const gameState = {
  elapsedSeconds: 0,
  hasStarted: false,
  height: 0,
  isComplete: false,
  isPaused: false,
  lastFrameTime: 0,
  outcome: null,
  rescueScore: 0,
  topologyIndex: 0,
  unnecessaryMoveCount: 0,
  warningConnectionIds: new Set(),
  width: 0,
};
let currentLevelId = 1;

if (
  !(gameMenu instanceof HTMLDivElement) ||
  !(soundToggleButton instanceof HTMLButtonElement) ||
  !(soundToggleSymbol instanceof HTMLSpanElement) ||
  !(soundToggleLabel instanceof HTMLSpanElement) ||
  !(mainMenuScreen instanceof HTMLElement) ||
  mainMenuScreen.tagName !== "SECTION" ||
  !(levelSelectScreen instanceof HTMLElement) ||
  levelSelectScreen.tagName !== "SECTION" ||
  !(startGameButton instanceof HTMLButtonElement) ||
  !(openLevelSelectButton instanceof HTMLButtonElement) ||
  !(levelTwoStartButton instanceof HTMLButtonElement) ||
  !(levelTwoStatus instanceof HTMLElement) ||
  !(levelProgressStatus instanceof HTMLParagraphElement) ||
  !(levelSelectBackButton instanceof HTMLButtonElement) ||
  !(missionTitleName instanceof HTMLSpanElement) ||
  !(missionTitleId instanceof HTMLSpanElement) ||
  !(serverNetworkCount instanceof HTMLSpanElement) ||
  !(retryLevelButton instanceof HTMLButtonElement) ||
  !(nextLevelButton instanceof HTMLButtonElement) ||
  !(resultMainMenuButton instanceof HTMLButtonElement)
) {
  throw new Error("Cloud Rescue could not initialize its game menus and navigation.");
}

if (
  !(missionTimer instanceof HTMLSpanElement) ||
  !(missionClock instanceof HTMLTimeElement) ||
  !(missionState instanceof HTMLDivElement) ||
  !(missionStateLabel instanceof HTMLSpanElement) ||
  !(missionPauseButton instanceof HTMLButtonElement) ||
  !(missionRestartButton instanceof HTMLButtonElement) ||
  !(rescueScoreValue instanceof HTMLSpanElement) ||
  !(rescuedServiceCount instanceof HTMLSpanElement) ||
  !(endangeredServiceCount instanceof HTMLSpanElement) ||
  !(rescueProgressMeter instanceof HTMLDivElement) ||
  !(rescueProgressFill instanceof HTMLSpanElement) ||
  !(rescueProgressCaption instanceof HTMLSpanElement) ||
  !(missionResult instanceof HTMLElement) ||
  !(missionResultTitle instanceof HTMLHeadingElement) ||
  !(missionResultMessage instanceof HTMLParagraphElement) ||
  !(missionResultBonus instanceof HTMLParagraphElement) ||
  !(missionFinalScore instanceof HTMLElement)
) {
  throw new Error("Cloud Rescue could not initialize its HUD and mission result.");
}

if (!(serverGrid instanceof HTMLOListElement)) {
  throw new Error("Cloud Rescue could not find the server roster.");
}

if (!(connectionGrid instanceof HTMLUListElement)) {
  throw new Error("Cloud Rescue could not find the connection roster.");
}

if (!(networkWarning instanceof HTMLParagraphElement)) {
  throw new Error("Cloud Rescue could not find the network warning indicator.");
}

if (!(transferFeedback instanceof HTMLParagraphElement)) {
  throw new Error("Cloud Rescue could not find the transfer status message.");
}

if (
  !(serviceInspector instanceof HTMLElement) ||
  !(serviceInspectorEmpty instanceof HTMLParagraphElement) ||
  !(serviceInspectorInfo instanceof HTMLDListElement) ||
  Object.values(selectedServiceFields).some((field) => !(field instanceof HTMLElement))
) {
  throw new Error("Cloud Rescue could not initialize the service inspector.");
}

const serverStatuses = new Set(["healthy", "failing", "offline"]);
const connectionStatuses = new Set(["active", "inactive"]);
const HEALTHY_SERVER_THRESHOLD = 75;
const FAILING_SERVER_HEALTH_DECAY_PER_SECOND = 0.2;

function createServer({ id, name, health, totalCapacityMb, position, status }) {
  if (!id || !name || !serverStatuses.has(status)) {
    throw new Error("Server records require an id, name, and valid status.");
  }
  if (!Number.isFinite(health) || health < 0 || health > 100) {
    throw new Error(`Server ${id} health must be between 0 and 100.`);
  }
  if (!Number.isFinite(totalCapacityMb) || totalCapacityMb <= 0) {
    throw new Error(`Server ${id} total capacity must be a positive number of megabytes.`);
  }
  if (
    !position ||
    ![position.x, position.y].every((value) => Number.isFinite(value) && value >= 0 && value <= 1)
  ) {
    throw new Error(`Server ${id} position must use normalized coordinates.`);
  }

  return Object.seal({
    id,
    name,
    health,
    totalCapacityMb,
    position: Object.freeze({ x: position.x, y: position.y }),
    status,
  });
}

const levelConfigurations = {
  1: {
    title: "Ghost Signal",
    levelLabel: "CR-07",
    durationSeconds: 4 * 60 + 32,
    servers: [
      {
        id: "RLY-01",
        name: "Orbital Relay",
        health: 94,
        totalCapacityMb: 6000,
        position: { x: 0.29, y: 0.55 },
        status: "healthy",
      },
      {
        id: "CORE-02",
        name: "Cloud Core",
        health: 72,
        totalCapacityMb: 8000,
        position: { x: 0.5, y: 0.55 },
        status: "failing",
      },
      {
        id: "RES-03",
        name: "Rescue Node",
        health: 92,
        totalCapacityMb: 2000,
        position: { x: 0.71, y: 0.55 },
        status: "healthy",
      },
    ],
    connections: [
      { id: "LINK-01", sourceId: "RLY-01", targetId: "CORE-02", status: "active" },
      { id: "LINK-02", sourceId: "CORE-02", targetId: "RES-03", status: "active" },
    ],
    services: [
      { id: "SVC-101", name: "Signal Relay", sizeMb: 1400, serverId: "RLY-01" },
      { id: "SVC-204", name: "Cloud Router", sizeMb: 3200, serverId: "CORE-02" },
      { id: "SVC-205", name: "Storm Mapper", sizeMb: 780, serverId: "CORE-02" },
      { id: "SVC-309", name: "Rescue Beacon", sizeMb: 1100, serverId: "RES-03" },
    ],
    networkTopologies: [],
    delayedServerFailures: [],
  },
  2: {
    title: "Blackout Protocol",
    levelLabel: "LEVEL 02",
    durationSeconds: 75,
    servers: [
      {
        id: "RLY-01",
        name: "Orbital Relay",
        health: 94,
        totalCapacityMb: 8000,
        position: { x: 0.18, y: 0.35 },
        status: "healthy",
      },
      {
        id: "CORE-02",
        name: "Cloud Core",
        health: 72,
        totalCapacityMb: 8000,
        position: { x: 0.5, y: 0.35 },
        status: "failing",
      },
      {
        id: "RES-03",
        name: "Rescue Node",
        health: 92,
        totalCapacityMb: 4000,
        position: { x: 0.82, y: 0.35 },
        status: "healthy",
      },
      {
        id: "VLT-04",
        name: "Deep Vault",
        health: 90,
        totalCapacityMb: 6000,
        position: { x: 0.18, y: 0.69 },
        status: "healthy",
      },
      {
        id: "STM-05",
        name: "Storm Hub",
        health: 68,
        totalCapacityMb: 8000,
        position: { x: 0.5, y: 0.69 },
        status: "failing",
      },
      {
        id: "ARC-06",
        name: "Sky Archive",
        health: 96,
        totalCapacityMb: 10000,
        position: { x: 0.82, y: 0.69 },
        status: "healthy",
      },
    ],
    connections: [
      { id: "LINK-01", sourceId: "RLY-01", targetId: "CORE-02", status: "active" },
      { id: "LINK-02", sourceId: "CORE-02", targetId: "RES-03", status: "active" },
      { id: "LINK-03", sourceId: "RLY-01", targetId: "VLT-04", status: "active" },
      { id: "LINK-04", sourceId: "VLT-04", targetId: "STM-05", status: "active" },
      { id: "LINK-05", sourceId: "STM-05", targetId: "ARC-06", status: "active" },
      { id: "LINK-06", sourceId: "RES-03", targetId: "ARC-06", status: "active" },
      { id: "LINK-07", sourceId: "CORE-02", targetId: "VLT-04", status: "active" },
    ],
    services: [
      { id: "SVC-101", name: "Signal Relay", sizeMb: 1400, serverId: "RLY-01" },
      { id: "SVC-204", name: "Cloud Router", sizeMb: 3200, serverId: "CORE-02" },
      { id: "SVC-205", name: "Storm Mapper", sizeMb: 780, serverId: "CORE-02" },
      { id: "SVC-309", name: "Rescue Beacon", sizeMb: 1100, serverId: "RES-03" },
      { id: "SVC-410", name: "Storm Shield", sizeMb: 2400, serverId: "STM-05" },
      { id: "SVC-507", name: "Vault Index", sizeMb: 1500, serverId: "VLT-04" },
      { id: "SVC-610", name: "Archive Beacon", sizeMb: 900, serverId: "ARC-06" },
    ],
    networkTopologies: [
      ["LINK-01", "LINK-02", "LINK-03", "LINK-05"],
      ["LINK-01", "LINK-02", "LINK-03", "LINK-04", "LINK-05", "LINK-06"],
      ["LINK-01", "LINK-02", "LINK-03", "LINK-05", "LINK-06", "LINK-07"],
    ],
    delayedServerFailures: [
      { serverId: "VLT-04", triggerAfterSeconds: 20, health: 72 },
    ],
  },
};

let servers = [];
let serversById = new Map();
let initialServerStates = new Map();
let connections = [];
let initialConnectionStatuses = new Map();
let networkTopologies = [];
let serviceIds = new Set();
let services = [];
let initialServiceAssignments = new Map();
let servicesById = new Map();
let servicesByServer = new Map();
let endangeredServiceIds = new Set();
let initialEndangeredServiceIds = new Set();
let delayedServerFailures = [];
let capacityByServer = new Map();

function createConnection({ id, sourceId, targetId, status }) {
  const source = serversById.get(sourceId);
  const target = serversById.get(targetId);

  if (!id || !source || !target || sourceId === targetId || !connectionStatuses.has(status)) {
    throw new Error("Connections require a unique id, two distinct servers, and a valid status.");
  }
  if (status === "active" && (source.status === "offline" || target.status === "offline")) {
    throw new Error(`Connection ${id} cannot be active while either server is offline.`);
  }

  return Object.seal({ id, sourceId, targetId, status });
}

function createService({ id, name, sizeMb, serverId }) {
  if (!id || !name || !serversById.has(serverId)) {
    throw new Error("Cloud services require a unique id, name, and assigned server.");
  }
  if (serviceIds.has(id)) {
    throw new Error(`Cloud service id ${id} is already in use.`);
  }
  if (!Number.isFinite(sizeMb) || sizeMb <= 0) {
    throw new Error(`Cloud service ${id} size must be a positive number of megabytes.`);
  }

  serviceIds.add(id);
  return Object.seal({ id, name, sizeMb, serverId });
}

function calculateServerCapacity(server, hostedServices) {
  const usedMb = hostedServices.reduce((total, service) => total + service.sizeMb, 0);
  if (usedMb > server.totalCapacityMb) {
    throw new Error(`Server ${server.id} services exceed its total storage capacity.`);
  }

  const availableMb = server.totalCapacityMb - usedMb;
  return Object.freeze({
    totalMb: server.totalCapacityMb,
    usedMb,
    availableMb,
    usedPercent: Math.round((usedMb / server.totalCapacityMb) * 100),
  });
}

function loadLevelConfiguration(levelId) {
  const config = levelConfigurations[levelId];
  if (!config) {
    throw new Error(`Cloud Rescue could not find level configuration ${levelId}.`);
  }

  currentLevelId = levelId;
  missionDuration = config.durationSeconds;
  servers = config.servers.map(createServer);
  serversById = new Map(servers.map((server) => [server.id, server]));
  initialServerStates = new Map(
    servers.map((server) => [
      server.id,
      Object.freeze({ health: server.health, status: server.status }),
    ]),
  );
  connections = config.connections.map(createConnection);
  initialConnectionStatuses = new Map(
    connections.map((connection) => [connection.id, connection.status]),
  );
  networkTopologies = config.networkTopologies.map((topology) => new Set(topology));
  serviceIds = new Set();
  services = config.services.map(createService);
  initialServiceAssignments = new Map(
    services.map((service) => [service.id, service.serverId]),
  );
  servicesById = new Map(services.map((service) => [service.id, service]));
  servicesByServer = new Map(servers.map((server) => [server.id, []]));
  for (const service of services) {
    servicesByServer.get(service.serverId).push(service);
  }

  endangeredServiceIds = new Set(
    services
      .filter((service) => serversById.get(service.serverId).status === "failing")
      .map((service) => service.id),
  );
  initialEndangeredServiceIds = new Set(endangeredServiceIds);
  delayedServerFailures = config.delayedServerFailures.map((failure) => ({
    ...failure,
    triggered: false,
  }));
  capacityByServer = new Map(
    servers.map((server) => [
      server.id,
      calculateServerCapacity(server, servicesByServer.get(server.id)),
    ]),
  );
  gameState.topologyIndex = 0;
}

loadLevelConfiguration(1);

function formatStorage(sizeMb) {
  return sizeMb >= 1000
    ? `${(sizeMb / 1000).toFixed(3).replace(/\.?0+$/, "")} GB`
    : `${sizeMb} MB`;
}

function createServerCard(server) {
  const card = document.createElement("li");
  card.className = `server-card server-card--${server.status}`;
  card.dataset.serverId = server.id;
  card.setAttribute("aria-label", `${server.name}, ${server.status}`);

  const heading = document.createElement("div");
  heading.className = "server-card__heading";

  const glyph = document.createElement("span");
  glyph.className = "server-glyph";
  glyph.setAttribute("aria-hidden", "true");
  for (let slot = 0; slot < 3; slot += 1) {
    const slotElement = document.createElement("span");
    slotElement.className = "server-glyph__slot";
    glyph.append(slotElement);
  }

  const identity = document.createElement("span");
  identity.className = "server-card__identity";
  const id = document.createElement("span");
  id.className = "server-card__id";
  id.textContent = server.id;
  const name = document.createElement("span");
  name.className = "server-card__name";
  name.textContent = server.name;
  identity.append(id, name);
  heading.append(glyph, identity);

  const status = document.createElement("span");
  status.className = "server-status";
  const statusDot = document.createElement("span");
  statusDot.className = "server-status__dot";
  statusDot.setAttribute("aria-hidden", "true");
  const statusText = document.createElement("span");
  statusText.className = "server-status__text";
  statusText.textContent = server.status;
  status.append(statusDot, statusText);

  const position = document.createElement("div");
  position.className = "server-card__position";
  const positionLabel = document.createElement("span");
  positionLabel.textContent = "POSITION";
  const positionValue = document.createElement("strong");
  positionValue.textContent = `${Math.round(server.position.x * 100)} / ${Math.round(server.position.y * 100)}`;
  position.append(positionLabel, positionValue);

  const metrics = document.createElement("div");
  metrics.className = "server-card__metrics";
  metrics.append(createServerMetric(server, "health", "Health"));
  card.append(
    heading,
    status,
    position,
    metrics,
    createServerCapacityMeter(server, capacityByServer.get(server.id)),
    createHostedServices(server),
  );
  return card;
}

function createServerCapacityMeter(server, capacity) {
  const section = document.createElement("section");
  section.className = "server-capacity";
  section.setAttribute("aria-label", `Storage capacity for ${server.name}`);

  const heading = document.createElement("div");
  heading.className = "server-capacity__heading";
  const label = document.createElement("span");
  label.className = "server-metric__label";
  label.textContent = "CAPACITY USED";
  const percent = document.createElement("strong");
  percent.className = "server-capacity__percent";
  percent.textContent = `${capacity.usedPercent}%`;
  heading.append(label, percent);

  const bar = document.createElement("div");
  bar.className = "server-capacity__bar";
  bar.setAttribute("role", "meter");
  bar.setAttribute("aria-label", `${server.name} storage used`);
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", String(capacity.usedPercent));
  const fill = document.createElement("span");
  fill.className = "server-capacity__fill";
  fill.style.width = `${capacity.usedPercent}%`;
  bar.append(fill);

  const breakdown = document.createElement("dl");
  breakdown.className = "server-capacity__breakdown";
  for (const [labelText, value] of [
    ["Total", capacity.totalMb],
    ["Used", capacity.usedMb],
    ["Available", capacity.availableMb],
  ]) {
    const item = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = labelText;
    const description = document.createElement("dd");
    description.textContent = formatStorage(value);
    item.append(term, description);
    breakdown.append(item);
  }

  section.append(heading, bar, breakdown);
  return section;
}

function createHostedServices(server) {
  const hostedServices = servicesByServer.get(server.id);
  const section = document.createElement("section");
  section.className = "server-services";
  section.setAttribute("aria-label", `Services hosted by ${server.name}`);

  const header = document.createElement("div");
  header.className = "server-services__header";
  const label = document.createElement("span");
  label.className = "server-metric__label";
  label.textContent = "HOSTED SERVICES";
  const count = document.createElement("span");
  count.className = "server-services__count";
  count.textContent = String(hostedServices.length).padStart(2, "0");
  header.append(label, count);

  const list = document.createElement("ul");
  list.className = "service-list";
  for (const service of hostedServices) {
    const item = document.createElement("li");
    item.className = "service-list__item";
    const button = document.createElement("button");
    button.className = "service-button";
    button.type = "button";
    button.draggable = !HAS_TOUCH_INPUT;
    button.dataset.serviceId = service.id;
    button.setAttribute("aria-pressed", "false");

    const identity = document.createElement("span");
    identity.className = "service-list__identity";
    const id = document.createElement("span");
    id.className = "service-list__id";
    id.textContent = service.id;
    const name = document.createElement("span");
    name.className = "service-list__name";
    name.textContent = service.name;
    identity.append(id, name);

    const size = document.createElement("span");
    size.className = "service-list__size";
    size.textContent = formatStorage(service.sizeMb);

    button.append(identity, size);
    const dragHandle = document.createElement("span");
    dragHandle.className = "service-drag-handle";
    dragHandle.draggable = true;
    dragHandle.setAttribute("aria-hidden", "true");
    dragHandle.title = "Drag service to another server";
    dragHandle.textContent = "⠿";
    item.append(button, dragHandle);
    list.append(item);
  }

  section.append(header, list);
  return section;
}

function createServerMetric(server, property, label) {
  const metric = document.createElement("div");
  const heading = document.createElement("div");
  heading.className = "server-metric";
  metric.dataset.metric = property;

  const metricLabel = document.createElement("span");
  metricLabel.className = "server-metric__label";
  metricLabel.textContent = label;
  const metricValue = Math.round(server[property]);
  const value = document.createElement("span");
  value.className = "server-metric__value";
  value.textContent = `${metricValue}%`;
  heading.append(metricLabel, value);

  const meter = document.createElement("div");
  meter.className = "server-metric__bar";
  meter.setAttribute("role", "meter");
  meter.setAttribute("aria-label", `${server.name} ${label.toLowerCase()}`);
  meter.setAttribute("aria-valuemin", "0");
  meter.setAttribute("aria-valuemax", "100");
  meter.setAttribute("aria-valuenow", String(metricValue));

  const fill = document.createElement("span");
  fill.className = "server-metric__fill";
  fill.style.width = `${metricValue}%`;
  meter.append(fill);
  metric.append(heading, meter);
  return metric;
}

let selectedServiceId = null;
let activeTransfer = null;
let tapTransferArmed = false;
let touchTransfer = null;
let suppressTouchServiceClick = null;

function renderServerGrid() {
  serverGrid.replaceChildren(...servers.map(createServerCard));

  if (selectedServiceId) {
    const selectedButton = Array.from(serverGrid.querySelectorAll(".service-button"))
      .find((button) => button.dataset.serviceId === selectedServiceId);
    const selectedService = servicesById.get(selectedServiceId);
    if (selectedButton && selectedService) {
      selectService(selectedService, selectedButton);
    }
  }
}

renderServerGrid();
updateRescueProgress();

function selectService(service, button) {
  const server = serversById.get(service.serverId);
  selectedServiceId = service.id;
  for (const serviceButton of serverGrid.querySelectorAll(".service-button")) {
    const isSelected = serviceButton === button;
    serviceButton.classList.toggle("is-selected", isSelected);
    serviceButton.setAttribute("aria-pressed", String(isSelected));
  }

  serviceInspector.dataset.serviceId = service.id;
  serviceInspectorEmpty.hidden = true;
  serviceInspectorInfo.hidden = false;
  selectedServiceFields.name.textContent = service.name;
  selectedServiceFields.id.textContent = service.id;
  selectedServiceFields.server.textContent = `${server.name} (${server.id})`;
  selectedServiceFields.size.textContent = formatStorage(service.sizeMb);
  selectedServiceFields.status.textContent = server.status;
}

function clearTapTransfer() {
  tapTransferArmed = false;
  serverGrid.classList.remove("is-transfer-armed");
  for (const card of serverGrid.querySelectorAll(".server-card")) {
    const server = serversById.get(card.dataset.serverId);
    card.classList.remove("is-transfer-target");
    card.removeAttribute("tabindex");
    card.removeAttribute("aria-keyshortcuts");
    card.removeAttribute("role");
    if (!server) {
      continue;
    }
    card.setAttribute("aria-label", `${server.name}, ${server.status}`);
  }
}

function armTapTransfer(service) {
  tapTransferArmed = true;
  serverGrid.classList.add("is-transfer-armed");
  for (const card of serverGrid.querySelectorAll(".server-card")) {
    const server = serversById.get(card.dataset.serverId);
    const isDestination = server.id !== service.serverId;
    card.classList.toggle("is-transfer-target", isDestination);
    if (isDestination) {
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-keyshortcuts", "Enter Space");
      card.setAttribute(
        "aria-label",
        `${server.name}, ${server.status}. Activate to transfer ${service.name} here.`,
      );
    } else {
      card.removeAttribute("tabindex");
      card.removeAttribute("aria-keyshortcuts");
      card.removeAttribute("role");
      card.setAttribute("aria-label", `${server.name}, ${server.status}`);
    }
  }
}

function updateTransferFeedback(message, state) {
  transferFeedback.textContent = message;
  transferFeedback.dataset.state = state;
  transferFeedback.classList.remove("transfer-feedback--pulse");
  if (state === "success" || state === "error") {
    void transferFeedback.offsetWidth;
    transferFeedback.classList.add("transfer-feedback--pulse");
  }
}

function updateSoundControl() {
  const isMuted = isSoundMuted || audioUnavailable;
  const actionLabel = isSoundMuted ? "Unmute sound effects" : "Mute sound effects";
  const stateLabel = isMuted ? "SFX OFF" : "SFX ON";
  soundToggleButton.setAttribute("aria-pressed", String(isSoundMuted && !audioUnavailable));
  soundToggleButton.setAttribute("aria-label", audioUnavailable
    ? "Sound effects are not supported"
    : actionLabel);
  soundToggleButton.title = audioUnavailable
    ? "Sound effects are not supported by this browser"
    : actionLabel;
  soundToggleSymbol.textContent = isMuted ? "×" : "♫";
  soundToggleLabel.textContent = audioUnavailable ? "SFX N/A" : stateLabel;
  soundToggleButton.disabled = audioUnavailable;
}

function initializeAudio() {
  if (audioUnavailable || isSoundMuted) {
    return;
  }

  if (!audioContext) {
    try {
      audioContext = new window.AudioContext();
    } catch (error) {
      console.error("Cloud Rescue could not initialize sound effects.", error);
      audioUnavailable = true;
      updateSoundControl();
      return;
    }
  }
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Cloud Rescue could not resume sound effects.", error);
      audioUnavailable = true;
      updateSoundControl();
    });
  }
}

function playTone(startFrequency, startTime, duration, endFrequency = startFrequency) {
  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(startFrequency, startTime);
  if (endFrequency !== startFrequency) {
    oscillator.frequency.linearRampToValueAtTime(endFrequency, startTime + duration);
  }
  volume.gain.setValueAtTime(0.0001, startTime);
  volume.gain.exponentialRampToValueAtTime(0.045, startTime + 0.018);
  volume.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(volume);
  volume.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playFeedbackSound(type) {
  if (isSoundMuted || audioUnavailable || !audioContext || audioContext.state !== "running") {
    return;
  }

  const now = audioContext.currentTime;
  if (type === "success") {
    playTone(660, now, 0.11);
    playTone(880, now + 0.1, 0.14);
    return;
  }

  playTone(360, now, 0.15, 240);
  playTone(230, now + 0.14, 0.18, 165);
}

updateSoundControl();
soundToggleButton.addEventListener("click", () => {
  if (audioUnavailable) {
    return;
  }

  isSoundMuted = !isSoundMuted;
  updateSoundControl();
  if (!isSoundMuted) {
    initializeAudio();
  }
});

function updateRescueProgress() {
  const total = endangeredServiceIds.size;
  let rescued = 0;

  for (const serviceId of endangeredServiceIds) {
    const service = servicesById.get(serviceId);
    if (!service) {
      throw new Error(`Cloud Rescue could not find endangered service ${serviceId}.`);
    }

    const host = serversById.get(service.serverId);
    if (!host) {
      throw new Error(`Cloud Rescue could not find server ${service.serverId}.`);
    }
    if (host.status === "healthy") {
      rescued += 1;
    }
  }

  const progressPercent = total === 0 ? 100 : (rescued / total) * 100;
  rescuedServiceCount.textContent = String(rescued);
  endangeredServiceCount.textContent = String(total);
  rescueProgressMeter.setAttribute("aria-valuemax", String(total));
  rescueProgressMeter.setAttribute("aria-valuenow", String(rescued));
  rescueProgressFill.style.width = `${progressPercent}%`;
  rescueProgressCaption.textContent = `${rescued} OF ${total} SERVICES SECURED`;

  return rescued === total;
}

function checkLevelCompletion() {
  const allFailureEventsStarted = delayedServerFailures.every((failure) => failure.triggered);
  if (allFailureEventsStarted && updateRescueProgress()) {
    finishMission("won", "All endangered services have been secured on healthy servers.");
  }
}

function triggerDelayedServerFailures() {
  const newlyFailingServers = [];

  for (const failure of delayedServerFailures) {
    if (failure.triggered || gameState.elapsedSeconds < failure.triggerAfterSeconds) {
      continue;
    }

    const server = serversById.get(failure.serverId);
    if (!server) {
      throw new Error(`Cloud Rescue could not find scheduled failure server ${failure.serverId}.`);
    }

    failure.triggered = true;
    server.health = failure.health;
    server.status = "failing";
    updateServerHealthDisplay(server);
    pulseServerStatusWarning(server);
    for (const service of servicesByServer.get(server.id)) {
      endangeredServiceIds.add(service.id);
    }
    newlyFailingServers.push(server.name);
  }

  if (newlyFailingServers.length === 0) {
    return;
  }

  const names = newlyFailingServers.join(", ");
  updateTransferFeedback(`${names} is now failing; rescue its hosted services.`, "error");
  playFeedbackSound("error");
  checkLevelCompletion();
}

function transferService(service, targetServer) {
  const sourceServer = serversById.get(service.serverId);
  if (gameState.isComplete) {
    return { success: false, message: "The mission has ended; no more services can be transferred." };
  }
  if (gameState.isPaused) {
    return { success: false, message: "The mission is paused; resume before transferring services." };
  }
  if (!targetServer) {
    return { success: false, message: `${service.name} stayed on ${sourceServer.name}; drop it on a server.` };
  }
  if (targetServer.id === sourceServer.id) {
    return { success: false, message: `${service.name} is already on ${sourceServer.name}; its position is unchanged.` };
  }
  if (targetServer.health <= 0) {
    return {
      success: false,
      message: `${targetServer.name} has no available health; ${service.name} stayed on ${sourceServer.name}.`,
    };
  }
  if (targetServer.status !== "healthy") {
    return {
      success: false,
      message: `${targetServer.name} is not healthy enough to secure ${service.name}.`,
    };
  }
  const hasActiveConnection = connections.some((connection) =>
    connection.status === "active" &&
    ((connection.sourceId === sourceServer.id && connection.targetId === targetServer.id) ||
      (connection.sourceId === targetServer.id && connection.targetId === sourceServer.id))
  );
  if (!hasActiveConnection) {
    return {
      success: false,
      message: `No active connection links ${sourceServer.name} to ${targetServer.name}; ${service.name} stayed on ${sourceServer.name}.`,
    };
  }

  const sourceServices = servicesByServer.get(sourceServer.id);
  const targetServices = servicesByServer.get(targetServer.id);
  const sourceIndex = sourceServices.indexOf(service);
  if (sourceIndex < 0) {
    throw new Error(`Service ${service.id} is missing from its assigned server.`);
  }

  const targetCapacity = calculateServerCapacity(targetServer, targetServices);
  if (service.sizeMb > targetCapacity.availableMb) {
    return {
      success: false,
      message: `${targetServer.name} has ${formatStorage(targetCapacity.availableMb)} available; ${service.name} stayed on ${sourceServer.name}.`,
    };
  }

  const rescuesEndangeredService =
    endangeredServiceIds.has(service.id) && sourceServer.status !== "healthy";
  sourceServices.splice(sourceIndex, 1);
  targetServices.push(service);
  service.serverId = targetServer.id;
  capacityByServer.set(sourceServer.id, calculateServerCapacity(sourceServer, sourceServices));
  capacityByServer.set(targetServer.id, calculateServerCapacity(targetServer, targetServices));

  return {
    success: true,
    rescuesEndangeredService,
    message: `${service.name} transferred from ${sourceServer.name} to ${targetServer.name}.`,
  };
}

function scoreRescueTransfer(service) {
  const rescuePoints = Math.round(
    RESCUE_POINTS_PER_GB * (service.sizeMb / 1000)
  );
  gameState.rescueScore = Math.max(
    0,
    gameState.rescueScore + rescuePoints - TRANSFER_SCORE_COST
  );
  rescueScoreValue.textContent = String(gameState.rescueScore);
  return { rescuePoints, total: gameState.rescueScore };
}

function performServiceTransfer(service, targetServer) {
  const result = transferService(service, targetServer);
  if (!result.success) {
    if (activeTransfer && activeTransfer.serviceId === service.id) {
      activeTransfer.failureMessage = result.message;
    }
    updateTransferFeedback(result.message, "error");
    playFeedbackSound("error");
    return false;
  }

  if (activeTransfer && activeTransfer.serviceId === service.id) {
    activeTransfer.transferred = true;
  }
  if (!result.rescuesEndangeredService) {
    gameState.unnecessaryMoveCount += 1;
  }
  const score = scoreRescueTransfer(service);
  const restoreKeyboardFocus =
    document.activeElement instanceof HTMLElement &&
    document.activeElement.classList.contains("is-transfer-target");
  updateTransferFeedback(
    `${result.message} +${score.rescuePoints} rescue points, -${TRANSFER_SCORE_COST} transfer points. Score: ${score.total} points.`,
    "success",
  );
  clearTapTransfer();
  renderServerGrid();
  if (restoreKeyboardFocus) {
    const selectedButton = Array.from(serverGrid.querySelectorAll(".service-button"))
      .find((button) => button.dataset.serviceId === service.id);
    selectedButton?.focus();
  }
  activeTransfer = null;
  checkLevelCompletion();
  if (!gameState.isComplete) {
    playFeedbackSound("success");
  }
  return true;
}

function findServerCard(target) {
  if (!(target instanceof Element)) {
    return null;
  }

  const card = target.closest(".server-card");
  return card instanceof HTMLLIElement && serverGrid.contains(card) ? card : null;
}

function findServiceButton(target) {
  if (!(target instanceof Element)) {
    return null;
  }

  const serviceItem = target.closest(".service-list__item");
  const button = serviceItem && serverGrid.contains(serviceItem)
    ? serviceItem.querySelector(".service-button")
    : null;
  return button instanceof HTMLButtonElement ? button : null;
}

serverGrid.addEventListener("dragstart", (event) => {
  const button = findServiceButton(event.target);
  if (!button) {
    return;
  }

  const service = servicesById.get(button.dataset.serviceId);
  if (!service) {
    throw new Error(`Cloud Rescue could not find service ${button.dataset.serviceId}.`);
  }

  const sourceServices = servicesByServer.get(service.serverId);
  if (!sourceServices.includes(service)) {
    throw new Error(`Service ${service.id} is missing from its assigned server.`);
  }

  clearTapTransfer();
  activeTransfer = {
    serviceId: service.id,
    sourceServerId: service.serverId,
    failureMessage: "",
    transferred: false,
  };
  button.classList.add("is-dragging");
  selectService(service, button);
  if (event.dataTransfer) {
    event.dataTransfer.setData("text/plain", service.id);
    event.dataTransfer.effectAllowed = "move";
  }
  updateTransferFeedback(`Moving ${service.name}...`, "pending");
});

serverGrid.addEventListener("dragover", (event) => {
  if (!activeTransfer) {
    return;
  }
  const card = findServerCard(event.target);
  if (!card) {
    return;
  }

  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "move";
  }
  card.classList.add("is-drop-target");
});

serverGrid.addEventListener("dragleave", (event) => {
  const card = findServerCard(event.target);
  if (card && !(event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) {
    card.classList.remove("is-drop-target");
  }
});

serverGrid.addEventListener("drop", (event) => {
  if (!activeTransfer) {
    return;
  }
  const targetCard = findServerCard(event.target);
  if (!targetCard) {
    return;
  }

  event.preventDefault();
  const service = servicesById.get(activeTransfer.serviceId);
  const targetServer = serversById.get(targetCard.dataset.serverId);
  if (!service) {
    throw new Error(`Cloud Rescue could not find service ${activeTransfer.serviceId}.`);
  }

  performServiceTransfer(service, targetServer);
});

serverGrid.addEventListener("dragend", () => {
  if (!activeTransfer) {
    return;
  }

  const transfer = activeTransfer;
  const service = servicesById.get(transfer.serviceId);
  const sourceServer = serversById.get(transfer.sourceServerId);
  for (const card of serverGrid.querySelectorAll(".is-drop-target")) {
    card.classList.remove("is-drop-target");
  }

  if (!transfer.transferred) {
    renderServerGrid();
    const message = transfer.failureMessage ||
      `${service.name} stayed on ${sourceServer.name}; the transfer was canceled.`;
    updateTransferFeedback(message, transfer.failureMessage ? "error" : "idle");
  }
  activeTransfer = null;
});

serverGrid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const button = event.target.closest(".service-button");
  if (button instanceof HTMLButtonElement && serverGrid.contains(button)) {
    if (suppressTouchServiceClick === button.dataset.serviceId) {
      suppressTouchServiceClick = null;
      event.preventDefault();
      return;
    }

    const service = servicesById.get(button.dataset.serviceId);
    if (!service) {
      throw new Error(`Cloud Rescue could not find service ${button.dataset.serviceId}.`);
    }
    selectService(service, button);
    armTapTransfer(service);
    updateTransferFeedback(
      `${service.name} selected. Tap a destination server or drag with the handle.`,
      "pending",
    );
    if (event.detail === 0) {
      serverGrid.querySelector(".is-transfer-target")?.focus();
    }
    return;
  }

  if (event.target.closest(".service-drag-handle")) {
    return;
  }

  const targetCard = findServerCard(event.target);
  if (!tapTransferArmed || !targetCard) {
    return;
  }

  const service = servicesById.get(selectedServiceId);
  const targetServer = serversById.get(targetCard.dataset.serverId);
  if (!service || !targetServer) {
    throw new Error("Cloud Rescue could not find the selected service or destination server.");
  }
  performServiceTransfer(service, targetServer);
});

serverGrid.addEventListener("keydown", (event) => {
  if (!tapTransferArmed || (event.key !== "Enter" && event.key !== " ")) {
    return;
  }

  const card = findServerCard(event.target);
  if (!card || !card.classList.contains("is-transfer-target")) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  const service = servicesById.get(selectedServiceId);
  const targetServer = serversById.get(card.dataset.serverId);
  if (!service || !targetServer) {
    throw new Error("Cloud Rescue could not find the selected service or destination server.");
  }
  performServiceTransfer(service, targetServer);
});

serverGrid.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch" || touchTransfer || !(event.target instanceof Element)) {
    return;
  }

  const handle = event.target.closest(".service-drag-handle");
  const button = findServiceButton(event.target);
  if (!(handle instanceof HTMLElement) || !button) {
    return;
  }

  const service = servicesById.get(button.dataset.serviceId);
  if (!service) {
    throw new Error(`Cloud Rescue could not find service ${button.dataset.serviceId}.`);
  }

  handle.draggable = false;
  handle.setPointerCapture(event.pointerId);
  touchTransfer = {
    button,
    handle,
    pointerId: event.pointerId,
    serviceId: service.id,
    sourceServerId: service.serverId,
    startX: event.clientX,
    startY: event.clientY,
    isDragging: false,
  };
});

serverGrid.addEventListener("pointermove", (event) => {
  if (!touchTransfer || touchTransfer.pointerId !== event.pointerId) {
    return;
  }

  const distance = Math.hypot(
    event.clientX - touchTransfer.startX,
    event.clientY - touchTransfer.startY,
  );
  if (!touchTransfer.isDragging && distance < 10) {
    return;
  }

  if (!touchTransfer.isDragging) {
    const service = servicesById.get(touchTransfer.serviceId);
    if (!service) {
      throw new Error(`Cloud Rescue could not find service ${touchTransfer.serviceId}.`);
    }
    touchTransfer.isDragging = true;
    clearTapTransfer();
    touchTransfer.button.classList.add("is-dragging");
    selectService(service, touchTransfer.button);
    updateTransferFeedback(`Moving ${service.name}...`, "pending");
  }

  event.preventDefault();
  for (const card of serverGrid.querySelectorAll(".is-drop-target")) {
    card.classList.remove("is-drop-target");
  }
  const targetCard = findServerCard(document.elementFromPoint(event.clientX, event.clientY));
  if (targetCard) {
    targetCard.classList.add("is-drop-target");
  }
});

function finishTouchDrag(event, wasCancelled) {
  if (!touchTransfer || touchTransfer.pointerId !== event.pointerId) {
    return;
  }

  const transfer = touchTransfer;
  touchTransfer = null;
  transfer.handle.draggable = true;
  transfer.button.classList.remove("is-dragging");
  for (const card of serverGrid.querySelectorAll(".is-drop-target")) {
    card.classList.remove("is-drop-target");
  }
  if (!transfer.isDragging) {
    return;
  }

  suppressTouchServiceClick = transfer.serviceId;
  window.setTimeout(() => {
    if (suppressTouchServiceClick === transfer.serviceId) {
      suppressTouchServiceClick = null;
    }
  }, 0);

  const service = servicesById.get(transfer.serviceId);
  const sourceServer = serversById.get(transfer.sourceServerId);
  if (!service || !sourceServer) {
    throw new Error(`Cloud Rescue could not restore touch transfer ${transfer.serviceId}.`);
  }
  if (wasCancelled) {
    updateTransferFeedback(
      `${service.name} stayed on ${sourceServer.name}; the touch transfer was canceled.`,
      "idle",
    );
    return;
  }

  const targetCard = findServerCard(document.elementFromPoint(event.clientX, event.clientY));
  const targetServer = targetCard ? serversById.get(targetCard.dataset.serverId) : null;
  if (targetServer) {
    performServiceTransfer(service, targetServer);
  } else {
    updateTransferFeedback(
      `${service.name} stayed on ${sourceServer.name}; drop it on a server.`,
      "idle",
    );
  }
}

serverGrid.addEventListener("pointerup", (event) => finishTouchDrag(event, false));
serverGrid.addEventListener("pointercancel", (event) => finishTouchDrag(event, true));

function createConnectionCard(connection) {
  const source = serversById.get(connection.sourceId);
  const target = serversById.get(connection.targetId);
  const card = document.createElement("li");
  card.className = `connection-card connection-card--${connection.status}`;
  card.setAttribute("aria-label", `${source.name} to ${target.name}, ${connection.status}`);

  const top = document.createElement("div");
  top.className = "connection-card__top";
  const id = document.createElement("span");
  id.className = "connection-card__id";
  id.textContent = connection.id;
  const status = document.createElement("span");
  status.className = "connection-status";
  const statusDot = document.createElement("span");
  statusDot.className = "connection-status__dot";
  statusDot.setAttribute("aria-hidden", "true");
  const statusText = document.createElement("span");
  statusText.textContent = connection.status;
  status.append(statusDot, statusText);
  top.append(id, status);

  const route = document.createElement("div");
  route.className = "connection-card__route";
  const sourceName = document.createElement("span");
  sourceName.textContent = source.name;
  const arrow = document.createElement("span");
  arrow.className = "connection-card__arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "→";
  const targetName = document.createElement("span");
  targetName.textContent = target.name;
  route.append(sourceName, arrow, targetName);
  card.append(top, route);
  return card;
}

function renderConnectionGrid() {
  connectionGrid.replaceChildren(...connections.map(createConnectionCard));
}

function updateNetworkTopology() {
  if (networkTopologies.length < 2) {
    return;
  }

  const topologyIndex = Math.floor(
    gameState.elapsedSeconds / NETWORK_TOPOLOGY_INTERVAL_SECONDS
  );
  if (topologyIndex === gameState.topologyIndex) {
    return;
  }

  gameState.topologyIndex = topologyIndex;
  const activeConnectionIds = networkTopologies[(topologyIndex - 1) % networkTopologies.length];
  let connectionsChanged = false;

  for (const connection of connections) {
    const source = serversById.get(connection.sourceId);
    const target = serversById.get(connection.targetId);
    const nextStatus =
      activeConnectionIds.has(connection.id) &&
      source.status !== "offline" &&
      target.status !== "offline"
        ? "active"
        : "inactive";

    if (connection.status !== nextStatus) {
      connection.status = nextStatus;
      connectionsChanged = true;
    }
  }

  if (connectionsChanged) {
    renderConnectionGrid();
  }

  const topologyNumber = ((topologyIndex - 1) % networkTopologies.length) + 1;
  updateTransferFeedback(
    `Network topology ${topologyNumber} active; transfers require an active connection.`,
    "idle",
  );
}

function updateNetworkWarning() {
  if (networkTopologies.length < 2) {
    gameState.warningConnectionIds.clear();
    networkWarning.hidden = true;
    networkWarning.textContent = "";
    return;
  }

  const nextChangeAt =
    (gameState.topologyIndex + 1) * NETWORK_TOPOLOGY_INTERVAL_SECONDS;
  const secondsUntilChange = nextChangeAt - gameState.elapsedSeconds;

  if (
    secondsUntilChange <= 0 ||
    secondsUntilChange > NETWORK_WARNING_DURATION_SECONDS
  ) {
    gameState.warningConnectionIds.clear();
    networkWarning.hidden = true;
    networkWarning.textContent = "";
    return;
  }

  const nextTopology = networkTopologies[gameState.topologyIndex % networkTopologies.length];
  const changingConnectionIds = new Set();
  for (const connection of connections) {
    const source = serversById.get(connection.sourceId);
    const target = serversById.get(connection.targetId);
    const willBeActive =
      nextTopology.has(connection.id) &&
      source.status !== "offline" &&
      target.status !== "offline";

    if ((connection.status === "active") !== willBeActive) {
      changingConnectionIds.add(connection.id);
    }
  }

  gameState.warningConnectionIds = changingConnectionIds;
  networkWarning.hidden = changingConnectionIds.size === 0;
  if (!networkWarning.hidden) {
    const secondsRemaining = Math.ceil(secondsUntilChange);
    const unit = secondsRemaining === 1 ? "SECOND" : "SECONDS";
    const message = `NETWORK CHANGE IN ${secondsRemaining} ${unit}`;
    if (networkWarning.textContent !== message) {
      networkWarning.textContent = message;
    }
  }
}

renderConnectionGrid();

function updateServerHealthDisplay(server) {
  const card = Array.from(serverGrid.querySelectorAll(".server-card"))
    .find((serverCard) => serverCard.dataset.serverId === server.id);
  if (!card) {
    throw new Error(`Cloud Rescue could not find server card ${server.id}.`);
  }

  card.classList.remove("server-card--healthy", "server-card--failing", "server-card--offline");
  card.classList.add(`server-card--${server.status}`);
  card.setAttribute("aria-label", `${server.name}, ${server.status}`);
  card.querySelector(".server-status__text").textContent = server.status;

  const healthValue = Math.round(server.health);
  const healthMetric = card.querySelector('[data-metric="health"]');
  if (!healthMetric) {
    throw new Error(`Cloud Rescue could not find the health meter for server ${server.id}.`);
  }
  healthMetric.querySelector(".server-metric__value").textContent = `${healthValue}%`;
  const meter = healthMetric.querySelector('[role="meter"]');
  meter.setAttribute("aria-valuenow", String(healthValue));
  healthMetric.querySelector(".server-metric__fill").style.width = `${healthValue}%`;

  const selectedService = servicesById.get(selectedServiceId);
  if (selectedService && selectedService.serverId === server.id) {
    selectedServiceFields.status.textContent = server.status;
  }
}

function pulseServerStatusWarning(server) {
  const card = Array.from(serverGrid.querySelectorAll(".server-card"))
    .find((serverCard) => serverCard.dataset.serverId === server.id);
  if (!card) {
    throw new Error(`Cloud Rescue could not find server card ${server.id}.`);
  }

  card.classList.remove("server-card--alert");
  void card.offsetWidth;
  card.classList.add("server-card--alert");
}

function updateServerHealth(deltaSeconds) {
  const newlyOffline = [];

  for (const server of servers) {
    if (server.status !== "failing") {
      continue;
    }

    const previousHealth = Math.round(server.health);
    const previousStatus = server.status;
    server.health = Math.max(0, server.health - FAILING_SERVER_HEALTH_DECAY_PER_SECOND * deltaSeconds);
    server.status = server.health <= 0
      ? "offline"
      : server.health < HEALTHY_SERVER_THRESHOLD
        ? "failing"
        : "healthy";

    const statusChanged = server.status !== previousStatus;
    if (Math.round(server.health) !== previousHealth || statusChanged) {
      updateServerHealthDisplay(server);
    }
    if (statusChanged && server.status !== "healthy") {
      pulseServerStatusWarning(server);
    }
    if (server.status === "offline" && previousStatus !== "offline") {
      newlyOffline.push(server);
    }
  }

  if (newlyOffline.length === 0) {
    return;
  }

  let connectionsChanged = false;
  for (const connection of connections) {
    const includesOfflineServer = newlyOffline.some((server) =>
      connection.sourceId === server.id || connection.targetId === server.id
    );
    if (connection.status === "active" && includesOfflineServer) {
      connection.status = "inactive";
      connectionsChanged = true;
    }
  }

  if (connectionsChanged) {
    renderConnectionGrid();
  }
  const names = newlyOffline.map((server) => server.name).join(", ");
  const occupiedFailures = newlyOffline.filter((server) =>
    servicesByServer.get(server.id).length > 0
  );
  if (occupiedFailures.length > 0) {
    const failedNames = occupiedFailures.map((server) => server.name).join(", ");
    const message = `${failedNames} failed while still hosting services.`;
    updateTransferFeedback(`${message} Game over.`, "error");
    finishMission("lost", message);
    return;
  }

  updateTransferFeedback(`${names} failed and went offline; active network links were disconnected.`, "error");
  playFeedbackSound("error");
}

function drawCloud(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.beginPath();
  context.arc(-35, 6, 22, Math.PI * 0.8, Math.PI * 1.95);
  context.arc(-8, -8, 30, Math.PI, Math.PI * 2);
  context.arc(22, 3, 23, Math.PI * 1.12, Math.PI * 0.1);
  context.lineTo(45, 22);
  context.lineTo(-56, 22);
  context.closePath();
  context.fillStyle = "rgba(11, 23, 42, 0.94)";
  context.shadowColor = "#4ea8ff";
  context.shadowBlur = 22;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "rgba(85, 243, 229, 0.82)";
  context.lineWidth = 1.4;
  context.stroke();

  context.beginPath();
  context.moveTo(-31, 8);
  context.quadraticCurveTo(-10, -5, 12, 8);
  context.strokeStyle = "rgba(85, 243, 229, 0.34)";
  context.lineWidth = 1;
  context.stroke();
  context.restore();
}

function drawGrid(width, height, elapsedSeconds) {
  const horizon = height * 0.5;
  context.save();
  context.beginPath();
  context.rect(0, horizon, width, height - horizon);
  context.clip();

  context.strokeStyle = "rgba(78, 168, 255, 0.15)";
  context.lineWidth = 1;
  for (let index = -12; index <= 12; index += 1) {
    context.beginPath();
    context.moveTo(width / 2 + index * width * 0.055, horizon);
    context.lineTo(width / 2 + index * width * 0.22, height);
    context.stroke();
  }

  for (let step = 1; step <= 9; step += 1) {
    const progress = step / 9;
    const y = horizon + Math.pow(progress, 1.65) * (height - horizon);
    context.globalAlpha = 0.2 + progress * 0.42;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  const scanY = horizon + ((elapsedSeconds * 18) % (height - horizon));
  const scanGlow = context.createLinearGradient(0, scanY - 5, 0, scanY + 5);
  scanGlow.addColorStop(0, "rgba(85, 243, 229, 0)");
  scanGlow.addColorStop(0.5, "rgba(85, 243, 229, 0.17)");
  scanGlow.addColorStop(1, "rgba(85, 243, 229, 0)");
  context.globalAlpha = 1;
  context.fillStyle = scanGlow;
  context.fillRect(0, scanY - 5, width, 10);
  context.restore();
}

function drawServer(server, width, height) {
  const x = server.position.x * width;
  const y = server.position.y * height;
  const statusColors = {
    healthy: "#55f3e5",
    failing: "#ffc46b",
    offline: "#8692a7",
  };
  const accent = statusColors[server.status];
  const rackWidth = 28;
  const rackHeight = 32;

  context.save();
  context.translate(x, y);
  context.fillStyle = "rgba(8, 15, 27, 0.94)";
  context.strokeStyle = accent;
  context.lineWidth = 1;
  context.shadowColor = accent;
  context.shadowBlur = server.status === "offline" ? 0 : 10;
  context.fillRect(-rackWidth / 2, -rackHeight / 2, rackWidth, rackHeight);
  context.strokeRect(-rackWidth / 2, -rackHeight / 2, rackWidth, rackHeight);
  context.shadowBlur = 0;

  for (let slot = 0; slot < 3; slot += 1) {
    const slotY = -9 + slot * 8;
    context.strokeStyle = "rgba(143, 169, 199, 0.55)";
    context.strokeRect(-8, slotY, 16, 5);
    context.fillStyle = slot === 0 && server.status === "offline" ? "#596579" : accent;
    context.fillRect(4, slotY + 1.5, 2, 2);
  }

  context.textAlign = "center";
  context.font = "9px Consolas, 'Courier New', monospace";
  context.fillStyle = accent;
  context.fillText(server.id, 0, 27);
  context.fillStyle = "rgba(160, 181, 205, 0.75)";
  context.fillText(server.status.toUpperCase(), 0, 39);
  context.restore();
}

function drawConnection(connection, width, height, elapsedSeconds, isUpcomingChange) {
  const source = serversById.get(connection.sourceId);
  const target = serversById.get(connection.targetId);
  const direction = Math.sign(target.position.x - source.position.x);
  const verticalDirection = Math.sign(target.position.y - source.position.y);
  const isVertical = direction === 0;
  const startX = source.position.x * width + (isVertical ? 0 : direction * 16);
  const startY = source.position.y * height + (isVertical ? verticalDirection * 16 : 0);
  const endX = target.position.x * width - (isVertical ? 0 : direction * 16);
  const endY = target.position.y * height - (isVertical ? verticalDirection * 16 : 0);
  const middleX = (startX + endX) / 2;

  context.save();
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(startX, startY);

  if (isUpcomingChange) {
    context.lineTo(endX, endY);
    context.setLineDash([6, 7]);
    context.lineDashOffset = -elapsedSeconds * 18;
    context.strokeStyle = "#ffc46b";
    context.lineWidth = 2;
    context.shadowColor = "#ffc46b";
    context.shadowBlur = 8;
    context.stroke();
  } else if (connection.status === "active") {
    context.lineTo(endX, endY);
    context.strokeStyle = "rgba(85, 243, 229, 0.28)";
    context.lineWidth = 5;
    context.shadowColor = "#55f3e5";
    context.shadowBlur = 10;
    context.stroke();

    context.shadowBlur = 0;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(endX, endY);
    context.setLineDash([4, 8]);
    context.lineDashOffset = -elapsedSeconds * 24;
    context.strokeStyle = "#8bfff3";
    context.lineWidth = 1.5;
    context.stroke();
    context.setLineDash([]);

    const progress = (elapsedSeconds * 0.28) % 1;
    context.fillStyle = "#e4fffc";
    context.shadowColor = "#55f3e5";
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(startX + (endX - startX) * progress, startY + (endY - startY) * progress, 2.5, 0, Math.PI * 2);
    context.fill();
  } else {
    context.lineTo(middleX - 6, startY);
    context.moveTo(middleX + 6, endY);
    context.lineTo(endX, endY);
    context.setLineDash([3, 7]);
    context.strokeStyle = "rgba(134, 146, 167, 0.68)";
    context.lineWidth = 1.5;
    context.stroke();
    context.setLineDash([]);

    context.strokeStyle = "rgba(134, 146, 167, 0.9)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(middleX - 2, startY - 3);
    context.lineTo(middleX + 2, startY + 3);
    context.moveTo(middleX + 2, startY - 3);
    context.lineTo(middleX - 2, startY + 3);
    context.stroke();
  }
  context.restore();
}

function drawScene(width, height, elapsedSeconds) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0b1425");
  sky.addColorStop(0.55, "#101b31");
  sky.addColorStop(1, "#0a1020");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(
    width * 0.5,
    height * 0.47,
    2,
    width * 0.5,
    height * 0.47,
    Math.min(width, height) * 0.43,
  );
  glow.addColorStop(0, "rgba(43, 112, 162, 0.24)");
  glow.addColorStop(1, "rgba(43, 112, 162, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  drawGrid(width, height, elapsedSeconds);

  context.strokeStyle = "rgba(167, 118, 255, 0.4)";
  context.lineWidth = 1;
  context.setLineDash([5, 9]);
  context.lineDashOffset = -elapsedSeconds * 9;
  context.beginPath();
  context.moveTo(width * 0.5, height * 0.2);
  context.bezierCurveTo(width * 0.38, height * 0.38, width * 0.63, height * 0.52, width * 0.5, height * 0.75);
  context.stroke();
  context.setLineDash([]);
  context.lineDashOffset = 0;

  const cloudY = height * (0.31 + Math.sin(elapsedSeconds * 0.55) * 0.012);
  drawCloud(width * 0.5, cloudY, Math.min(1, width / 650));

  const beaconX = width * 0.5;
  const beaconY = height * 0.75;
  const pulse = (Math.sin(elapsedSeconds * 2.8) + 1) / 2;
  const beaconRadius = 11 + pulse * 3;
  const beaconGlow = context.createRadialGradient(beaconX, beaconY, 1, beaconX, beaconY, 38 + pulse * 12);
  beaconGlow.addColorStop(0, "rgba(85, 243, 229, 0.4)");
  beaconGlow.addColorStop(1, "rgba(85, 243, 229, 0)");
  context.fillStyle = beaconGlow;
  context.beginPath();
  context.arc(beaconX, beaconY, 50, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "rgba(85, 243, 229, 0.86)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(beaconX, beaconY, beaconRadius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = `rgba(85, 243, 229, ${0.42 * (1 - pulse)})`;
  context.beginPath();
  context.arc(beaconX, beaconY, 18 + pulse * 9, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#dffffb";
  context.shadowColor = "#55f3e5";
  context.shadowBlur = 14;
  context.beginPath();
  context.arc(beaconX, beaconY, 3, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  for (const connection of connections) {
    drawConnection(
      connection,
      width,
      height,
      elapsedSeconds,
      gameState.warningConnectionIds.has(connection.id),
    );
  }

  for (const server of servers) {
    drawServer(server, width, height);
  }
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width * pixelRatio);
  const height = Math.round(bounds.height * pixelRatio);

  gameState.width = bounds.width;
  gameState.height = bounds.height;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }
}

function updateMissionControls() {
  missionState.classList.remove(
    "mission-state--paused",
    "mission-state--expired",
    "mission-state--won",
  );

  if (gameState.isComplete) {
    const didWin = gameState.outcome === "won";
    missionStateLabel.textContent = didWin ? "LEVEL COMPLETE" : "GAME OVER";
    missionState.classList.add(didWin ? "mission-state--won" : "mission-state--expired");
    missionPauseButton.textContent = "Ended";
    missionPauseButton.disabled = true;
    missionRestartButton.disabled = !gameState.hasStarted;
    missionPauseButton.setAttribute("aria-pressed", "false");
    return;
  }

  missionRestartButton.disabled = !gameState.hasStarted;

  if (gameState.isPaused) {
    missionStateLabel.textContent = "MISSION PAUSED";
    missionState.classList.add("mission-state--paused");
    missionPauseButton.textContent = "Resume";
    missionPauseButton.setAttribute("aria-pressed", "true");
    return;
  }

  missionStateLabel.textContent = "MISSION LIVE";
  missionPauseButton.textContent = "Pause";
  missionPauseButton.setAttribute("aria-pressed", "false");
}

function finishMission(outcome, message) {
  if (gameState.isComplete) {
    return;
  }

  if (outcome === "won" && currentLevelId === 1) {
    unlockLevelTwo();
  }
  nextLevelButton.hidden = outcome !== "won" || currentLevelId !== 1;
  gameState.isComplete = true;
  gameState.outcome = outcome;
  gameState.warningConnectionIds.clear();
  networkWarning.hidden = true;
  networkWarning.textContent = "";
  missionResult.classList.remove("mission-result--won", "mission-result--lost");
  missionResult.classList.add(`mission-result--${outcome}`);
  missionResultTitle.textContent = outcome === "won" ? "LEVEL COMPLETE" : "GAME OVER";
  missionResultMessage.textContent = message;
  missionResultBonus.hidden = outcome !== "won";
  if (outcome === "won") {
    const remainingSeconds = Math.max(
      0,
      Math.ceil(missionDuration - gameState.elapsedSeconds),
    );
    const timeBonus = remainingSeconds * TIME_BONUS_POINTS_PER_SECOND;
    const efficiencyBonus = Math.max(
      0,
      MAX_EFFICIENCY_BONUS - gameState.unnecessaryMoveCount * UNNECESSARY_MOVE_PENALTY,
    );
    const moveLabel = gameState.unnecessaryMoveCount === 1
      ? "unnecessary move"
      : "unnecessary moves";
    missionResultBonus.textContent =
      `TIME BONUS +${timeBonus} PTS · EFFICIENCY BONUS +${efficiencyBonus} PTS ` +
      `(${gameState.unnecessaryMoveCount} ${moveLabel})`;
    gameState.rescueScore += timeBonus + efficiencyBonus;
    rescueScoreValue.textContent = String(gameState.rescueScore);
  } else {
    missionResultBonus.textContent = "";
  }
  missionFinalScore.textContent = String(gameState.rescueScore);
  missionResult.hidden = false;
  updateMissionControls();
  playFeedbackSound(outcome === "won" ? "success" : "error");
  missionResultTitle.focus();
}

function resetMissionState() {
  for (const server of servers) {
    const initialState = initialServerStates.get(server.id);
    if (!initialState) {
      throw new Error(`Cloud Rescue could not find initial server state ${server.id}.`);
    }

    server.health = initialState.health;
    server.status = initialState.status;
  }

  for (const connection of connections) {
    const initialStatus = initialConnectionStatuses.get(connection.id);
    if (!initialStatus) {
      throw new Error(`Cloud Rescue could not find initial connection status ${connection.id}.`);
    }
    connection.status = initialStatus;
  }

  for (const hostedServices of servicesByServer.values()) {
    hostedServices.length = 0;
  }
  for (const service of services) {
    const initialServerId = initialServiceAssignments.get(service.id);
    const initialHost = initialServerId ? servicesByServer.get(initialServerId) : null;
    if (!initialHost) {
      throw new Error(`Cloud Rescue could not find initial host for service ${service.id}.`);
    }

    service.serverId = initialServerId;
    initialHost.push(service);
  }

  endangeredServiceIds.clear();
  for (const serviceId of initialEndangeredServiceIds) {
    endangeredServiceIds.add(serviceId);
  }
  for (const failure of delayedServerFailures) {
    failure.triggered = false;
  }
  for (const server of servers) {
    capacityByServer.set(
      server.id,
      calculateServerCapacity(server, servicesByServer.get(server.id)),
    );
  }

  selectedServiceId = null;
  activeTransfer = null;
  clearTapTransfer();
  if (touchTransfer) {
    touchTransfer.handle.draggable = true;
    touchTransfer.button.classList.remove("is-dragging");
    touchTransfer = null;
  }
  suppressTouchServiceClick = null;
  gameState.elapsedSeconds = 0;
  gameState.hasStarted = false;
  gameState.isComplete = false;
  gameState.isPaused = false;
  gameState.lastFrameTime = 0;
  gameState.outcome = null;
  gameState.rescueScore = 0;
  gameState.topologyIndex = 0;
  gameState.unnecessaryMoveCount = 0;
  gameState.warningConnectionIds.clear();

  updateLevelPresentation();
  missionPauseButton.disabled = true;
  missionRestartButton.disabled = true;
  rescueScoreValue.textContent = "0";
  missionResultTitle.textContent = "GAME OVER";
  missionResultMessage.textContent = "";
  missionResultBonus.textContent = "";
  missionResultBonus.hidden = true;
  missionFinalScore.textContent = "0";
  missionResult.classList.remove("mission-result--won", "mission-result--lost");
  missionResult.hidden = true;
  nextLevelButton.hidden = true;
  networkWarning.textContent = "";
  networkWarning.hidden = true;
  serviceInspector.removeAttribute("data-service-id");
  serviceInspectorEmpty.hidden = false;
  serviceInspectorInfo.hidden = true;
  for (const field of Object.values(selectedServiceFields)) {
    field.textContent = "";
  }

  renderServerGrid();
  renderConnectionGrid();
  updateRescueProgress();
  updateMissionControls();
}

function showMenu(screen) {
  gameState.hasStarted = false;
  missionPauseButton.disabled = true;
  missionRestartButton.disabled = true;
  mainMenuScreen.hidden = screen !== "main";
  levelSelectScreen.hidden = screen !== "levels";
  gameMenu.hidden = false;

  const focusTarget = screen === "main"
    ? startGameButton
    : levelTwoStartButton.disabled
      ? levelSelectBackButton
      : levelTwoStartButton;
  focusTarget.focus();
}

function startMission(levelId = currentLevelId) {
  loadLevelConfiguration(levelId);
  initializeAudio();
  resetMissionState();
  gameState.hasStarted = true;
  gameState.lastFrameTime = 0;
  missionPauseButton.disabled = false;
  gameMenu.hidden = true;
  updateMissionControls();
  missionPauseButton.focus();
}

let levelTwoUnlocked = false;

function updateLevelTwoAvailability() {
  levelTwoStartButton.disabled = !levelTwoUnlocked;
  levelTwoStatus.textContent = levelTwoUnlocked
    ? "75 SECONDS · 6 SERVERS"
    : "LOCKED · COMPLETE LEVEL 01";
}

function unlockLevelTwo() {
  if (levelTwoUnlocked) {
    return;
  }

  levelTwoUnlocked = true;
  updateLevelTwoAvailability();
  try {
    window.localStorage.setItem(LEVEL_PROGRESS_STORAGE_KEY, "true");
    levelProgressStatus.hidden = true;
    levelProgressStatus.textContent = "";
  } catch {
    levelProgressStatus.textContent =
      "Level 2 is unlocked for this session, but browser storage could not save progress.";
    levelProgressStatus.hidden = false;
  }
}

function restoreLevelProgress() {
  try {
    levelTwoUnlocked =
      window.localStorage.getItem(LEVEL_PROGRESS_STORAGE_KEY) === "true";
  } catch {
    levelProgressStatus.textContent =
      "Browser storage is unavailable; level progress cannot be restored between sessions.";
    levelProgressStatus.hidden = false;
  }
  updateLevelTwoAvailability();
}

function updateLevelPresentation() {
  const config = levelConfigurations[currentLevelId];
  if (!config) {
    throw new Error(`Cloud Rescue could not display level ${currentLevelId}.`);
  }

  const minutes = Math.floor(missionDuration / 60);
  const seconds = missionDuration % 60;
  missionTitleName.textContent = config.title;
  missionTitleId.textContent = config.levelLabel;
  missionTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  missionClock.setAttribute("datetime", `PT${minutes}M${seconds}S`);
  serverNetworkCount.textContent = `${servers.length} NODES REGISTERED`;
  const networkChangeNotice = networkTopologies.length > 1
    ? "; amber dashed links warn of upcoming changes"
    : "";
  canvas.setAttribute(
    "aria-label",
    `A neon-lit rescue zone grid with a cloud signal, extraction point, and ${servers.length} server nodes${networkChangeNotice}`,
  );
  updateTransferFeedback(
    networkTopologies.length > 1
      ? "Select a service, then tap a destination or drag its handle. Transfers require an active link; the network changes every 10 seconds."
      : "Select a service, then tap a destination or drag its handle. Transfers require an active connection.",
    "idle",
  );
}

startGameButton.addEventListener("click", () => startMission(1));
openLevelSelectButton.addEventListener("click", () => showMenu("levels"));
levelTwoStartButton.addEventListener("click", () => startMission(2));
levelSelectBackButton.addEventListener("click", () => showMenu("main"));
retryLevelButton.addEventListener("click", () => startMission());
nextLevelButton.addEventListener("click", () => showMenu("levels"));
resultMainMenuButton.addEventListener("click", () => showMenu("main"));

gameMenu.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !levelSelectScreen.hidden) {
    showMenu("main");
    return;
  }
  if (event.key !== "Tab") {
    return;
  }

  const focusableButtons = Array.from(
    gameMenu.querySelectorAll(".game-menu__screen:not([hidden]) button:not([disabled])"),
  );
  const firstButton = focusableButtons[0];
  const lastButton = focusableButtons[focusableButtons.length - 1];
  if (event.shiftKey && document.activeElement === firstButton) {
    event.preventDefault();
    lastButton.focus();
  } else if (!event.shiftKey && document.activeElement === lastButton) {
    event.preventDefault();
    firstButton.focus();
  }
});

restoreLevelProgress();
startGameButton.focus();

missionPauseButton.addEventListener("click", () => {
  toggleMissionPause();
});

missionRestartButton.addEventListener("click", () => startMission());

function toggleMissionPause() {
  if (!gameState.hasStarted || gameState.isComplete) {
    return;
  }

  gameState.isPaused = !gameState.isPaused;
  updateMissionControls();
}

window.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
    return;
  }

  const target = event.target instanceof HTMLElement ? event.target : null;
  if (
    target?.isContentEditable ||
    target?.closest("input, textarea, select")
  ) {
    return;
  }

  if (event.key === " " && target?.closest("button, a, [role='button'], .is-transfer-target")) {
    return;
  }

  switch (event.key.toLowerCase()) {
    case "p":
      toggleMissionPause();
      break;
    case " ":
      if (gameState.hasStarted && !gameState.isComplete) {
        event.preventDefault();
        toggleMissionPause();
      }
      break;
    case "r":
      if (gameState.hasStarted) {
        event.preventDefault();
        startMission();
      }
      break;
  }
});

const resizeObserver = new ResizeObserver(resizeCanvas);
resizeObserver.observe(canvas);
resizeCanvas();

function updateGame(deltaSeconds) {
  if (!gameState.hasStarted || gameState.isPaused || gameState.isComplete) {
    return;
  }

  const activeDeltaSeconds = Math.min(
    deltaSeconds,
    missionDuration - gameState.elapsedSeconds
  );
  gameState.elapsedSeconds += activeDeltaSeconds;
  updateNetworkTopology();
  updateNetworkWarning();
  updateServerHealth(activeDeltaSeconds);
  if (gameState.isComplete) {
    return;
  }
  triggerDelayedServerFailures();
  if (gameState.isComplete) {
    return;
  }

  const remainingSeconds = Math.max(0, Math.ceil(missionDuration - gameState.elapsedSeconds));
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const nextTimer = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  if (missionTimer.textContent !== nextTimer) {
    missionTimer.textContent = nextTimer;
    missionClock.setAttribute("datetime", `PT${minutes}M${seconds}S`);
  }

  if (remainingSeconds === 0) {
    finishMission("lost", "Time expired before all endangered services were secured.");
  }
}

function gameLoop(timestamp) {
  const deltaSeconds = gameState.lastFrameTime
    ? Math.min((timestamp - gameState.lastFrameTime) / 1000, 0.05)
    : 0;
  gameState.lastFrameTime = timestamp;

  updateGame(deltaSeconds);
  if (gameState.hasStarted && gameState.width > 0 && gameState.height > 0) {
    drawScene(gameState.width, gameState.height, gameState.elapsedSeconds);
  }

  animationFrameId = window.requestAnimationFrame(gameLoop);
}

let animationFrameId = window.requestAnimationFrame(gameLoop);

window.addEventListener("pagehide", () => {
  window.cancelAnimationFrame(animationFrameId);
  resizeObserver.disconnect();
});
