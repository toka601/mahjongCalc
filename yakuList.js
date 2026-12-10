// ============================================================
// 1. タグ定義（triState: true で OFF → 緑 → 赤 → OFF の3段階トグル）
// ============================================================
const YAKU_TAGS = [
    { id: "normal",   label: "通常",     defaultState: 1, triState: false },
    { id: "local",    label: "ローカル", defaultState: 0, triState: false },
    { id: "kekketsu", label: "赤血の戦", defaultState: 0, triState: true }
];

// ============================================================
// 2. 牌画パーサー（短縮記法 → haiga-m/*.gif のHTML変換）
// ============================================================
function renderHaiExample(code) {
    if (!code) return "";

    const staticMap = {
        "ton": "ji1-ton.gif",
        "nan": "ji2-nan.gif",
        "sha": "ji3-sha.gif",
        "pei": "ji4-pei.gif",
        "haku": "ji5-haku.gif",
        "hatsu": "ji6-hatsu.gif",
        "chun": "ji7-chun.gif",
        "m5a": "man-aka5.gif",
        "p5a": "pin-aka5.gif",
        "s5a": "sou-aka5.gif",
        "ura": "ura.gif"
    };

    // 個別の単語テキスト定義（自由に組み合わせ可能）
    const wordMap = {
        "w-tsumo":    "ツモ",
        "w-ron":      "ロン",
        "w-riichi":   "リーチ",
        "w-driichi":  "ダブリー",
        "w-priichi":  "プンリー",
        "w-ippatsu":  "イッパツ",
        "w-haitei":   "ハイテイ",
        "w-houtei":   "ホウテイ",
        "w-kakan":    "カカン",
        "w-rinshan":  "リンシャン",
        "w-sengen":   "センゲン",
        "w-ryukyoku": "リュウキョク"
    };

    // 独立したラベル表示にするワード
    const labelWordMap = {
        "w-dora":  "ドラ",
        "w-udora": "裏ドラ",
        "w-pei":   "北抜き",
        "w-jnan":  "自風: 南",
        "w-bton":  "場風: 東"
    };

    const lines = code.split("|");
    return lines.map(line => {
        const tokens = line.trim().split(/\s+/);
        const elems = [];
        let wordStack = [];

        // 溜まったワードを1段・2段・3段のHTMLに確定させる関数
        const flushWordStack = () => {
            if (wordStack.length === 0) return;
            if (wordStack.length === 1) {
                elems.push(`<span class="haiText">${wordStack[0]}</span>`);
            } else {
                const lineCls = wordStack.length === 2 ? "twoLine" : "threeLine";
                const spans = wordStack.map(w => `<span>${w}</span>`).join("");
                elems.push(`<span class="haiText ${lineCls}">${spans}</span>`);
            }
            wordStack = [];
        };

        tokens.forEach(token => {
            if (!token) return;

            // 組み合わせ対象のワードならスタックに追加して次へ
            if (wordMap[token]) {
                wordStack.push(wordMap[token]);
                return;
            }

            // ワード以外のトークンが来たら、それまで溜まったワードを確定出力
            flushWordStack();

            // 独立ラベル（ドラ・裏ドラ）
            if (labelWordMap[token]) {
                elems.push(`<span class="haiText labelTag">${labelWordMap[token]}</span>`);
                return;
            }

            // 10pxスペース
            if (token === "sp") {
                elems.push('<span class="haiSpacer"></span>');
                return;
            }

            let isYoko = false;
            let raw = token;

            if (raw.startsWith("y-")) {
                isYoko = true;
                raw = raw.slice(2);
            }

            let fileName = "";
            if (staticMap[raw]) {
                fileName = staticMap[raw];
            } else if (/^m[1-9]$/.test(raw)) {
                fileName = `man${raw[1]}.gif`;
            } else if (/^p[1-9]$/.test(raw)) {
                fileName = `pin${raw[1]}.gif`;
            } else if (/^s[1-9]$/.test(raw)) {
                fileName = `sou${raw[1]}.gif`;
            } else {
                elems.push(`<span class="haiText">${token}</span>`);
                return;
            }

            if (isYoko && fileName !== "ura.gif") {
                fileName = "yoko-" + fileName;
            }

            const cls = isYoko ? "haiTile yoko" : "haiTile";
            elems.push(`<img src="haiga-m/${fileName}" alt="${token}" class="${cls}" loading="lazy">`);
        });

        // 行末に残ったワードを確定出力
        flushWordStack();

        return `<div class="haiRow">${elems.join("")}</div>`;
    }).join("");
}

// ============================================================
// 3. 通常・ローカル・追加用役データ一覧
// 配列インデックス: [0:一飜, 1:二飜, 2:三飜, 3:四飜, 4:五飜, 5:六飜, 6:満貫, 7:役満, 8:ダブル役満]
// ============================================================
const yakuList = [
    // [0] 一飜
    [
        [["normal"], 0, "立直(ﾘｰﾁ)",
            "【門前のみ】立直宣言をすることで得られる役。宣言後は和了牌以外は必ずツモ切りしなければならない。\n宣言可能な条件は4つ。\n・門前である。\n・聴牌している。\n・持ち点が1000点以上ある。\n・一巡分以上の牌山がある。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-riichi"],
        [["normal"], 0, "一発(ｲｯﾊﾟﾂ)",
            "【門前・立直時のみ】立直宣言後、一巡以内(次のツモ番を終えるまで)に和了すること。\nそれまでに誰かから鳴きが発生すると不成立になる。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-riichi w-ippatsu"],
        [["normal"], 0, "門前清自摸和(ﾒﾝｾﾞﾝﾁﾝﾂﾓﾎｰ)",
            "【門前のみ】門前でツモ和了すること。\n副露が暗槓のみの場合、自身の牌だけで成立していることから、門前扱いになる。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-tsumo"],
        [["normal"], 0, "海底摸月(ﾊｲﾃｲﾓｰﾕｴ)",
            "その局の最後の牌でツモ和了した場合に成立。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-haitei w-tsumo"],
        [["normal"], 0, "嶺上開花(ﾘﾝｼｬﾝｶｲﾎｰ)",
            "嶺上牌(カンか抜きで獲得した牌)で和了すること。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 hatsu sp ura m6 m6 ura sp hatsu w-rinshan w-tsumo"],
        [["normal"], 0, "河底撈魚(ﾎｳﾃｲﾗｵﾕｲ)",
            "その局の最後の捨て牌でロン和了した場合に成立。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-houtei w-ron"],
        [["normal"], 0, "槍槓(ﾁｬﾝｶﾝ)",
            "他家が加槓した牌が待ち牌の場合、または、国士無双聴牌時に他家が待ち牌を暗槓した場合に成立する。「搶槓」とも書く。\n前提として出上がりなので、以下の場合振り聴扱いで成立しなくなる。\n・他家が加槓するつもりの明刻が、自身の捨て牌に対して鳴いた刻子である場合。\n・立直後、待ち牌を他家Aが捨て、自身がロンせずに他家Bがポンし、そのまま見送った場合。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-kakan w-ron"],
        [["local"], 0, "燕返し(ﾂﾊﾞﾒｶﾞｴｼ)",
            "【ローカル役】他家の立直宣言牌をロンした場合成立。出上がりなので、振り聴だと不成立。\n注意点: 立直宣言牌にロン以外の鳴きをした場合の立直者の次の捨て牌は横置きだが立直宣言牌ではない。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-sengen w-ron"],
        [["local"], 0, "槓振り(ｶﾝﾌﾞﾘ)",
            "【ローカル役】他家のカン直後の捨て牌でロンした場合成立。出上がりなので、振り聴だと不成立。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-ron"],
        [["normal"], 1, "断幺九(ﾀﾝﾔｵ)",
            "幺九牌を含まない、中張牌のみの和了形であること",
            "m2 m3 m4 m5 m5 m7 m8 p3 p3 p3 s2 s3 s4 sp m6"],
        [["normal"], 2, "役牌:自風牌(ﾔｸﾊｲ: ｼﾞｶｾﾞﾊｲ)",
            "自風牌の刻子、または槓子があること。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 nan nan nan sp m6 | w-jnan"],
        [["normal"], 2, "役牌:場風牌(ﾔｸﾊｲ: ﾊﾞｶｾﾞﾊｲ)",
            "場風牌の刻子、または槓子があること。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 ton ton ton sp m6 | w-bton"],
        [["normal"], 2, "役牌:三元牌(ﾔｸﾊｲ: ｻﾝｹﾞﾝﾊﾟｲ)",
            "三元牌の刻子、または槓子があること。三元牌1種類につき一つ成立する。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 haku haku haku sp m6"],
        [["normal"], 1, "平和(ﾋﾟﾝﾌ)",
            "【門前のみ】和了形が全て順子で雀頭が役牌でない場合成立する。ただし、両面待ちに限る。",
            "m1 m2 m3 m5 m6 m7 p2 p3 p4 p9 p9 s6 s7 sp s8"],
        [["local"], 0, "十二落抬(ｼｰｱﾙﾗｵﾀｲ)",
            "【ローカル役】4面子を全て鳴き、単騎待ちをした場合成立。暗槓では成立しない。",
            "sha sp y-m2 m3 m4 sp y-p3 p3 p3 sp y-s1 s2 s3 sp y-m6 m7 m8 sp sha"],
        [["local"], 1, "五心通貫(ｳｰｼﾝﾂｳｶﾝ)",
            "【ローカル役】一気通貫を5の牌で嵌張待ちする場合成立。一気通貫と重複する",
            "m1 m2 m3 m4 m6 m7 m8 m9 p3 p3 p3 hatsu hatsu sp m5"],
        [["normal"], 2, "一盃口(ｲｰﾍﾟｰｺｰ)",
            "【門前のみ】同じ数、同じ種類の順子のペアが1組あること。",
            "m2 m2 m3 m3 m4 m4 p3 p3 p3 s1 s2 s3 hatsu sp hatsu"],
        [["normal"], 0, "ドラ(ﾄﾞﾗ)",
            "【無役】ドラ表示牌の次位牌一つが一飜になる。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 hatsu hatsu hatsu sp m6 | w-dora m1"],
        [["normal"], 0, "裏ドラ(ｳﾗﾄﾞﾗ)",
            "【無役】立直をして和了した場合、裏ドラ表示牌の次位牌一つが一飜になる。\n裏ドラ表示牌はドラ表示牌の下に積まれた牌のこと。めくられたドラ表示牌の分の裏ドラ表示牌を参照できる。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 hatsu hatsu hatsu sp m6 | w-udora p2"],
        [["normal"], 0, "赤ドラ(ｱｶﾄﾞﾗ)",
            "【無役】赤伍萬、赤五筒、赤五索の個数分が飜になる。",
            "m2 m3 m4 m6 p4 p5a p6 s1 s2 s3 hatsu hatsu hatsu sp m6"],
        [["normal"], 0, "抜きドラ(ﾇｷﾄﾞﾗ / ﾍﾟｰ)",
            "【無役】三麻の「北抜き」をした回数分を飜にする。",
            "m2 m3 m4 m6 p3 p3 p3 s1 s2 s3 hatsu hatsu hatsu sp m6 | w-pei"],
        // 赤血の戦（追加表示用）
        [["kekketsu"], 1, "無番和(ｳｰﾌｧﾝﾎｰ)",
            "【赤血の戦】他の役が一切つかない和了形（4面子1雀頭）で和了した場合に成立する。",
            "m2 m3 m4 m5 m5 m7 m8 p3 p3 p3 s1 s2 s3 sp m6"],
        [["kekketsu"], 0, "嶺上放銃(ﾘﾝｼｬﾝﾎｳｼﾞｭｳ)",
            "【赤血の戦】他家がカンをした直後の打牌（または加槓）をロン和了した場合に成立。",
            "m2 m3 m4 m5 m5 m7 m8 p3 p3 p3 s1 s2 s3 sp m6 w-ron"],
        [["kekketsu"], 2, "根(ﾙｰﾄ)",
            "【赤血の戦】同じ牌を4枚手牌に持っている（暗刻＋1枚、または槓子）ごとに1飜加算される。",
            "m2 m2 m2 m2 m3 m4 m8 p3 p3 p3 s1 s2 s3 sp m8"]
    ],

    // [1] 二飜
    [
        [["normal"], 0, "ダブル立直(ﾀﾞﾌﾞﾙﾘｰﾁ)",
            "【門前・立直時のみ】第一ツモ、または配牌の時点で聴牌していて立直宣言した場合成立する役。\nそれまでに他家が鳴きが発生すると不成立になる。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-driichi"],
        [["local"], 0, "オープン立直(ｵｰﾌﾟﾝﾘｰﾁ / ﾌﾟﾝﾘｰ)",
            "【ローカル役】【門前のみ】立直宣言時、手牌を他家に公開する役。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-priichi w-tsumo"],
        [["local"], 0, "連開花(ﾚﾝｶｲﾎｰ)",
            "【ローカル役】2回以上連続でカンし、その嶺上牌で和了した場合の嶺上開花の上位役。",
            "m2 m3 m4 p3 p4 p5 hatsu sp ura m6 m6 ura sp ura s9 s9 ura sp hatsu w-rinshan w-rinshan"],
        [["normal"], 2, "一気通貫(ｲｯｷﾂｳｶﾝ / ｲｯﾂｰ)",
            "【食い下がり一飜】同じ種類の1~3, 4~6, 7~9の順子が一つずつあること。",
            "m1 m2 m3 m4 m5 m6 m7 m8 m9 p3 p3 p3 hatsu sp hatsu"],
        [["local"], 2, "三色通貫(ｻﾝｼｮｸﾂｰｶﾝ)",
            "【ローカル役】【食い下がり一飜】色Aの1~3, 色Bの4~6, 色Cの7~9を揃える。",
            "m1 m2 m3 m6 m6 p4 p5 p6 s7 s8 s9 hatsu hatsu sp m6"],
        [["normal"], 2, "三色同順(ｻﾝｼｮｸﾄﾞｳｼﾞｭﾝ)",
            "【食い下がり一飜】萬子, 筒子, 索子で同じ数字の並びの順子を成立させること。",
            "m2 m3 m4 m6 m6 p2 p3 p4 s2 s3 s4 hatsu hatsu sp m6"],
        [["normal"], 2, "三色同刻(ｻﾝｼｮｸﾄﾞｳｺｰ)",
            "萬子, 筒子, 索子のそれぞれで同じ数字の刻子を、成立させること。\n三色同順と違い、食い下がらない。",
            "m2 m3 m4 m5 m5 m5 s5 s5 s5 hatsu sp y-p5 p5 p5 sp hatsu"],
        [["local"], 2, "三色連刻(ｻﾝｼｮｸﾚﾝｺｰ)",
            "【ローカル役】数牌3種の刻子があり、その数が連続する3つだと成立。対々和や三暗刻との重複がある。",
            "m3 m3 m3 p4 p4 p4 s1 s2 s3 hatsu sp y-s5 s5 s5 sp hatsu"],
        [["local"], 2, "三連刻(ｻﾝﾚﾝｺｰ)",
            "【ローカル役】連続する3つの刻子を作る。",
            "m5 m5 m5 p2 p3 p4 hatsu sp y-m6 m6 m6 sp y-m4 m4 m4 sp hatsu"],
        [["local"], 2, "三風刻(ｻﾝﾌﾟｰｺｰ)",
            "【ローカル役】風牌3種の刻子、または槓子を作る。",
            "ton ton ton nan nan nan m2 m3 m4 p5 sp y-sha sha sha sp p5"],
        [["local"], 2, "客風三刻(ｵﾀｶｾﾞｻﾝｺｰ/ｺｰﾌｫﾝｻﾝｺｰ)",
            "【ローカル役】【or3飜】客風牌3種の刻子、または槓子を作る。",
            "nan nan nan pei pei pei m2 m3 m4 p5 sp y-sha sha sha sp p5"],
        [["normal"], 1, "対々和(ﾄｲﾄｲﾎｰ)",
            "4面子1雀頭で、面子が刻子か槓子のみの場合成立。",
            "m6 m6 p5 p5 p5 hatsu hatsu sp y-m2 m2 m2 sp y-s3 s3 s3 sp m6"],
        [["normal"], 2, "三暗刻(ｻﾝｱﾝｺｰ)",
            "3つの暗刻を作って和了した場合に成立する。",
            "m2 m2 m2 m6 m7 p5 p5 p5 s3 s3 s3 hatsu hatsu sp m8"],
        [["normal"], 2, "三槓子(ｻﾝｶﾝﾂ)",
            "3つの槓子を作って和了した場合に成立する。",
            "p3 p4 p5 hatsu sp ura m2 m2 ura sp ura s3 s3 ura sp y-m8 m8 m8 m8 sp hatsu"],
        [["normal"], 2, "小三元(ｼｮｳｻﾝｹﾞﾝ)",
            "2種類の三元牌を刻子、または槓子にし、残った1種類の三元牌を雀頭にする。",
            "m2 m3 m4 p5 p6 p7 haku haku haku hatsu hatsu hatsu chun sp chun"],
        [["normal"], 1, "七対子(ﾁｰﾄｲﾂ)",
            "【門前のみ】対子を7種類作ると成立する。基本的に同じ牌4枚を2種類の対子とはカウントしない。",
            "m2 m2 m6 m6 p3 p3 p7 p7 s1 s1 s5 s5 hatsu sp hatsu"],
        [["normal"], 1, "混全帯幺九(ﾎﾝﾁｬﾝﾀｲﾔｵﾁｭｳ / ﾁｬﾝﾀ)",
            "【食い下がり一飜】4面子1雀頭の全てに幺九牌が含まれている場合成立。",
            "m1 m1 m1 m7 m8 m9 p1 p2 p3 s1 s2 s3 hatsu sp hatsu"],
        [["normal"], 1, "混老頭(ﾎﾝﾛｰﾄｰ)",
            "4面子1雀頭の全てが幺九牌のみの構成の場合成立。",
            "m1 m1 m1 m9 m9 m9 p1 p1 p1 s9 s9 s9 hatsu sp hatsu"],
        [["local"], 1, "五門斉(ｳｰﾒﾝﾁｰ)",
            "【ローカル役】萬子, 筒子, 索子, 風牌, 三元牌の5種類を全て使用する。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 sha sha sha hatsu sp hatsu"],
        [["local"], 1, "二同刻(ﾘｬﾝﾄﾞｰｺｰ)",
            "【ローカル役】色Aの2種刻子と同じ出目の色Bの2種刻子を揃える事。雀頭は自由で、対々和と重複する。",
            "m2 m2 hatsu hatsu sp y-m7 m7 m7 sp y-p2 p2 p2 sp y-p7 p7 p7 sp m2"],
        [["local"], 1, "鏡同和(ｷｬﾝﾄﾞｰﾎｰ)",
            "【ローカル役】【門前のみ】色Aの2種刻子と同じ出目の色Bの2種刻子を揃える事。雀頭は自由で、二盃口や平和と重複する。",
            "m1 m2 m3 m6 m7 m8 p1 p2 p3 p6 p7 hatsu hatsu sp p8"]
    ],

    // [2] 三飜
    [
        [["normal"], 2, "二盃口(ﾘｬﾝﾍﾟｰｺｰ)",
            "【門前のみ】同じ数、同じ種類の順子のペアが2組あること。\n七対子と競合し、二盃口のみ成立する。\n2組が全く同じもの場合( = 同じ数、同じ種類の順子が4つある)も、二盃口は成立する。",
            "m2 m2 m3 m3 m4 m4 p5 p5 p6 p6 p7 p7 hatsu sp hatsu"],
        [["local"], 2, "清盃口(ﾁﾝﾍﾟｰｺｰ)",
            "【ローカル役】【門前のみ】同じ数、同じ種類の順子のペアが2組あり、その2組の数字が同じ場合成立。",
            "m2 m2 m3 m3 m4 m4 p2 p2 p3 p3 p4 p4 hatsu sp hatsu"],
        [["local"], 2, "一色三順(ｲｯｼｮｸｻﾝｼﾞｭﾝ)",
            "【ローカル役】【食い下がり一飜】同じ数、同じ種類の順子が3つあること。\n一盃口や二盃口、三連刻とは競合する。",
            "m2 m2 m2 m3 m3 m3 m4 m4 m4 hatsu sp y-p3 p3 p3 sp hatsu"],
        [["local"], 1, "断紅和(ﾀﾝﾌｫﾝﾎｰ)",
            "【ローカル役】【食い下がり一飜】赤色のない牌(2,4,8の筒子、2,3,4,6,8の索子、風牌、白、發)のみの和了形",
            "p2 p2 p2 p4 p4 p4 s2 s2 s2 s3 s4 sha sha sp sha"],
        [["local"], 1, "三元七対子(ｻﾝｹﾞﾝﾁｰﾄｲﾂ)",
            "【ローカル役】【門前のみ】三元牌3種が入った七対子。七対子と重複する。",
            "haku haku hatsu hatsu chun chun m2 m2 p5 p5 s3 s3 m6 sp m6"],
        [["local"], 1, "四喜七対子(ｽｰｼｰﾁｰﾄｲﾂ)",
            "【ローカル役】【門前のみ】風牌4種が入った七対子。七対子と重複する。",
            "ton ton nan nan sha sha pei pei m2 m2 p5 p5 s3 sp s3"],
        [["normal"], 1, "純全帯幺九(ｼﾞｭﾝﾁｬﾝﾀｲﾔｵﾁｭｳ / ｼﾞｭﾝﾁｬﾝ)",
            "【食い下がり一飜】4面子1雀頭の全てに老頭牌が含まれている場合成立。",
            "m1 m2 m3 m7 m8 m9 p1 p1 p1 p9 s7 s8 s9 sp p9"],
        [["normal"], 1, "混一色(ﾎﾝｲﾂ)",
            "【食い下がり一飜】萬子, 筒子, 索子のうちどれか一つと字牌のみで構成されている場合成立。",
            "m2 m3 m4 m5 m6 m7 m7 m8 m9 m9 m9 hatsu hatsu sp m6"],
        [["local"], 2, "四字刻(ｽｰﾂｰｺｰ)",
            "【ローカル役】4種の字牌の刻子、または槓子を作る。",
            "m6 m6 sha sha pei pei pei sp y-haku haku haku sp y-hatsu hatsu hatsu hatsu sp sha"],
        [["local"], 2, "風花雪月(ﾌｳｶｾﾂｹﾞﾂ)",
            "【ローカル役】【or2飜】自風牌か場風牌(風)、五筒(花)、白(雪)、一筒(月)をそれぞれ刻子か槓子にした形。",
            "m6 ton ton ton sp y-p5 p5 p5 sp y-haku haku haku sp y-p1 p1 p1 p1 sp m6"],
        [["local"], 2, "花鳥風月(ｶﾁｮｳﾌｳｹﾞﾂ)",
            "【ローカル役】【or2飜】五筒(花)、一索(鳥)、自風牌か場風牌(風)、一筒(月)をそれぞれ刻子か槓子にした形。",
            "m6 p5 p5 p5 s1 s1 s1 sp y-ton ton ton sp y-p1 p1 p1 p1 sp m6"],
        // 赤血の戦（追加表示用）
        [["kekketsu"], 1, "帯幺九(ﾀｲﾔｵﾁｭｳ)",
            "【赤血の戦】4面子1雀頭のすべてに1・9牌が含まれている場合に成立する（通常ルールの純チャンに相当）。",
            "m1 m2 m3 m7 m8 m9 p1 p2 p3 s1 s2 s3 p9 sp p9"],
        [["kekketsu"], 0, "金勾釣(ｷﾝｺｳﾃｬｵ)",
            "【赤血の戦】4面子すべてを副露（ポン・カン）し、裸単騎待ちで和了した場合に成立する。",
            "m6 sp y-m2 m2 m2 sp y-p5 p5 p5 sp y-s3 s3 s3 sp y-m8 m8 m8 sp m6"]
    ],

    // [3] 四飜
    [
        [["kekketsu"], 1, "清対(ﾁﾝﾄｲ)",
            "【赤血の戦】清一色と対々和が複合した和了形（1色の牌のみで4刻子1雀頭を作る）。",
            "m1 m1 m1 m3 m3 m3 m5 m5 m5 m7 m7 m7 m9 sp m9"],
        [["kekketsu"], 1, "将対(ｼﾞｬﾝﾄｲ)",
            "【赤血の戦】すべての面子と雀頭が2・5・8の牌のみで刻子（槓子）・対子を構成する和了形。",
            "m2 m2 m2 p5 p5 p5 p8 p8 p8 s2 s2 s2 s5 sp s5"],
        [["kekketsu"], 1, "龍七対(ﾛﾝﾁｰﾄｲ)",
            "【赤血の戦】七対子のうち、同じ牌4枚を2組の対子として使う形（通常の七対子＋根1つ）。",
            "m2 m2 m2 m2 m6 m6 p3 p3 p8 p8 s1 s1 s9 sp s9"]
    ],

    // [4] 五飜
    [
        [["kekketsu"], 1, "清七対(ﾁﾝﾁｰﾄｲ)",
            "【赤血の戦】清一色と七対子が複合した和了形（1色の牌のみで7種類の対子を作る）。",
            "p1 p1 p2 p2 p3 p3 p5 p5 p6 p6 p8 p8 p9 sp p9"],
        [["kekketsu"], 1, "清幺九(ﾁﾝﾔｵﾁｭｳ)",
            "【赤血の戦】1・9牌のみで構成された対々和（通常ルールの清老頭に相当）。",
            "m1 m1 m1 m9 m9 m9 p1 p1 p1 p9 p9 p9 s1 sp s1"],
        [["kekketsu"], 1, "清金勾釣(ﾁﾝｷﾝｺｳﾃｬｵ)",
            "【赤血の戦】清一色と金勾釣が複合した和了形（1色のみで4副露の裸単騎和了）。",
            "s4 sp y-s1 s1 s1 sp y-s3 s3 s3 sp y-s6 s6 s6 sp y-s9 s9 s9 sp s4"]
    ],

    // [5] 六飜
    [
        [["normal"], 1, "清一色(ﾁﾝｲﾂ)",
            "【食い下がり一飜】萬子, 筒子, 索子のうちどれか一つのみで構成されている場合成立。",
            "m1 m1 m1 m2 m3 m3 m4 m4 m5 m8 m8 m8 m9 sp m9"],
        [["local"], 1, "清断紅(ﾁﾝﾀﾝﾌｫﾝ)",
            "【ローカル役】【食い下がり一飜】字牌を含まない赤以外の牌8種(2,4,8の筒子、2,3,4,6,8の索子)のみの和了形。言い換えると、字牌のない断紅和。",
            "p2 p2 p2 p4 p4 p4 p8 p8 p8 s2 s3 s4 s6 sp s6"],
        [["kekketsu"], 1, "清龍七対(ﾁﾝﾛﾝﾁｰﾄｲ)",
            "【赤血の戦】清一色と龍七対が複合した和了形（1色のみで同じ牌4枚を含む七対子）。",
            "m1 m1 m1 m1 m3 m3 m4 m4 m6 m6 m7 m7 m9 sp m9"],
        [["kekketsu"], 2, "十八羅漢(ｼﾞｭｳﾊﾁﾗｶﾝ)",
            "【赤血の戦】4つの槓子と1つの雀頭（計18枚）で和了した場合に成立（通常ルールの四槓子に相当）。",
            "s5 sp ura m2 m2 ura sp ura p5 p5 ura sp y-m8 m8 m8 m8 sp y-s1 s1 s1 s1 sp s5"],
        [["kekketsu"], 1, "清十八羅漢(ﾁﾝｼﾞｭｳﾊﾁﾗｶﾝ)",
            "【赤血の戦】清一色と十八羅漢が複合した和了形（1色の牌のみで4槓子1雀頭を作る）。",
            "m5 sp ura m1 m1 ura sp ura m3 m3 ura sp y-m7 m7 m7 m7 sp y-m9 m9 m9 m9 sp m5"]
    ],

    // [6] 満貫
    [
        [["normal"], 0, "流し満貫(ﾅｶﾞｼﾏﾝｶﾞﾝ)",
            "【流局時成立】自分の河が全て幺九牌で、かつ一度も自身の捨て牌を鳴かれずに流局すると成立する。",
            "m2 m3 m4 m5 m6 m7 m8 p3 p3 p3 s1 s2 s3 sp w-ryukyoku"],
        [["local"], 1, "双竜争珠(ｼｬﾝﾛﾝﾁｮﾝﾁｭ)",
            "【ローカル役】筒子の雀頭があり、萬子の順子2種と、その2種の順子と同じ数をした索子の順子2種を揃えること。ただし、同じ色の順子同士で数が重なってはいけない",
            "m1 m2 m3 m6 m7 m8 s1 s2 s3 s6 s7 s8 p5 sp p5"],
        [["local"], 0, "一筒摸月(ｲｰﾋﾟﾝﾓｰﾕｴ)",
            "【ローカル役】【or5飜】一筒がツモ和了牌の海底摸月。海底摸月の上位役で、競合する。",
            "m2 m3 m4 m6 m6 p2 p3 s1 s2 s3 hatsu hatsu sp p1 w-haitei w-tsumo"],
        [["local"], 0, "九筒撈魚(ｷｭｰﾋﾟﾝﾗｵﾕｲ)",
            "【ローカル役】【or5飜】九筒がロン和了牌の河底撈魚。河底撈魚の上位役で、競合する。",
            "m2 m3 m4 m6 m6 p7 p8 s1 s2 s3 hatsu hatsu sp p9 w-houtei w-ron"],
        [["local"], 0, "五筒開花(ｳｰﾋﾟﾝｶｲﾎｰ)",
            "【ローカル役】【or5飜】嶺上牌の五筒で和了すること。嶺上開花の上位役で、競合する。",
            "m2 m3 m4 p4 p6 s1 s2 s3 hatsu hatsu sp ura m6 m6 ura sp p5 w-rinshan w-tsumo"],
        [["local"], 0, "二索槍槓(ﾘｬﾝｿﾞｰﾁｬﾝｶﾝ)",
            "【ローカル役】【or5飜】二索の加槓に対して槍槓すること。槍槓の上位役で、競合する。",
            "m2 m3 m4 m6 m6 m6 p3 p3 p3 s1 s3 hatsu hatsu sp y-s2 w-kakan w-ron"],
        [["local"], 0, "金鶏独立(ｷﾝｹｲﾄﾞｸﾘﾂ)",
            "【ローカル役】4面子分鳴く、かつ一索の裸単騎をした際に成立。暗槓が含まれていると成立しない。十二落抬の上位役で、競合する。",
            "s1 sp y-m2 m3 m4 sp y-p3 p3 p3 sp y-p1 p1 p1 sp y-m6 m6 m6 sp s1"],
        [["local"], 0, "独釣寒江雪(ﾄｳﾁｭｴﾊﾝﾁｬﾝｼｭｴ)",
            "【ローカル役】4面子分鳴く、かつ白の裸単騎をした際に成立。暗槓が含まれていると成立しない。十二落抬の上位役で、競合する。",
            "haku sp y-m2 m3 m4 sp y-p3 p3 p3 sp y-s1 s2 s3 sp y-sha sha sha sp haku"]
    ],

    // [7] 役満
    [
        [["normal"], 0, "天和(ﾃﾝﾎｰ)",
            "【門前のみ】親の配牌時すでに和了形が完成していて、そのまま和了する",
            "m2 m3 m4 m6 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp w-tsumo"],
        [["normal"], 0, "地和(ﾁｰﾎｰ)",
            "【門前のみ】子の第一ツモで和了する。第一ツモまでに誰かが鳴くと不成立になる。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-tsumo"],
        [["local"], 0, "人和(ﾚﾝﾎｰ)",
            "【ローカル役満】【門前のみ】子が第一ツモまでにロンすること。それまでに誰かが鳴くと不成立。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp m6 w-ron"],
        [["local"], 0, "頭槓和(ﾄｳｶﾝﾎｰ)",
            "【ローカル役満】【門前のみ】子の第一ツモ、または親の配牌で暗槓し、その嶺上牌で和了する。第一ツモまでに誰かが鳴くと不成立になる。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 hatsu sp ura chun chun ura sp hatsu w-rinshan w-tsumo"],
        [["local"], 0, "十三不塔(ｼｰｻﾝﾌﾟｰﾀｰ)",
            "【ローカル役満】【門前のみ】第一ツモ、または親の配牌時に、対子が1つだけあり、それ以外に面子も搭子(連続する2つの数の牌)も存在しない場合成立。",
            "m1 m3 m5 m7 m9 p2 p4 p7 s1 s4 s6 s9 nan sha hatsu sp m3"],
        [["local"], 0, "十三無靠(ｼｰｻﾝｳｰｼｰ)",
            "【ローカル役満】【門前のみ】第一ツモ、または親の配牌時に、面子も搭子(連続する2つの数の牌)も存在しない場合成立。別名、十四不塔",
            "m1 m3 m5 m7 m9 p2 p4 p7 s1 s4 s6 s9 nan sha hatsu sp p9"],
        [["local"], 1, "七星無靠(ﾁｰｼﾝｳｰｼｰ)",
            "【ローカル役満】【門前のみ】字牌7種を一つずつ、かつ数牌が、色Aは147筋、色Bは258筋、色Cは369筋から構成された和了形であること。対子も搭子もない。",
            "m1 m4 m7 p2 p8 s3 s9 ton nan sha pei hatsu chun sp haku"],
        [["local"], 0, "オープン立直者への放銃(ｵｰﾌﾟﾝﾘｰﾁｼｬﾍﾉﾎｳｼﾞｭｳ)",
            "【ローカル役満】【門前のみ】オープン立直により他家の手牌と待ち牌を知らされているにも関わらず放銃すること。",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp y-m6 w-priichi w-ron"],
        [["normal"], 2, "大三元(ﾀﾞｲｻﾝｹﾞﾝ)",
            "【パオ対象役満】3種類全ての三元牌が刻子、または槓子になっていること。",
            "m2 m3 m4 m6 haku haku haku chun chun chun sp y-hatsu hatsu hatsu sp m6"],
        [["normal"], 1, "清老頭(ﾁﾝﾛｰﾄｰ)",
            "4面子1雀頭の全てが老頭牌のみの構成の場合成立。",
            "m1 m1 m1 p1 p1 p1 s1 sp y-m9 m9 m9 sp y-p9 p9 p9 sp s1"],
        [["local"], 1, "大数隣(ﾀﾞｲｽｳﾘﾝ)",
            "【ローカル役満】【門前のみ】萬子の2~8を2枚ずつ揃える",
            "m2 m2 m3 m3 m4 m4 m5 m5 m6 m6 m7 m7 m8 sp m8"],
        [["local"], 1, "大車輪(ﾀﾞｲｼｬﾘﾝ)",
            "【ローカル役満】【門前のみ】筒子の2~8を2枚ずつ揃える",
            "p2 p2 p3 p3 p4 p4 p5 p5 p6 p6 p7 p7 p8 sp p8"],
        [["local"], 1, "小車輪(ｼｮｳｼｬﾘﾝ)",
            "【ローカル役満】【門前のみ】【or跳満・倍満】筒子の1~7、もしくは、3~9を2枚ずつ揃える",
            "p1 p1 p2 p2 p3 p3 p4 p4 p5 p5 p6 p6 p7 sp p7"],
        [["local"], 1, "大竹林(ﾀﾞｲﾁｸﾘﾝ)",
            "【ローカル役満】【門前のみ】索子の2~8を2枚ずつ揃える",
            "s2 s2 s3 s3 s4 s4 s5 s5 s6 s6 s7 s7 s8 sp s8"],
        [["local"], 1, "東北新幹線(ﾄｳﾎｸｼﾝｶﾝｾﾝ)",
            "【ローカル役満】【門前・東と北の双碰待ちのみ】1面子1雀頭を東と北にし、残りの3面子を任意の一色で1~9とする。",
            "m1 m2 m3 m4 m5 m6 m7 m8 m9 ton ton pei pei sp ton"],
        [["local"], 1, "東北新幹線グリーン車(ﾄｳﾎｸｼﾝｶﾝｾﾝｸﾞﾘｰﾝｼｬ / ｸﾞﾘｰﾝｼｬ)",
            "【ローカル役満】【門前・東と北の双碰待ちのみ】1面子1雀頭を東と北にし、残りの3面子を萬子の1~9にし、そのうち2,3,4,6,8のいずれか一つを同じ目の索子に変える。",
            "m1 m2 m3 m4 m5 s6 m7 m8 m9 ton ton pei pei sp ton"],
        [["local"], 1, "百万石(ﾋｬｸﾏﾝｺﾞｸ)",
            "【ローカル役満】萬子の清一色で、手牌の萬子の数字を足すと100を超える場合成立。",
            "m3 m3 m5 m6 m6 m6 m7 m8 m8 m8 sp y-m9 m9 m9 m9 sp m6"],
        [["normal"], 1, "字一色(ﾂｰｲｰｿｰ)",
            "字牌のみで構成されている場合成立。",
            "ton ton ton nan nan nan sha sha sha haku haku haku chun sp chun"],
        [["local"], 1, "黒一色(ｺｸｲｰｿｰ / ﾍｲｲｰｿｰ)",
            "【ローカル役満】黒の牌(2,4,8の筒子か風牌)のみで構成されている場合成立。",
            "p2 p2 p2 p8 p8 p8 nan sp p4 p4 p4 sp y-ton ton ton sp nan"],
        [["normal"], 1, "緑一色(ﾘｭｰｲｰｿｰ)",
            "緑の牌(2,3,4,6,8の索子と發)のみで構成されている場合成立。",
            "s2 s2 s3 s3 s4 s4 s6 s6 s6 s8 s8 s8 hatsu sp hatsu"],
        [["local"], 1, "緑一色輪(ﾘｭｰｲｰｿｰﾘﾝ)",
            "【ローカル役満】五索を雀頭にし、それ以外を緑の牌(2,3,4,6,8の索子か發)で構成する",
            "s2 s3 s4 s5 s6 s6 s6 s8 s8 s8 hatsu hatsu hatsu sp s5"],
        [["local"], 1, "紅一点(ｺｳｲｯﾃﾝ)",
            "【ローカル役満】中が入っていて、それ以外が2,3,4,6,8の索子のいずれかのみで構成されていること。\n發あり緑一色の發が中に変わったもの。",
            "s2 s2 s3 s3 s4 s4 s6 s6 s6 s8 s8 s8 chun sp chun"],
        [["local"], 1, "紅孔雀(ﾍﾞﾆｸｼﾞｬｸ)",
            "【ローカル役満】紅の牌(1,5,7,9の索子と中)のみで構成されている場合成立。緑一色の紅版。",
            "s1 s1 s1 s5 s5 s5 s7 s7 s7 s9 s9 s9 chun sp chun"],
        [["local"], 2, "一色四順(ｲｯｼｮｸﾖﾝｼﾞｭﾝ)",
            "【ローカル役満】【門前のみ】同じ数、同じ種類の順子が4つある",
            "m2 m2 m2 m2 m3 m3 m3 m3 m4 m4 m4 m4 p8 sp p8"],
        [["normal"], 1, "四暗刻(ｽｰｱﾝｺｰ)",
            "【門前のみ】4つの暗刻を作って和了した場合に成立する。聴牌時、すでに4つの暗刻が完成していると四暗刻単騎になる。",
            "m2 m2 m2 p5 p5 p5 s3 s3 s3 ton ton haku haku sp haku w-tsumo"],
        [["local"], 2, "四連刻(ｽｰﾚﾝｺｰ)",
            "【ローカル役満】連続する4つの刻子を作る。",
            "m3 m3 m3 m4 m4 m4 m5 m5 m5 p2 sp y-m6 m6 m6 sp p2"],
        [["normal"], 2, "四槓子(ｽｰｶﾝﾂ)",
            "【パオ対象役満】4つの槓子を作って和了した場合に成立する。",
            "s5 sp ura m2 m2 ura sp ura p5 p5 ura sp y-ton ton ton ton sp y-chun chun chun chun sp s5"],
        [["normal"], 2, "小四喜(ｼｮｳｽｰｼｰ)",
            "風牌3種の刻子、または槓子があり、雀頭が残り一種の風牌だった場合成立。",
            "m2 m3 m4 nan nan nan sha sha pei pei sp y-ton ton ton sp sha"],
        [["normal"], 1, "国士無双(ｺｸｼﾑｿｳ)",
            "【門前のみ】幺九牌13種を1つずつ揃え、うち一つを雀頭(対子)にすることで成立。\nこの役満のみ、待ちが1種類の場合、他家に暗槓されても槍槓ロンできる。\n聴牌が雀頭待ちの場合、国士無双十三面待ちになる。",
            "m9 p1 p9 s1 s9 ton nan sha pei haku hatsu chun chun sp m1"],
        [["local"], 1, "七蓮宝燈(ﾁｰﾚﾝﾎﾟｳﾄｳ)",
            "【ローカル役満】【門前のみ】待ちが1色9種全てとなる純正九蓮宝燈に対し、2種をすでに4枚持っていることで、9種とはならないが1色全てを待ちにできる7面待ち。",
            "m2 m3 m4 m4 m4 m4 m5 m6 m6 m6 m6 m7 m8 sp m1"],
        [["local"], 1, "八蓮宝燈(ﾊﾟｰﾚﾝﾎﾟｳﾄｳ)",
            "【ローカル役満】【門前のみ】待ちが1色9種全てとなる純正九蓮宝燈に対し、1種をすでに4枚持っていることで、9種とはならないが1色全てを待ちにできる8面待ち。",
            "m1 m2 m3 m3 m3 m3 m4 m5 m6 m7 m8 m8 m8 sp m9"],
        [["normal"], 1, "九蓮宝燈(ﾁｭｰﾚﾝﾎﾟｳﾄｳ)",
            "【門前のみ】萬子, 筒子, 索子のうちどれか一種類で、「1112345678999 + α」の形を作る。\n「1112345678999」の状態で聴牌すると9面待ちとして純正九蓮宝燈になる。",
            "m1 m1 m1 m2 m3 m4 m5 m5 m6 m7 m8 m9 m9 sp m9"],
        [["local"], 0, "石の上にも三年(ｲｼﾉｳｴﾆﾓｻﾝﾈﾝ)",
            "【ローカル役満】【門前・ダブル立直時のみ】ダブル立直をして海底摸月、または河底撈魚を成立させる",
            "m2 m3 m4 m7 m8 p3 p3 p3 s1 s2 s3 hatsu hatsu sp y-m6 w-driichi w-haitei w-houtei"]
    ],

    // [8] ダブル役満
    [
        [["local"], 1, "純正百万石(ｼﾞｭﾝｾｲﾋｬｸﾏﾝｺﾞｸ)",
            "【ローカル役満】萬子の清一色で、手牌の萬子の数字を足すと丁度100になる場合成立。別名、加賀百万石(ｶｶﾞﾋｬｸﾏﾝｺﾞｸ)",
            "m2 m2 m5 m6 m6 m6 m7 m8 m8 m8 sp y-m9 m9 m9 m9 sp m6"],
        [["local"], 1, "大七星(ﾀﾞｲﾁｰｼﾝ)",
            "【ローカル役満】【門前のみ】字牌7種を2枚ずつ揃える。「大」は本来「ダー」と読むらしいが、日本では大三元や大車輪の流れで「ダイ」と読まれている方が主流。",
            "ton ton nan nan sha sha pei pei haku haku hatsu hatsu chun sp chun"],
        [["normal"], 2, "四暗刻単騎(ｽｰｱﾝｺｳﾀﾝｷ / ｽｰｱﾝｺｳﾀﾝｷﾏﾁ)",
            "【門前のみ】4つの暗刻を作って、雀頭を待っている場合(単騎待ち)に成立する。",
            "m2 m2 m2 p5 p5 p5 s3 s3 s3 ton ton ton haku sp haku"],
        [["normal"], 2, "大四喜(ﾀﾞｲｽｰｼｰ)",
            "【パオ対象役満】風牌4種すべての刻子、または槓子がある状態。「大」は本来「ダー」と読むらしいが、日本では大三元や大車輪の流れで「ダイ」と読まれている方が主流。",
            "m6 nan nan nan pei pei pei sp y-sha sha sha sp y-ton ton ton sp m6"],
        [["normal"], 1, "国士無双十三面待ち(ｺｸｼﾑｿｳｼﾞｭｳｻﾝﾒﾝﾏﾁ / ｺｸｼｼﾞｭｳｻﾝﾒﾝﾏﾁ)",
            "【門前のみ】幺九牌13種が1つずつある状態で聴牌し、幺九牌13種を待ちにしていること。",
            "m1 m9 p1 p9 s1 s9 ton nan sha pei haku hatsu chun sp m1"],
        [["normal"], 1, "純正九蓮宝燈(ｼﾞｭﾝｾｲﾁｭｰﾚﾝﾎﾟｰﾄｰ)",
            "【門前のみ】萬子, 筒子, 索子のうちどれか一種類で、「1112345678999」の状態で聴牌し、和了すること。",
            "m1 m1 m1 m2 m3 m4 m5 m6 m7 m8 m9 m9 m9 sp m5"]
    ]
];

// ============================================================
// 4. 「赤血の戦」専用（赤状態）の役データ一覧（1飜〜6飜）
// ============================================================
const kekketsuOnlyYakuList = [
    // [0] 一飜
    [
        [["kekketsu"], 1, "無番和(ｳｰﾌｧﾝﾎｰ)",
            "他の役が一切つかない4面子1雀頭の和了形で和了した場合に成立する最低保証役。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 m5 m5 m7 m8 sp m6"],
        [["kekketsu"], 0, "嶺上開花(ﾘﾝｼｬﾝｶｲﾎｰ)",
            "嶺上牌でツモ和了した場合に成立する。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 m8 m8 sp ura m6 m6 ura sp m5 w-rinshan w-tsumo"],
        [["kekketsu"], 0, "嶺上放銃(ﾘﾝｼｬﾝﾎｳｼﾞｭｳ)",
            "他家がカンをした直後の打牌をロン和了した場合に成立する。ローカル役「槓振り」と同じ",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 m5 m5 m7 m8 sp m6 w-ron"],
        [["kekketsu"], 0, "槍槓(ﾁｬﾝｶﾝ)",
            "他家が加槓した牌が自分の待ち牌である場合にロン和了すると成立する。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 m8 m8 m7 m8 sp m6 w-kakan w-ron"],
        [["kekketsu"], 0, "海底摸月(ﾊｲﾃｲﾓｰﾕｴ)",
            "その局の最後の牌でツモ和了した場合に成立する。",
            "m2 m3 m4 p3 p3 p3 s1 s2 s3 m8 m8 m7 m8 sp m6 w-haitei w-tsumo"],
        [["kekketsu"], 2, "根(ﾙｰﾄ)",
            "同じ牌を4枚(槓子である必要はない)持っている毎に1飜加算される。",
            "m2 m2 m2 m2 m3 m4 p3 p3 p3 s1 s2 s3 m8 sp m8"]
    ],
    // [1] 二飜
    [
        [["kekketsu"], 1, "対々和(ﾄｲﾄｲﾎｰ)",
            "4面子1雀頭で、面子がすべて刻子または槓子の場合に成立する。※赤血の戦では四暗刻は存在せず、対々和扱いとなる。",
            "m2 m2 m2 p5 p5 p5 s3 s3 s3 m9 m9 m9 p1 sp p1"]
    ],
    // [2] 三飜
    [
        [["kekketsu"], 1, "清一色(ﾁﾝｲﾂ)",
            "萬子・筒子・索子のうち1種類の数牌のみで構成されている場合に成立する。食い下がらない。",
            "m1 m1 m1 m2 m3 m4 m5 m6 m7 m8 m8 m8 m9 sp m9"],
        [["kekketsu"], 1, "七対子(ﾁｰﾄｲﾂ)",
            "【門前のみ】対子を7種類揃えると成立する。",
            "m2 m2 m6 m6 p3 p3 p7 p7 s1 s1 s5 s5 m9 sp m9"],
        [["kekketsu"], 1, "帯幺九(ﾀｲﾔｵﾁｭｳ)",
            "4面子1雀頭のすべてに老頭牌が含まれている場合に成立する（通常ルールの純全帯幺九に相当）。食い下がらない。",
            "m1 m2 m3 m7 m8 m9 p1 p2 p3 s1 s2 s3 p9 sp p9"],
        [["kekketsu"], 0, "金勾釣(ｷﾝｺｳﾃｬｵ)",
            "4面子すべてを鳴き、裸単騎で和了した場合に成立する。",
            "m6 sp y-m2 m2 m2 sp y-p5 p5 p5 sp y-s3 s3 s3 sp y-m8 m8 m8 sp m6"]
    ],
    // [3] 四飜
    [
        [["kekketsu"], 1, "清対(ﾁﾝﾄｲ)",
            "清一色と対々和が複合した和了形（1色の牌のみで4刻子1雀頭を作る）。",
            "m1 m1 m1 m3 m3 m3 m5 m5 m5 m7 m7 m7 m9 sp m9"],
        [["kekketsu"], 1, "将対(ｼﾞｬﾝﾄｲ)",
            "すべての面子と雀頭が2・5・8の牌のみで刻子（槓子）・対子を構成する和了形。",
            "m2 m2 m2 p5 p5 p5 p8 p8 p8 s2 s2 s2 s5 sp s5"],
        [["kekketsu"], 1, "龍七対(ﾛﾝﾁｰﾄｲ)",
            "七対子のうち、同じ牌4枚を2組の対子として使う形（通常の七対子＋根1つ）。",
            "m2 m2 m2 m2 m6 m6 p3 p3 p8 p8 s1 s1 s9 sp s9"]
    ],
    // [4] 五飜
    [
        [["kekketsu"], 1, "清七対(ﾁﾝﾁｰﾄｲ)",
            "清一色と七対子が複合した和了形（1色の牌のみで7種類の対子を作る）。",
            "p1 p1 p2 p2 p3 p3 p5 p5 p6 p6 p8 p8 p9 sp p9"],
        [["kekketsu"], 1, "清幺九(ﾁﾝﾔｵﾁｭｳ)",
            "1・9牌のみで構成された対々和（通常ルールの清老頭に相当）。",
            "m1 m1 m1 m9 m9 m9 p1 p1 p1 p9 p9 p9 s1 sp s1"],
        [["kekketsu"], 1, "清金勾釣(ﾁﾝｷﾝｺｳﾃｬｵ)",
            "清一色と金勾釣が複合した和了形（1色のみで4副露の裸単騎和了）。",
            "s4 sp y-s1 s1 s1 sp y-s3 s3 s3 sp y-s6 s6 s6 sp y-s9 s9 s9 sp s4"]
    ],
    // [5] 六飜
    [
        [["kekketsu"], 1, "清龍七対(ﾁﾝﾛﾝﾁｰﾄｲ)",
            "清一色と龍七対が複合した和了形（1色のみで同じ牌4枚を含む七対子）。",
            "m1 m1 m1 m1 m3 m3 m4 m4 m6 m6 m7 m7 m9 sp m9"],
        [["kekketsu"], 2, "十八羅漢(ｼﾞｭｳﾊﾁﾗｶﾝ)",
            "4つの槓子と1つの雀頭（計18枚）で和了した場合に成立（通常ルールの四槓子に相当）。",
            "s5 sp ura m2 m2 ura sp ura p5 p5 ura sp y-m8 m8 m8 m8 sp y-s1 s1 s1 s1 sp s5"],
        [["kekketsu"], 1, "清十八羅漢(ﾁﾝｼﾞｭｳﾊﾁﾗｶﾝ)",
            "清一色と十八羅漢が複合した和了形（1色の牌のみで4槓子1雀頭を作る）。",
            "m5 sp ura m1 m1 ura sp ura m3 m3 ura sp y-m7 m7 m7 m7 sp y-m9 m9 m9 m9 sp m5"]
    ]
];

// ============================================================
// 5. タグ選択状態に応じた役一覧の動的生成（0:OFF, 1:緑ON, 2:赤専用）
// ============================================================
const tagStateMap = new Map(
    YAKU_TAGS.map(t => [t.id, t.defaultState])
);

function updateTagButtonVisuals() {
    const filterContainer = document.getElementById("yakuTagFilter");
    if (!filterContainer) return;

    const isKekketsuRed = tagStateMap.get("kekketsu") === 2;

    filterContainer.querySelectorAll(".tagChipBtn").forEach(btn => {
        const id = btn.dataset.tagId;
        const state = tagStateMap.get(id);

        btn.classList.remove("active", "redMode", "dimmed");
        if (state === 1) {
            btn.classList.add("active");
        } else if (state === 2) {
            btn.classList.add("redMode");
        }

        // 赤血の戦が赤（専用モード）のときは他のタグが効かないことを視覚的に示す
        if (isKekketsuRed && id !== "kekketsu") {
            btn.classList.add("dimmed");
        }
    });
}

function initYakuTagFilter() {
    const filterContainer = document.getElementById("yakuTagFilter");
    if (!filterContainer) return;

    filterContainer.innerHTML = "";
    YAKU_TAGS.forEach(tag => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tagChipBtn";
        btn.textContent = tag.label;
        btn.dataset.tagId = tag.id;

        btn.addEventListener("click", () => {
            const current = tagStateMap.get(tag.id) || 0;
            let next = 0;
            if (tag.triState) {
                // 0(OFF) → 1(緑) → 2(赤) → 0(OFF)
                next = (current + 1) % 3;
            } else {
                // 0(OFF) → 1(緑) → 0(OFF)
                next = current === 0 ? 1 : 0;
            }
            tagStateMap.set(tag.id, next);
            updateTagButtonVisuals();
            renderFilteredYakuList();
        });

        filterContainer.appendChild(btn);
    });

    updateTagButtonVisuals();
}

function renderFilteredYakuList() {
    const rootContainer = document.getElementById("yakuDynamicContainer");
    if (!rootContainer) return;

    const prevActiveTab = rootContainer.querySelector('.tabsContainer > [data-element="tab"].active');
    const prevTabIndex = prevActiveTab
        ? Array.from(prevActiveTab.parentElement.children).indexOf(prevActiveTab)
        : 0;

    rootContainer.innerHTML = "";

    const isKekketsuRed = tagStateMap.get("kekketsu") === 2;
    const activeNormalTags = new Set(
        Array.from(tagStateMap.entries())
            .filter(([_, state]) => state === 1)
            .map(([id]) => id)
    );

    if (!isKekketsuRed && activeNormalTags.size === 0) {
        rootContainer.innerHTML = '<div class="emptyStateMsg">上のタグを1つ以上選択してください。</div>';
        return;
    }

    const pages = document.createElement("div");
    pages.dataset.element = "pages";

    // 赤モード時は1飜〜6飜の6タブ、通常/緑モード時は9タブ
    const hanLabels = isKekketsuRed
        ? ["一飜", "二飜", "三飜", "四飜", "五飜", "六飜"]
        : ["一飜", "二飜", "三飜", "四飜", "五飜", "六飜", "満貫", "役満", "ダブル役満"];

    const catLabels = [
        "和了の状況、待ち牌による役",
        "和了形全体に関わる役",
        "和了形一部に関わる役"
    ];

    const targetList = isKekketsuRed ? kekketsuOnlyYakuList : yakuList;

    for (let i = 0; i < targetList.length; i++) {
        const filteredYakus = isKekketsuRed
            ? targetList[i]
            : targetList[i].filter(yaku => yaku[0].some(t => activeNormalTags.has(t)));

        const tab = document.createElement("button");
        tab.type = "button";
        tab.dataset.element = "tab";
        tab.textContent = `${hanLabels[i]}<${filteredYakus.length}>`;
        pages.appendChild(tab);

        const content = document.createElement("div");
        content.dataset.element = "content";

        if (filteredYakus.length === 0) {
            const empty = document.createElement("div");
            empty.className = "emptyStateMsg";
            empty.textContent = "選択中のタグに該当する役はありません。";
            content.appendChild(empty);
        } else {
            for (let cat = 0; cat <= 2; cat++) {
                const catYakus = filteredYakus.filter(y => y[1] === cat);
                if (catYakus.length === 0) continue;

                const catList = document.createElement("div");
                catList.dataset.element = "list";
                const catBtn = document.createElement("div");
                catBtn.dataset.element = "button";
                catBtn.textContent = `${catLabels[cat]} <${catYakus.length}>`;
                catList.appendChild(catBtn);

                for (const yaku of catYakus) {
                    const yakuDiv = document.createElement("div");
                    yakuDiv.dataset.element = "list";
                    yakuDiv.classList.add("yakuItemCard");

                    const yakuBtn = document.createElement("div");
                    yakuBtn.dataset.element = "button";
                    yakuBtn.textContent = yaku[2];

                    const yakuItem = document.createElement("div");
                    yakuItem.dataset.element = "item";

                    const tagBadgesHtml = yaku[0].map(tId => {
                        const tagObj = YAKU_TAGS.find(t => t.id === tId);
                        return tagObj ? `<span class="yakuMiniTag tag-${tId}">${tagObj.label}</span>` : "";
                    }).join("");

                    const descDiv = document.createElement("div");
                    descDiv.className = "yakuDescText";
                    descDiv.innerHTML = `${tagBadgesHtml}${yaku[3]}`;
                    yakuItem.appendChild(descDiv);

                    if (yaku[4]) {
                        const exampleWrap = document.createElement("div");
                        exampleWrap.className = "haiExampleBox";
                        exampleWrap.innerHTML = `<div class="haiExampleLabel">【和了例】</div>` + renderHaiExample(yaku[4]);
                        yakuItem.appendChild(exampleWrap);
                    }

                    yakuDiv.append(yakuBtn, yakuItem);
                    catList.appendChild(yakuDiv);
                }
                content.appendChild(catList);
            }
        }
        pages.appendChild(content);
    }

    rootContainer.appendChild(pages);

    if (typeof setupDynamicUI === "function") {
        setupDynamicUI(rootContainer, prevTabIndex);
    }
    if (typeof applyYakuSearchFilter === "function") {
        applyYakuSearchFilter();
    }
}

initYakuTagFilter();
renderFilteredYakuList();
