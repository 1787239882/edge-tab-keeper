import {
  captureCurrentWindow,
  getCollections,
  openManagementPage,
  restoreCollection
} from "./src/chromeAdapter.js";
import { defaultCollectionName, formatDateTime, getDomainSummary } from "./src/tabStore.js";

const collectionName = document.querySelector("#collectionName");
const saveBtn = document.querySelector("#saveBtn");
const manageBtn = document.querySelector("#manageBtn");
const moreBtn = document.querySelector("#moreBtn");
const statusText = document.querySelector("#statusText");
const collectionList = document.querySelector("#collectionList");
const template = document.querySelector("#collectionTemplate");

init();

async function init() {
  collectionName.value = defaultCollectionName();
  bindEvents();
  await render();
}

function bindEvents() {
  saveBtn.addEventListener("click", async () => {
    await runWithStatus(async () => {
      await captureCurrentWindow(collectionName.value);
      collectionName.value = defaultCollectionName();
      await render();
      return "已保存当前窗口";
    });
  });

  manageBtn.addEventListener("click", openManagementPage);
  moreBtn.addEventListener("click", openManagementPage);
}

async function render() {
  const collections = await getCollections();
  collectionList.replaceChildren();

  if (collections.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "还没有保存的标签组";
    collectionList.append(empty);
    statusText.textContent = "当前没有保存记录";
    return;
  }

  for (const collection of collections.slice(0, 4)) {
    collectionList.append(renderCollection(collection));
  }

  statusText.textContent = `已保存 ${collections.length} 组标签页`;
}

function renderCollection(collection) {
  const node = template.content.firstElementChild.cloneNode(true);
  node.querySelector(".collection-name").textContent = collection.name;
  node.querySelector(".collection-meta").textContent =
    `${collection.tabs.length} 个标签 · ${formatDateTime(collection.createdAt)}`;

  const domainRow = node.querySelector(".domain-row");
  for (const domain of getDomainSummary(collection.tabs)) {
    const pill = document.createElement("span");
    pill.className = "domain-pill";
    pill.textContent = domain;
    domainRow.append(pill);
  }

  node.querySelector(".restore-button").addEventListener("click", async () => {
    await runWithStatus(async () => {
      await restoreCollection(collection, "new-window");
      return "已在新窗口恢复";
    });
  });

  return node;
}

async function runWithStatus(action) {
  saveBtn.disabled = true;
  statusText.textContent = "处理中...";

  try {
    statusText.textContent = await action();
  } catch (error) {
    statusText.textContent = error.message || "操作失败";
  } finally {
    saveBtn.disabled = false;
  }
}
