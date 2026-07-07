import {
  captureCurrentWindow,
  getCollections,
  importCollectionJson,
  removeCollection,
  restoreCollection,
  setCollections,
  updateCollectionName
} from "./src/chromeAdapter.js";
import {
  defaultCollectionName,
  exportCollections,
  formatDateTime,
  getDomainSummary,
  searchCollections
} from "./src/tabStore.js";

const summaryText = document.querySelector("#summaryText");
const saveCurrentBtn = document.querySelector("#saveCurrentBtn");
const searchInput = document.querySelector("#searchInput");
const collectionGrid = document.querySelector("#collectionGrid");
const template = document.querySelector("#manageCardTemplate");
const exportBtn = document.querySelector("#exportBtn");
const importFile = document.querySelector("#importFile");

let collections = [];

init();

async function init() {
  bindEvents();
  collections = await getCollections();
  render();
}

function bindEvents() {
  saveCurrentBtn.addEventListener("click", async () => {
    await captureCurrentWindow(defaultCollectionName());
    collections = await getCollections();
    render();
  });

  searchInput.addEventListener("input", render);
  exportBtn.addEventListener("click", exportJson);
  importFile.addEventListener("change", importJson);
}

function render() {
  const visible = searchCollections(collections, searchInput.value);
  collectionGrid.replaceChildren();
  summaryText.textContent = `${collections.length} 组集合，当前显示 ${visible.length} 组`;

  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "没有匹配的标签页集合";
    collectionGrid.append(empty);
    return;
  }

  for (const collection of visible) {
    collectionGrid.append(renderCard(collection));
  }
}

function renderCard(collection) {
  const node = template.content.firstElementChild.cloneNode(true);
  const nameInput = node.querySelector(".card-name");
  nameInput.value = collection.name;
  node.querySelector(".card-meta").textContent =
    `${collection.tabs.length} 个标签 · ${formatDateTime(collection.createdAt)}`;

  nameInput.addEventListener("change", async () => {
    collections = await updateCollectionName(collection.id, nameInput.value);
    render();
  });

  const domainRow = node.querySelector(".domain-row");
  for (const domain of getDomainSummary(collection.tabs, 4)) {
    const pill = document.createElement("span");
    pill.className = "domain-pill";
    pill.textContent = domain;
    domainRow.append(pill);
  }

  const tabPreview = node.querySelector(".tab-preview");
  for (const tab of collection.tabs.slice(0, 5)) {
    const item = document.createElement("li");
    item.textContent = `${tab.title} · ${tab.url}`;
    tabPreview.append(item);
  }

  if (collection.tabs.length > 5) {
    const item = document.createElement("li");
    item.textContent = `还有 ${collection.tabs.length - 5} 个标签页...`;
    tabPreview.append(item);
  }

  node.querySelector(".restore-current").addEventListener("click", () => {
    restoreCollection(collection, "current-window");
  });

  node.querySelector(".restore-new").addEventListener("click", () => {
    restoreCollection(collection, "new-window");
  });

  node.querySelector(".delete-button").addEventListener("click", async () => {
    if (!confirm(`删除“${collection.name}”？`)) {
      return;
    }
    collections = await removeCollection(collection.id);
    render();
  });

  return node;
}

function exportJson() {
  const blob = new Blob([exportCollections(collections)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `edge-tab-keeper-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function importJson(event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    collections = await importCollectionJson(text);
    render();
  } catch (error) {
    alert(error.message || "导入失败");
  } finally {
    event.target.value = "";
  }
}
