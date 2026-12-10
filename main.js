// ============================================================
// グローバル状態管理
// ============================================================
let isAotenjoMode = false;
let currentSlideIndex = 0; // 0: 点数計算, 1: 点数管理

// 最新の計算結果キャッシュ（点数移動用）
let latestCalcResult = {
    jicha: "child",
    hora: "naki_ron",
    ronTotal: 1000,
    tsumoChildPay: 300,
    tsumoParentPay: 500,
    tsumoParentAll: 500,
    label: "30符 1飜"
};

// 点数管理用プレイヤー状態（インデックス0を起家の親として初期化）
let playerCount = 4;
let dealerIndex = 0; // 現在の親（起家は0）
const playersState = [
    { name: "プレイヤー1", score: 25000 },
    { name: "プレイヤー2", score: 25000 },
    { name: "プレイヤー3", score: 25000 },
    { name: "プレイヤー4", score: 25000 }
];

// 点数移動履歴
// 要素形式: { id, timestamp, summary, deltas: [d0, d1, d2, d3], voided: boolean }
let transferHistory = [];
let historySeq = 1;

function formatNumber(num) {
    return num.toLocaleString("ja-JP");
}

function ceil100(val) {
    return Math.ceil(val / 100) * 100;
}

function getCurrentTimeStr() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
}

// ============================================================
// 1. ヘッダー5秒長押しで青天井モード切替（暗転演出付き）
// ============================================================
(function setupSecretAotenjoTrigger() {
    const trigger = document.getElementById("secretModeTrigger");
    const progressBar = document.getElementById("holdProgressBar");
    const overlay = document.getElementById("modeTransitionOverlay");
    const overlayText = document.getElementById("modeTransitionText");
    const appTitle = document.getElementById("appTitle");

    if (!trigger) return;

    const HOLD_DURATION = 3000; // 3秒
    let holdTimer = null;
    let rafId = null;
    let startTime = 0;
    let isHolding = false;

    function updateProgress() {
        if (!isHolding) return;
        const elapsed = performance.now() - startTime;
        const ratio = Math.min(elapsed / HOLD_DURATION, 1);
        if (progressBar) {
            progressBar.style.width = `${ratio * 100}%`;
        }
        if (ratio < 1) {
            rafId = requestAnimationFrame(updateProgress);
        }
    }

    function startHold(e) {
        if (e.type === "mousedown" && e.button !== 0) return;
        isHolding = true;
        startTime = performance.now();
        if (progressBar) {
            progressBar.style.opacity = "1";
            progressBar.style.width = "0%";
        }
        rafId = requestAnimationFrame(updateProgress);

        holdTimer = setTimeout(() => {
            cancelHold();
            toggleAotenjoMode();
        }, HOLD_DURATION);
    }

    function cancelHold() {
        isHolding = false;
        if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
        }
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (progressBar) {
            progressBar.style.opacity = "0";
            progressBar.style.width = "0%";
        }
    }

    function toggleAotenjoMode() {
        const nextMode = !isAotenjoMode;
        if (overlayText) {
            overlayText.textContent = nextMode ? "青天井モード 起動" : "通常モード 復帰";
        }
        if (overlay) {
            overlay.classList.add("active");
        }

        // 暗転がピークに達したタイミングでテーマとロジックを切り替え
        setTimeout(() => {
            isAotenjoMode = nextMode;
            document.body.classList.toggle("aotenjo-mode", isAotenjoMode);

            if (appTitle) {
                appTitle.textContent = isAotenjoMode ? "麻雀 点数計算【青天井】" : "麻雀 点数計算";
            }

            calculateScore();
            renderScoreManager();
        }, 450);

        // 暗転解除
        setTimeout(() => {
            if (overlay) {
                overlay.classList.remove("active");
            }
        }, 1050);
    }

    trigger.addEventListener("mousedown", startHold);
    trigger.addEventListener("touchstart", startHold, { passive: true });
    trigger.addEventListener("mouseup", cancelHold);
    trigger.addEventListener("mouseleave", cancelHold);
    trigger.addEventListener("touchend", cancelHold);
    trigger.addEventListener("touchcancel", cancelHold);
})();

// ============================================================
// 2. 左右スワイプ＆ナビゲーション制御（通常・青天井モード共通）
// ============================================================
function goToSlide(index) {
    currentSlideIndex = Math.max(0, Math.min(1, index));

    const track = document.getElementById("pageSliderTrack");
    if (track) {
        track.style.transform = `translateX(-${currentSlideIndex * 50}%)`;
    }

    document.querySelectorAll("#modeNav .navPill").forEach((btn, idx) => {
        btn.classList.toggle("active", idx === currentSlideIndex);
    });

    if (currentSlideIndex === 1) {
        renderScoreManager();
    }
}

(function setupSwipeNavigation() {
    const viewport = document.getElementById("pageSliderViewport");
    if (!viewport) return;

    document.querySelectorAll("#modeNav .navPill").forEach(btn => {
        btn.addEventListener("click", () => {
            goToSlide(Number(btn.dataset.slide));
        });
    });

    let touchStartX = 0;
    let touchStartY = 0;

    viewport.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    viewport.addEventListener("touchend", (e) => {
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;

        // 縦スクロールではなく明確な横スワイプと判定された場合のみ遷移
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0 && currentSlideIndex === 0) {
                goToSlide(1); // 左スワイプで点数管理へ
            } else if (dx > 0 && currentSlideIndex === 1) {
                goToSlide(0); // 右スワイプで計算画面へ
            }
        }
    }, { passive: true });
})();

// ============================================================
// 3. 符・点数計算（通常モード＆青天井モード両対応）
// ============================================================
function updateMentsuLimits() {
    const selects = Array.from(document.querySelectorAll(".mentsu"));
    const total = selects.reduce((sum, sel) => sum + parseInt(sel.value, 10), 0);

    const badge = document.getElementById("mentsuCountBadge");
    if (badge) {
        badge.textContent = `選択中: ${total} / 4`;
    }

    selects.forEach(sel => {
        const currentVal = parseInt(sel.value, 10);
        const maxAllowed = 4 - (total - currentVal);
        Array.from(sel.options).forEach(opt => {
            opt.disabled = parseInt(opt.value, 10) > maxAllowed;
        });
    });
}

function calculateScore() {
    const jicha = document.querySelector('input[name="jicha"]:checked')?.value || "child";
    const han = Number(document.getElementById("han").value);
    const hora = document.querySelector('input[name="hora"]:checked')?.value || "naki_ron";

    const chun_m3 = parseInt(document.getElementById("chun_m3").value, 10);
    const chun_a3 = parseInt(document.getElementById("chun_a3").value, 10);
    const chun_m4 = parseInt(document.getElementById("chun_m4").value, 10);
    const chun_a4 = parseInt(document.getElementById("chun_a4").value, 10);
    const yao_m3 = parseInt(document.getElementById("yao_m3").value, 10);
    const yao_a3 = parseInt(document.getElementById("yao_a3").value, 10);
    const yao_m4 = parseInt(document.getElementById("yao_m4").value, 10);
    const yao_a4 = parseInt(document.getElementById("yao_a4").value, 10);

    const janto = document.querySelector('input[name="janto"]:checked')?.value;
    const machi = document.querySelector('input[name="machi"]:checked')?.value;
    const exception = document.querySelector('input[name="exception"]:checked')?.value;

    // 副底20符
    let point = 20;

    // 和了方法
    if (hora === "tsumo") point += 2;
    else if (hora === "ron") point += 10;

    // 雀頭
    if (janto === "renfu") point += 4;
    else if (janto === "jifu" || janto === "bafu" || janto === "sangen") point += 2;

    // 待ち
    if (machi === "tanki" || machi === "kanchan" || machi === "penchan") point += 2;

    // 面子
    point += 2 * chun_m3 + 4 * yao_m3
           + 4 * chun_a3 + 8 * yao_a3
           + 8 * chun_m4 + 16 * yao_m4
           + 16 * chun_a4 + 32 * yao_a4;

    // 切り上げ
    let resultPoint = Math.ceil(point / 10) * 10;

    // 例外処理
    if (exception === "pinfu") {
        if (hora === "tsumo") {
            point = 20;
            resultPoint = 20;
        } else {
            point = 30;
            resultPoint = 30;
        }
    } else if (exception === "chitoi") {
        point = 25;
        resultPoint = 25;
    } else {
        resultPoint = Math.max(resultPoint, 30);
    }

    resultPoint = Math.min(resultPoint, 110);

    document.getElementById("resultFu").textContent = `${point}符 → ${resultPoint}符（${han}飜）`;
    const resultScoreT = document.getElementById("resultScoreT");

    if (isAotenjoMode) {
        // ========================================
        // 青天井モードの計算：基本点 = 符 × 2^(飜 + 2)
        // ========================================
        const basePoint = resultPoint * Math.pow(2, han + 2);
        const childPay = ceil100(basePoint);
        const parentPay = ceil100(basePoint * 2);
        const childRon = ceil100(basePoint * 4);
        const parentRon = ceil100(basePoint * 6);

        latestCalcResult = {
            jicha,
            hora,
            ronTotal: jicha === "parent" ? parentRon : childRon,
            tsumoChildPay: childPay,
            tsumoParentPay: parentPay,
            tsumoParentAll: parentPay,
            label: `${resultPoint}符 ${han}飜（青天井）`
        };

        if (hora === "tsumo") {
            if (jicha === "parent") {
                const total4 = parentPay * 3;
                const total3 = parentPay * 2;
                document.getElementById("resultScore0").textContent = `子: ${formatNumber(parentPay)}点オール`;
                document.getElementById("resultScore1").textContent = "";
                resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
            } else {
                const total4 = childPay * 2 + parentPay;
                const total3 = childPay + parentPay;
                document.getElementById("resultScore0").textContent = `子: ${formatNumber(childPay)}点`;
                document.getElementById("resultScore1").textContent = `親: ${formatNumber(parentPay)}点`;
                resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
            }
        } else {
            const totalScore = jicha === "parent" ? parentRon : childRon;
            document.getElementById("resultScore0").textContent = "";
            document.getElementById("resultScore1").textContent = "";
            resultScoreT.textContent = `${formatNumber(totalScore)}点`;
        }

        document.getElementById("resultJudge").textContent = `青天井（基本点 ${formatNumber(basePoint)}）`;
    } else {
        // ========================================
        // 通常モードの計算
        // ========================================
        const score = getScore(jicha, han, resultPoint, hora);
        const childTsumoChildPay = score[0] * 100;
        const childTsumoParentPay = score[1] * 100;
        const childRonTotal = score[2] * 100;
        const parentTsumoAll = score[3] * 100;
        const parentRonTotal = score[4] * 100;
        const judgeText = score[5] ? ` ${score[5]}` : "";

        latestCalcResult = {
            jicha,
            hora,
            ronTotal: jicha === "parent" ? parentRonTotal : childRonTotal,
            tsumoChildPay: childTsumoChildPay,
            tsumoParentPay: childTsumoParentPay,
            tsumoParentAll: parentTsumoAll,
            label: `${resultPoint}符 ${han}飜${judgeText}`
        };

        if (hora === "tsumo") {
            if (jicha === "parent") {
                const total4 = parentTsumoAll * 3;
                const total3 = parentTsumoAll * 2;
                document.getElementById("resultScore0").textContent = `子: ${formatNumber(parentTsumoAll)}点オール`;
                document.getElementById("resultScore1").textContent = "";
                resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
            } else {
                const total4 = childTsumoChildPay * 2 + childTsumoParentPay;
                const total3 = childTsumoChildPay + childTsumoParentPay;
                document.getElementById("resultScore0").textContent = `子: ${formatNumber(childTsumoChildPay)}点`;
                document.getElementById("resultScore1").textContent = `親: ${formatNumber(childTsumoParentPay)}点`;
                resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
            }
        } else {
            const totalScore = jicha === "parent" ? parentRonTotal : childRonTotal;
            document.getElementById("resultScore0").textContent = "";
            document.getElementById("resultScore1").textContent = "";
            resultScoreT.textContent = `${formatNumber(totalScore)}点`;
        }

        document.getElementById("resultJudge").textContent = score[5];
    }

    updateTransferPreview();
}

// ============================================================
// 4. 点数管理・親子整合性チェック・点数移動・履歴管理
// ============================================================
const WIND_LABELS = ["東", "南", "西", "北"];

function getPlayerWind(playerIdx) {
    const offset = (playerIdx - dealerIndex + playerCount) % playerCount;
    return WIND_LABELS[offset] || "";
}

/**
 * 現在の計算条件と点数管理側の選択内容に矛盾・不整合がないか検証する
 * @returns {string|null} 問題がある場合は警告メッセージ、正常なら null
 */
function validateTransferCondition() {
    const winnerSel = document.getElementById("winnerSelect");
    const loserSel = document.getElementById("loserSelect");
    if (!winnerSel || !loserSel) return "画面要素の読み込みエラーです。";

    const wIdx = Number(winnerSel.value);
    const lIdx = Number(loserSel.value);
    const isWinnerDealer = (wIdx === dealerIndex);
    const isCalcParent = (latestCalcResult.jicha === "parent");

    // 1. 自家（親/子）と和了者（親/子）の不整合チェック
    if (isCalcParent && !isWinnerDealer) {
        const dealerName = playersState[dealerIndex]?.name || "親";
        const winnerName = playersState[wIdx]?.name || "和了者";
        return `【警告】点数計算の自家は「親」ですが、点数管理の和了者（${winnerName}）は「子」になっています。（現在の親：${dealerName}）`;
    }
    if (!isCalcParent && isWinnerDealer) {
        const winnerName = playersState[wIdx]?.name || "和了者";
        return `【警告】点数計算の自家は「子」ですが、点数管理の和了者（${winnerName}）は「親」になっています。`;
    }

    // 2. ロンの場合の和了者・放銃者重複チェック
    const isTsumo = latestCalcResult.hora === "tsumo";
    if (!isTsumo && wIdx === lIdx) {
        return "【警告】和了者と放銃者には別のプレイヤーを選択してください。";
    }

    // 3. 成立しない点数（0点）のチェック
    if (isTsumo) {
        const checkPts = isCalcParent ? latestCalcResult.tsumoParentAll : latestCalcResult.tsumoParentPay;
        if (checkPts <= 0) {
            return "【警告】現在の符・飜数の組み合わせでは点数が0点となるため移動できません。";
        }
    } else {
        if (latestCalcResult.ronTotal <= 0) {
            return "【警告】現在の符・飜数の組み合わせでは点数が0点となるため移動できません。";
        }
    }

    return null;
}

function updateTransferPreview() {
    const winnerSel = document.getElementById("winnerSelect");
    const loserSel = document.getElementById("loserSelect");
    const loserWrap = document.getElementById("loserFieldWrap");
    const previewEl = document.getElementById("transferPreviewText");
    const ruleBadge = document.getElementById("transferRuleBadge");

    if (!winnerSel || !loserSel || !previewEl) return;

    if (ruleBadge) {
        ruleBadge.textContent = `${playerCount}人麻雀`;
    }

    const isTsumo = latestCalcResult.hora === "tsumo";
    if (loserWrap) {
        loserWrap.style.display = isTsumo ? "none" : "flex";
    }

    const warningMsg = validateTransferCondition();
    if (warningMsg) {
        previewEl.classList.add("isWarning");
        previewEl.textContent = warningMsg;
        return;
    }

    previewEl.classList.remove("isWarning");
    const winnerIdx = Number(winnerSel.value);
    const winnerName = playersState[winnerIdx]?.name || "";

    if (isTsumo) {
        if (latestCalcResult.jicha === "parent") {
            const pay = latestCalcResult.tsumoParentAll;
            const gain = pay * (playerCount - 1);
            previewEl.textContent = `【親ツモ】${winnerName} が +${formatNumber(gain)}点（他家それぞれ -${formatNumber(pay)}点）`;
        } else {
            const cPay = latestCalcResult.tsumoChildPay;
            const pPay = latestCalcResult.tsumoParentPay;
            const gain = playerCount === 4 ? (cPay * 2 + pPay) : (cPay + pPay);
            previewEl.textContent = `【子ツモ】${winnerName} が +${formatNumber(gain)}点（親 -${formatNumber(pPay)}点 / 子 -${formatNumber(cPay)}点）`;
        }
    } else {
        const loserIdx = Number(loserSel.value);
        const loserName = playersState[loserIdx]?.name || "";
        const ronPts = latestCalcResult.ronTotal;
        previewEl.textContent = `【ロン】${loserName}（-${formatNumber(ronPts)}点） → ${winnerName}（+${formatNumber(ronPts)}点）`;
    }
}

function renderScoreManager() {
    const container = document.getElementById("playerListContainer");
    const winnerSel = document.getElementById("winnerSelect");
    const loserSel = document.getElementById("loserSelect");
    const add4Wrap = document.getElementById("addPlayer4Wrap");

    if (!container || !winnerSel || !loserSel) return;

    // 選択状態を保持
    const prevWinner = Math.min(Number(winnerSel.value || 0), playerCount - 1);
    let prevLoser = Math.min(Number(loserSel.value || 1), playerCount - 1);
    if (prevLoser === prevWinner) {
        prevLoser = (prevWinner + 1) % playerCount;
    }

    winnerSel.innerHTML = "";
    loserSel.innerHTML = "";
    container.innerHTML = "";

    for (let i = 0; i < playerCount; i++) {
        const p = playersState[i];
        const wind = getPlayerWind(i);
        const isDealer = i === dealerIndex;
        const isStartingDealer = i === 0;
        const roleLabel = isDealer ? "親" : "子";

        // セレクトボックス用オプション（親/子も明記）
        const optW = document.createElement("option");
        optW.value = i;
        optW.textContent = `[${wind}/${roleLabel}] ${p.name}`;
        winnerSel.appendChild(optW);

        const optL = document.createElement("option");
        optL.value = i;
        optL.textContent = `[${wind}/${roleLabel}] ${p.name}`;
        loserSel.appendChild(optL);

        // プレイヤーカード生成
        const row = document.createElement("div");
        row.className = `playerRowCard ${isDealer ? "isDealer" : ""}`;

        const header = document.createElement("div");
        header.className = "playerRowHeader";

        const leftInfo = document.createElement("div");
        leftInfo.className = "playerIdentity";

        const windBadge = document.createElement("span");
        windBadge.className = `windBadge ${isDealer ? "dealer" : ""}`;
        windBadge.textContent = wind;

        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.className = "playerNameInput";
        nameInput.value = p.name;
        nameInput.setAttribute("aria-label", `プレイヤー${i + 1}の名前`);
        nameInput.addEventListener("change", () => {
            p.name = nameInput.value.trim() || `プレイヤー${i + 1}`;
            renderScoreManager();
            renderTransferHistory();
        });

        leftInfo.append(windBadge, nameInput);

        if (isStartingDealer) {
            const chichaTag = document.createElement("span");
            chichaTag.className = "chichaTag";
            chichaTag.textContent = "起家";
            leftInfo.appendChild(chichaTag);
        }

        header.appendChild(leftInfo);

        // 4人目の場合のみ「-」ボタンを表示して3人麻雀へ変更可能にする
        if (i === 3 && playerCount === 4) {
            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "removePlayer4Btn";
            removeBtn.textContent = "−";
            removeBtn.title = "4人目を外して3人麻雀にする";
            removeBtn.addEventListener("click", () => {
                playerCount = 3;
                if (dealerIndex >= 3) dealerIndex = 0;
                renderScoreManager();
            });
            header.appendChild(removeBtn);
        }

        // 点数直接編集＆臨時調整ボタン行
        const scoreControlRow = document.createElement("div");
        scoreControlRow.className = "playerScoreControls";

        const minus1000 = createAdjustBtn("-1000", () => adjustPlayerScore(i, -1000));
        const minus100 = createAdjustBtn("-100", () => adjustPlayerScore(i, -100));

        const scoreInput = document.createElement("input");
        scoreInput.type = "number";
        scoreInput.step = "100";
        scoreInput.className = "playerScoreInput";
        scoreInput.value = p.score;
        scoreInput.setAttribute("aria-label", `${p.name}の所持点数`);
        scoreInput.addEventListener("change", () => {
            const val = parseInt(scoreInput.value, 10);
            p.score = Number.isNaN(val) ? 0 : val;
            scoreInput.value = p.score;
        });

        const plus100 = createAdjustBtn("+100", () => adjustPlayerScore(i, 100));
        const plus1000 = createAdjustBtn("+1000", () => adjustPlayerScore(i, 1000));

        scoreControlRow.append(minus1000, minus100, scoreInput, plus100, plus1000);
        row.append(header, scoreControlRow);
        container.appendChild(row);
    }

    winnerSel.value = prevWinner;
    loserSel.value = prevLoser;

    if (add4Wrap) {
        add4Wrap.style.display = playerCount === 3 ? "block" : "none";
    }

    updateTransferPreview();
}

function createAdjustBtn(label, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scoreAdjBtn";
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
}

function adjustPlayerScore(idx, delta) {
    playersState[idx].score += delta;
    renderScoreManager();
}

// ============================================================
// 5. 点数移動履歴の描画と個別無効化（取り消し・再有効化）
// ============================================================
function renderTransferHistory() {
    const container = document.getElementById("transferHistoryContainer");
    if (!container) return;

    if (transferHistory.length === 0) {
        container.innerHTML = '<div class="emptyHistoryMsg">まだ点数移動の履歴はありません。</div>';
        return;
    }

    container.innerHTML = "";

    // 新しい履歴が上に来るように表示
    const reversed = [...transferHistory].reverse();
    reversed.forEach(entry => {
        const card = document.createElement("div");
        card.className = `historyItemCard ${entry.voided ? "voided" : ""}`;

        const infoDiv = document.createElement("div");
        infoDiv.className = "historyInfo";

        const metaDiv = document.createElement("div");
        metaDiv.className = "historyMeta";
        metaDiv.textContent = `#${entry.id} (${entry.timestamp})`;
        if (entry.voided) {
            const badge = document.createElement("span");
            badge.className = "voidBadge";
            badge.textContent = "無効化済";
            metaDiv.appendChild(badge);
        }

        const summaryDiv = document.createElement("div");
        summaryDiv.className = "historySummary";
        summaryDiv.textContent = entry.summary;

        // 各プレイヤーの増減内訳を生成
        const deltaParts = [];
        for (let i = 0; i < 4; i++) {
            const d = entry.deltas[i] || 0;
            if (d !== 0) {
                const sign = d > 0 ? "+" : "";
                deltaParts.push(`${playersState[i].name}: ${sign}${formatNumber(d)}`);
            }
        }
        const deltasDiv = document.createElement("div");
        deltasDiv.className = "historyDeltas";
        deltasDiv.textContent = deltaParts.join(" / ");

        infoDiv.append(metaDiv, summaryDiv, deltasDiv);

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = `historyToggleBtn ${entry.voided ? "isVoided" : ""}`;
        toggleBtn.textContent = entry.voided ? "再有効化" : "無効化";
        toggleBtn.addEventListener("click", () => {
            toggleHistoryEntryVoid(entry.id);
        });

        card.append(infoDiv, toggleBtn);
        container.appendChild(card);
    });
}

function toggleHistoryEntryVoid(entryId) {
    const entry = transferHistory.find(item => item.id === entryId);
    if (!entry) return;

    if (!entry.voided) {
        // 無効化：記録されていた増減を逆算して差し引く
        for (let i = 0; i < 4; i++) {
            playersState[i].score -= (entry.deltas[i] || 0);
        }
        entry.voided = true;
    } else {
        // 再有効化：記録されていた増減を再度適用する
        for (let i = 0; i < 4; i++) {
            playersState[i].score += (entry.deltas[i] || 0);
        }
        entry.voided = false;
    }

    renderScoreManager();
    renderTransferHistory();
}

// ============================================================
// 独自ポップアップ制御（Promiseベース）
// ============================================================
function showCustomDialog({
    title = "確認",
    message = "",
    detailHtml = "",
    confirmText = "OK",
    cancelText = "キャンセル",
    showCancel = true,
    isWarning = false
}) {
    return new Promise((resolve) => {
        const overlay = document.getElementById("customDialogOverlay");
        const header = document.getElementById("customDialogHeader");
        const titleEl = document.getElementById("customDialogTitle");
        const msgEl = document.getElementById("customDialogMessage");
        const detailEl = document.getElementById("customDialogDetail");
        const cancelBtn = document.getElementById("customDialogCancelBtn");
        const confirmBtn = document.getElementById("customDialogConfirmBtn");

        if (!overlay) {
            resolve(showCancel ? window.confirm(message) : (window.alert(message), true));
            return;
        }

        titleEl.textContent = title;
        msgEl.textContent = message;
        detailEl.innerHTML = detailHtml;

        header.classList.toggle("isWarning", isWarning);
        confirmBtn.classList.toggle("isWarning", isWarning);

        confirmBtn.textContent = confirmText;
        cancelBtn.textContent = cancelText;
        cancelBtn.style.display = showCancel ? "block" : "none";

        const cleanup = (result) => {
            overlay.classList.remove("active");
            overlay.setAttribute("aria-hidden", "true");
            confirmBtn.removeEventListener("click", onConfirm);
            cancelBtn.removeEventListener("click", onCancel);
            overlay.removeEventListener("click", onBackdropClick);
            resolve(result);
        };

        const onConfirm = () => cleanup(true);
        const onCancel = () => cleanup(false);
        const onBackdropClick = (e) => {
            if (e.target === overlay) {
                cleanup(false);
            }
        };

        confirmBtn.addEventListener("click", onConfirm);
        cancelBtn.addEventListener("click", onCancel);
        overlay.addEventListener("click", onBackdropClick);

        overlay.classList.add("active");
        overlay.setAttribute("aria-hidden", "false");
    });
}

// 点数移動ボタン＆各種管理ボタンのイベント登録
(function setupScoreManagerEvents() {
    const winnerSel = document.getElementById("winnerSelect");
    const loserSel = document.getElementById("loserSelect");
    const applyBtn = document.getElementById("applyTransferBtn");
    const rotateBtn = document.getElementById("rotateDealerBtn");
    const resetScoresBtn = document.getElementById("resetScoresBtn");
    const addPlayer4Btn = document.getElementById("addPlayer4Btn");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");

    if (winnerSel) {
        winnerSel.addEventListener("change", updateTransferPreview);
    }

    if (loserSel) {
        loserSel.addEventListener("change", updateTransferPreview);
    }

    if (applyBtn) {
        applyBtn.addEventListener("click", async () => {
            // 1. 不整合・エラーチェック
            const warningMsg = validateTransferCondition();
            if (warningMsg) {
                await showCustomDialog({
                    title: "入力内容の確認",
                    message: warningMsg.replace(/^【警告】/, ""),
                    confirmText: "閉じる",
                    showCancel: false,
                    isWarning: true
                });
                return;
            }

            const wIdx = Number(winnerSel.value);
            const wasWinnerDealer = (wIdx === dealerIndex);
            const isTsumo = latestCalcResult.hora === "tsumo";
            const deltas = [0, 0, 0, 0];
            let summaryText = "";

            if (isTsumo) {
                if (latestCalcResult.jicha === "parent") {
                    const pay = latestCalcResult.tsumoParentAll;
                    const totalGain = pay * (playerCount - 1);
                    for (let i = 0; i < playerCount; i++) {
                        deltas[i] = (i === wIdx) ? totalGain : -pay;
                    }
                    summaryText = `【親ツモ】${playersState[wIdx].name} +${formatNumber(totalGain)}点（${latestCalcResult.label}）`;
                } else {
                    const cPay = latestCalcResult.tsumoChildPay;
                    const pPay = latestCalcResult.tsumoParentPay;
                    let totalGain = 0;
                    for (let i = 0; i < playerCount; i++) {
                        if (i === wIdx) continue;
                        const payment = (i === dealerIndex) ? pPay : cPay;
                        deltas[i] = -payment;
                        totalGain += payment;
                    }
                    deltas[wIdx] = totalGain;
                    summaryText = `【子ツモ】${playersState[wIdx].name} +${formatNumber(totalGain)}点（${latestCalcResult.label}）`;
                }
            } else {
                const lIdx = Number(loserSel.value);
                const ronPts = latestCalcResult.ronTotal;
                deltas[wIdx] = ronPts;
                deltas[lIdx] = -ronPts;
                const roleTag = latestCalcResult.jicha === "parent" ? "親ロン" : "子ロン";
                summaryText = `【${roleTag}】${playersState[lIdx].name} → ${playersState[wIdx].name} ${formatNumber(ronPts)}点（${latestCalcResult.label}）`;
            }

            // 2. 点数移動前の独自確認ポップアップ表示
            let detailRowsHtml = "";
            for (let i = 0; i < playerCount; i++) {
                const d = deltas[i];
                if (d === 0) continue;
                const beforeScore = playersState[i].score;
                const afterScore = beforeScore + d;
                const sign = d > 0 ? "+" : "";
                const cls = d > 0 ? "detailDeltaPlus" : "detailDeltaMinus";
                detailRowsHtml += `
                    <div class="detailRow">
                        <span>${playersState[i].name}</span>
                        <span>${formatNumber(beforeScore)} → ${formatNumber(afterScore)} (<span class="${cls}">${sign}${formatNumber(d)}</span>)</span>
                    </div>
                `;
            }

            const confirmed = await showCustomDialog({
                title: "点数移動の確認",
                message: `以下の内容で点数を移動しますか？\n${summaryText}`,
                detailHtml: detailRowsHtml,
                confirmText: "移動を実行",
                cancelText: "キャンセル",
                showCancel: true
            });

            if (!confirmed) return;

            // 3. 点数を反映・履歴に記録
            for (let i = 0; i < 4; i++) {
                playersState[i].score += deltas[i];
            }

            transferHistory.push({
                id: historySeq++,
                timestamp: getCurrentTimeStr(),
                summary: summaryText,
                deltas,
                voided: false
            });

            renderScoreManager();
            renderTransferHistory();

            // 4. 子が和了した場合、独自ポップアップで親交代を確認
            if (!wasWinnerDealer) {
                const nextDealerIdx = (dealerIndex + 1) % playerCount;
                const nextDealerName = playersState[nextDealerIdx]?.name || "";
                const shouldRotate = await showCustomDialog({
                    title: "親交代の確認",
                    message: `子が和了しました。親交代を行いますか？\n（次の親：${nextDealerName}）`,
                    confirmText: "はい（親交代）",
                    cancelText: "いいえ",
                    showCancel: true
                });

                if (shouldRotate) {
                    dealerIndex = nextDealerIdx;
                    renderScoreManager();
                }
            }
        });
    }

    if (rotateBtn) {
        rotateBtn.addEventListener("click", () => {
            dealerIndex = (dealerIndex + 1) % playerCount;
            renderScoreManager();
        });
    }

    if (resetScoresBtn) {
        resetScoresBtn.addEventListener("click", async () => {
            const ok = await showCustomDialog({
                title: "原点戻しの確認",
                message: "全員の所持点数を原点に戻し、起家を親にリセットしますか？",
                confirmText: "原点に戻す",
                cancelText: "キャンセル",
                showCancel: true
            });
            if (!ok) return;

            const initialScore = playerCount === 3 ? 35000 : 25000;
            for (let i = 0; i < 4; i++) {
                playersState[i].score = initialScore;
            }
            dealerIndex = 0;
            renderScoreManager();
        });
    }

    if (addPlayer4Btn) {
        addPlayer4Btn.addEventListener("click", () => {
            playerCount = 4;
            renderScoreManager();
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", async () => {
            if (transferHistory.length === 0) return;
            const ok = await showCustomDialog({
                title: "履歴消去の確認",
                message: "記録されている点数移動履歴をすべて消去しますか？\n（※現在の所持点数は維持されます）",
                confirmText: "消去する",
                cancelText: "キャンセル",
                showCancel: true,
                isWarning: true
            });
            if (ok) {
                transferHistory = [];
                historySeq = 1;
                renderTransferHistory();
            }
        });
    }
})();

// 入力変更時にリアルタイム計算
document.querySelectorAll('#inputWrap input, #inputWrap select').forEach(el => {
    el.addEventListener("change", () => {
        updateMentsuLimits();
        calculateScore();
    });
});

// 初期表示時に一度計算を実行
window.addEventListener("DOMContentLoaded", () => {
    updateMentsuLimits();
    calculateScore();
    renderScoreManager();
    renderTransferHistory();
});
