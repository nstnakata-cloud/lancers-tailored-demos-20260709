const views = document.querySelectorAll(".view");
document.querySelectorAll("#modeTabs button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("#modeTabs button").forEach((item) => item.classList.remove("active"));
    views.forEach((view) => view.classList.remove("active"));
    button.classList.add("active");
    document.getElementById(button.dataset.view).classList.add("active");
  });
});

const diagnosisConfig = {
  theme: "思考・行動タイプ",
  questions: [
    { q: "新しいテーマに取り組む時、最初に近い行動は？", a: ["全体像を整理して計画する", "structure"], b: ["まず小さく試して反応を見る", "experiment"] },
    { q: "人との関わりで重視することは？", a: ["相手の納得感や温度感", "empathy"], b: ["役割や期待値の明確さ", "structure"] },
    { q: "改善案を考える時に見るものは？", a: ["数字、ログ、比較データ", "analysis"], b: ["ユーザーの声や現場感", "empathy"] },
    { q: "成果を出すうえで得意なことは？", a: ["素早く仮説検証を回す", "experiment"], b: ["原因を分解して改善する", "analysis"] },
    { q: "迷った時に先に確認したいことは？", a: ["関係者の期待値や不安", "empathy"], b: ["目的と優先順位", "structure"] },
    { q: "新しい企画を始める時の進め方は？", a: ["最小版を出して反応を見る", "experiment"], b: ["参考データを集めて勝ち筋を見る", "analysis"] },
    { q: "チームで価値を出しやすい役割は？", a: ["意見を整理し、進行を安定させる", "structure"], b: ["相手の温度感を見て調整する", "empathy"] },
    { q: "改善の優先順位を決める時は？", a: ["数値インパクトが大きい順に直す", "analysis"], b: ["まず試して学びが多い順に直す", "experiment"] },
  ],
  resultTypes: {
    structure: ["設計推進タイプ", "目的から逆算して、再現性のある仕組みに落とし込む力があります。"],
    experiment: ["高速検証タイプ", "最小構成で試し、反応を見ながら改善する力があります。"],
    empathy: ["伴走調整タイプ", "相手の不安や期待を汲み取り、合意形成しながら進める力があります。"],
    analysis: ["分析改善タイプ", "データや事実から課題を発見し、改善の優先順位を付ける力があります。"],
  },
};

const { questions, resultTypes } = diagnosisConfig;

const quizForm = document.getElementById("quizForm");
const resultPanel = document.getElementById("resultPanel");
const logicTable = document.querySelector("#logicTable tbody");
window.dataLayer = window.dataLayer || [];
const analytics = { started: 0, answered: 0, completed: 0, resultViews: 0, ctaClicks: 0, lastScore: null };

function track(eventName, params) {
  window.dataLayer.push({ event: eventName, ...params });
  if (eventName === "quiz_start" && analytics.started === 0) analytics.started = 1;
  if (eventName === "question_answered") analytics.answered = Math.max(analytics.answered, params.answered_count || 0);
  if (eventName === "result_view") analytics.resultViews += 1;
  if (eventName === "result_cta_click") analytics.ctaClicks += 1;
  updateAnalytics();
}

function updateAnalytics() {
  const completion = Math.round((analytics.answered / questions.length) * 100);
  document.getElementById("completionRate").textContent = `${completion}%`;
  document.getElementById("answeredCount").textContent = `${analytics.answered}/${questions.length}`;
  document.getElementById("ctaRate").textContent = analytics.resultViews ? `${Math.round((analytics.ctaClicks / analytics.resultViews) * 100)}%` : "0%";
  if (analytics.lastScore) {
    const values = Object.values(analytics.lastScore);
    const bias = Math.round((Math.max(...values) / questions.length) * 100);
    document.getElementById("biasRate").textContent = `${bias}%`;
  }
  document.getElementById("analyticsDecision").textContent =
    completion >= 70 ? "判断例: 完了率は合格。結果クリックを見ながらCTA文言を検証。" : "判断例: 完了率が未達。質問文を短くして再検証。";
}

quizForm.innerHTML = questions
  .map(
    (item, index) => `
      <fieldset class="question-card">
        <legend>Q${index + 1}. ${item.q}</legend>
        <div class="choice-grid">
          <label><input type="radio" name="q${index}" value="${item.a[1]}" />${item.a[0]}</label>
          <label><input type="radio" name="q${index}" value="${item.b[1]}" />${item.b[0]}</label>
        </div>
      </fieldset>
    `,
  )
  .join("");

logicTable.innerHTML = questions
  .map(
    (item) => `
      <tr>
        <td>${item.q}</td>
        <td>${item.a[0]}</td>
        <td>${resultTypes[item.a[1]][0]}</td>
        <td>${item.b[0]}</td>
        <td>${resultTypes[item.b[1]][0]}</td>
      </tr>
    `,
  )
  .join("");

quizForm.addEventListener("change", () => {
  const formData = new FormData(quizForm);
  const score = { structure: 0, experiment: 0, empathy: 0, analysis: 0 };
  for (const value of formData.values()) score[value] += 1;
  const answered = [...formData.values()].length;
  analytics.answered = Math.max(analytics.answered, answered);
  track(answered === 1 ? "quiz_start" : "question_answered", { answered_count: answered });
  if (answered < questions.length) {
    resultPanel.innerHTML = `<span class="tag">結果ページ</span><h2>回答中</h2><p class="muted">${answered}/${questions.length}問に回答済みです。</p>`;
    return;
  }

  const top = Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];
  const [name, description] = resultTypes[top];
  const max = Math.max(...Object.values(score), 1);
  analytics.completed += 1;
  analytics.lastScore = score;
  track("result_view", { result_type: top });
  resultPanel.innerHTML = `
    <span class="tag">診断結果</span>
    <div class="result-name">${name}</div>
    <p>${description}</p>
    <h3>次の提案</h3>
    <p>このタイプ向けに、行動提案・おすすめ記事・問い合わせ導線を出し分けることで、本格サービス前の検証に使えます。</p>
    <button class="primary" type="button" onclick="track('result_cta_click', { result_type: '${top}' })">詳しい診断案を見る</button>
    <div class="score-bars">
      ${Object.entries(score)
        .map(([key, value]) => `<div><strong>${resultTypes[key][0]}</strong><div class="bar"><span style="width:${(value / max) * 100}%"></span></div></div>`)
        .join("")}
    </div>
  `;
});
