// 面子テーブルのハイライト制御
const tableCells = document.getElementById("mentsuTable").querySelectorAll("select");

tableCells.forEach(select => {
    select.addEventListener("change", () => {
        if (select.value !== "0") {
            select.parentElement.classList.add("activeCell");
        } else {
            select.parentElement.classList.remove("activeCell");
        }
    });
});

// ポップアップ開閉
const popup = document.getElementById("popup");

document.getElementById("imageButton").addEventListener("click", () => {
    popup.style.display = "flex";
    document.body.style.overflow = "hidden";
});

document.getElementById("closeButton").addEventListener("click", () => {
    popup.style.display = "none";
    document.body.style.overflow = "";
});

popup.addEventListener("click", (e) => {
    if (e.target === popup) {
        popup.style.display = "none";
        document.body.style.overflow = "";
    }
});

// リセットボタン（メイン計算入力のみ初期化）
const resetButton = document.getElementById("resetButton");

resetButton.addEventListener("click", () => {
    document.querySelectorAll('#inputWrap input[type="radio"]').forEach(input => {
        input.checked = input.defaultChecked;
    });

    document.querySelectorAll("#inputWrap select").forEach(select => {
        select.selectedIndex = 0;
    });

    document.querySelectorAll("#mentsuTable td").forEach(td => {
        td.classList.remove("activeCell");
    });

    if (typeof updateMentsuLimits === "function") updateMentsuLimits();
    if (typeof calculateScore === "function") calculateScore();
});

// アコーディオン＆タブ構築（動的生成された要素にも再利用可能）
function setupDynamicUI(scopeRoot = document, defaultTabIndex = 0) {
    const containers = scopeRoot.querySelectorAll('[data-element="list"]');

    containers.forEach(container => {
        if (container.dataset.initialized === "true") return;
        container.dataset.initialized = "true";

        if (!container.classList.contains("active")) container.classList.add("active");

        const button = container.querySelector(':scope > [data-element="button"]');
        if (!button) return;
        if (!button.classList.contains("active")) button.classList.add("active");

        const items = container.querySelectorAll(':scope > [data-element="item"], :scope > [data-element="list"]');

        const subContainer = document.createElement("div");
        subContainer.className = "subContainer active";
        items.forEach(item => subContainer.appendChild(item));
        container.appendChild(subContainer);

        button.addEventListener("click", () => {
            button.classList.toggle("active");
            subContainer.classList.toggle("active");
        });
    });

    const pageses = scopeRoot.querySelectorAll('[data-element="pages"]');

    pageses.forEach(pages => {
        if (pages.dataset.initialized === "true") return;
        pages.dataset.initialized = "true";

        const tabs = pages.querySelectorAll(':scope > [data-element="tab"]');
        const contents = pages.querySelectorAll(':scope > [data-element="content"]');

        const tabsContainer = document.createElement("div");
        tabsContainer.className = "tabsContainer";
        const contentsContainer = document.createElement("div");
        contentsContainer.className = "contentsContainer";

        tabs.forEach(tab => tabsContainer.appendChild(tab));
        contents.forEach(content => contentsContainer.appendChild(content));

        pages.appendChild(tabsContainer);
        pages.appendChild(contentsContainer);

        if (tabs.length > 0 && contents.length > 0) {
            const targetIdx = Math.min(defaultTabIndex, tabs.length - 1);
            tabs[targetIdx].classList.add("active");
            contents[targetIdx].classList.add("active");
        }

        for (let i = 0; i < Math.min(tabs.length, contents.length); i++) {
            const tab = tabs[i];
            const content = contents[i];

            tab.addEventListener("click", () => {
                tabs.forEach(t => t.classList.remove("active"));
                contents.forEach(c => c.classList.remove("active"));

                tab.classList.add("active");
                content.classList.add("active");
            });
        }
    });
}

// 初期ページ全体のUI構築
setupDynamicUI(document, 0);

// 役一覧のキーワード検索機能
function applyYakuSearchFilter() {
    const searchInput = document.getElementById("yakuSearchInput");
    if (!searchInput) return;

    const query = searchInput.value.trim().toLowerCase();
    const yakuCards = document.querySelectorAll(".yakuItemCard");

    yakuCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(query) ? "" : "none";
    });
}

const searchInput = document.getElementById("yakuSearchInput");
if (searchInput) {
    searchInput.addEventListener("input", applyYakuSearchFilter);
}
