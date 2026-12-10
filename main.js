function formatNumber(num) {
    return num.toLocaleString("ja-JP");
}

function updateMentsuLimits() {
    const selects = Array.from(document.querySelectorAll(".mentsu"));
    const total = selects.reduce((sum, sel) => sum + parseInt(sel.value, 10), 0);

    const badge = document.getElementById("mentsuCountBadge");
    if (badge) {
        badge.textContent = `選択中: ${total} / 4`;
    }

    // 合計4面子を超えないように各selectのoptionを制御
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

    // 点数取得
    const score = getScore(jicha, han, resultPoint, hora);

    document.getElementById("resultFu").textContent = `${point}符 → ${resultPoint}符（${han}飜）`;

    const resultScoreT = document.getElementById("resultScoreT");

    if (hora === "tsumo") {
        if (jicha === "parent") {
            const childPay = score[3] * 100;
            const total4 = childPay * 3; // 四人麻雀
            const total3 = childPay * 2; // 三人麻雀（ツモ損）

            document.getElementById("resultScore0").textContent = `子: ${formatNumber(childPay)}点オール`;
            document.getElementById("resultScore1").textContent = "";
            resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
        } else {
            const childPay = score[0] * 100;
            const parentPay = score[1] * 100;
            const total4 = childPay * 2 + parentPay; // 四人麻雀
            const total3 = childPay + parentPay;     // 三人麻雀（ツモ損）

            document.getElementById("resultScore0").textContent = `子: ${formatNumber(childPay)}点`;
            document.getElementById("resultScore1").textContent = `親: ${formatNumber(parentPay)}点`;
            resultScoreT.innerHTML = `<span class="playerBadge p4">④</span>${formatNumber(total4)}点 <span class="scoreSlash">/</span> <span class="playerBadge p3">③</span>${formatNumber(total3)}点`;
        }
    } else {
        const totalScore = (jicha === "parent" ? score[4] : score[2]) * 100;
        document.getElementById("resultScore0").textContent = "";
        document.getElementById("resultScore1").textContent = "";
        resultScoreT.textContent = `${formatNumber(totalScore)}点`;
    }

    document.getElementById("resultJudge").textContent = score[5];
}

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
});
