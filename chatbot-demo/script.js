const faqs = [
  ["営業時間", "営業時間を教えてください", "平日10:00〜18:00を想定しています。営業時間外の問い合わせは翌営業日に確認します。", "不要"],
  ["送料", "送料はいくらですか？", "送料は全国一律700円、10,000円以上で無料という初期設定です。実際の料金に合わせて調整できます。", "条件確認"],
  ["支払い", "法人の請求書払いはできますか？", "法人のお客様は請求書払いに対応可能という想定です。締め日や支払サイトは個別確認に回します。", "必要"],
  ["返品", "返品や交換はできますか？", "未開封品は到着後7日以内に相談可能、破損時は写真確認という想定です。", "条件確認"],
  ["ギフト", "ギフト包装はありますか？", "ギフト包装は有料オプションとして案内し、在庫や繁忙期は担当者確認に回す想定です。", "必要"],
  ["在庫", "商品の在庫は確認できますか？", "定番商品は在庫目安を案内し、残数が少ない商品や取り寄せ品は担当者確認に回します。", "必要"],
  ["領収書", "領収書は発行できますか？", "領収書の発行可否や宛名は、注文番号を確認して担当者から案内します。", "必要"],
  ["納期", "いつ届きますか？", "通常は発送後2〜3日を目安とし、地域や在庫状況によって変わる場合は担当者確認に回します。", "条件確認"],
  ["大量注文", "まとめ買いはできますか？", "大量注文は数量、納期、割引条件を確認して個別に案内します。", "必要"],
  ["店舗受取", "店舗で受け取れますか？", "店舗受取の可否は営業時間と在庫状況により変わるため、担当者確認に回します。", "必要"],
];

const keywordMap = {
  営業時間: { strong: ["営業時間", "開店", "閉店", "定休日", "営業日"], weak: ["何時", "時間", "休み"] },
  送料: { strong: ["送料", "配送料", "配送", "配達"], weak: ["送る", "届け", "無料"] },
  支払い: { strong: ["支払い", "支払", "決済", "請求書", "掛け払い", "銀行振込"], weak: ["法人"] },
  返品: { strong: ["返品", "交換", "キャンセル", "破損", "返金"], weak: ["壊れ", "無料"] },
  ギフト: { strong: ["ギフト", "包装", "ラッピング", "贈答"], weak: ["プレゼント"] },
  在庫: { strong: ["在庫", "残数", "売り切れ"], weak: ["ある", "残って"] },
  領収書: { strong: ["領収書", "レシート", "宛名"], weak: ["発行"] },
  納期: { strong: ["納期", "届く", "到着", "いつ届"], weak: ["何日", "日数"] },
  大量注文: { strong: ["大量注文", "まとめ買い", "大口"], weak: ["たくさん", "割引"] },
  店舗受取: { strong: ["店舗受取", "店頭受取", "取りに行"], weak: ["受け取り"] },
};

const faqTable = document.querySelector("#faqTable tbody");
const chatLog = document.getElementById("chatLog");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const sampleQuestion = document.getElementById("sampleQuestion");
const unknownList = document.getElementById("unknownList");
const faqCount = document.getElementById("faqCount");
const unknownCount = document.getElementById("unknownCount");
const faqEditForm = document.getElementById("faqEditForm");
const faqEditText = document.getElementById("faqEditText");
const unknowns = [];
let totalQuestions = 0;
let faqHits = 0;

faqCount.textContent = faqs.length;

function renderFaqTable() {
  faqTable.innerHTML = "";
  for (const [category, question, answer, check] of faqs) {
    const row = document.createElement("tr");
    for (const value of [category, question, answer]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    }
    const checkCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = `status ${check === "不要" ? "ok" : "warn"}`;
    status.textContent = check;
    checkCell.appendChild(status);
    row.appendChild(checkCell);
    faqTable.appendChild(row);
  }
}

function renderUnknowns() {
  unknownList.innerHTML = "";
  const items = unknowns.length ? unknowns : ["未対応質問は自動でここに保存します。"];
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    unknownList.appendChild(li);
  }
}

renderFaqTable();

sampleQuestion.addEventListener("change", () => {
  if (sampleQuestion.value) chatInput.value = sampleQuestion.value;
});

faqEditForm.addEventListener("submit", (event) => {
  event.preventDefault();
  faqs[0][2] = faqEditText.value.trim() || faqs[0][2];
  renderFaqTable();
  addBubble("営業時間の回答文を更新しました。店主様が変更した内容がFAQ表と自動回答に反映されます。", "bot");
});

function addBubble(text, type) {
  const node = document.createElement("div");
  node.className = `bubble ${type}`;
  node.textContent = text;
  chatLog.appendChild(node);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function answerFor(query) {
  const normalized = query.replace(/\s/g, "");
  const matches = faqs
    .map(([category, question, answer, check]) => {
      const keywords = keywordMap[category] || { strong: [category], weak: [] };
      const strongHits = keywords.strong.filter((keyword) => normalized.includes(keyword)).length;
      const weakHits = keywords.weak.filter((keyword) => normalized.includes(keyword)).length;
      const exactHit = question.includes(query) || query.includes(category);
      return { category, question, answer, check, score: strongHits * 2 + weakHits + (exactHit ? 3 : 0), strongHits };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!matches.length) return null;
  if (matches.length > 1 && matches[0].score === matches[1].score) return null;
  if (matches[0].strongHits === 0 && matches[0].score < 3) return null;
  return [matches[0].category, matches[0].question, matches[0].answer, matches[0].check];
}

function suggestionsFor(query) {
  const normalized = query.replace(/\s/g, "");
  return faqs
    .filter(([category]) => [...(keywordMap[category]?.strong || []), ...(keywordMap[category]?.weak || [])].some((keyword) => normalized.includes(keyword.slice(0, 2))))
    .map(([, question]) => question)
    .slice(0, 2);
}

function updateHitRate() {
  const hitRate = document.getElementById("hitRate");
  hitRate.textContent = totalQuestions ? `${Math.round((faqHits / totalQuestions) * 100)}%` : "未計測";
}

function runSeedDemo() {
  const samples = ["何時まで開いてますか？", "返品は無料ですか？", "店舗で受け取れますか？"];
  for (const query of samples) {
    totalQuestions += 1;
    addBubble(query, "user");
    const hit = answerFor(query);
    if (hit) {
      faqHits += 1;
      addBubble(hit[2], "bot");
    } else {
      unknowns.push(query);
      addBubble("この質問は誤回答を避けるため、担当者確認に回します。近いFAQがないため、回答文を決めてから追加します。", "bot");
    }
  }
  renderUnknowns();
  unknownCount.textContent = unknowns.length;
  updateHitRate();
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = chatInput.value.trim();
  if (!query) return;
  totalQuestions += 1;
  addBubble(query, "user");
  const hit = answerFor(query);
  if (hit) {
    faqHits += 1;
    addBubble(hit[2], "bot");
  } else {
    const suggestions = suggestionsFor(query);
    const suffix = suggestions.length ? `近い質問候補: ${suggestions.join(" / ")}` : "回答文が決まれば、次回からFAQに追加できます。";
    addBubble(`この質問は誤回答を避けるため、担当者確認に回します。${suffix}`, "bot");
    unknowns.push(query);
    renderUnknowns();
    unknownCount.textContent = unknowns.length;
  }
  updateHitRate();
  chatInput.value = "";
});

runSeedDemo();
