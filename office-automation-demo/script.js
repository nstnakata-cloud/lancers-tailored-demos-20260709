const orders = [
  ["2026-07-01", "青葉商店", "冷凍惣菜セット", 12, 1800, 840, 0.08, "請求済"],
  ["2026-07-02", "森山フーズ", "日用品A", 24, 740, 310, 0.1, "未請求"],
  ["2026-07-03", "山岸酒店", "ギフト箱", 8, 1250, 530, 0.1, "請求済"],
  ["2026-07-04", "東町ストア", "冷凍惣菜セット", 16, 1800, 840, 0.08, "未請求"],
  ["2026-07-05", "内海商店", "日用品B", 30, 520, 210, 0.1, "未請求"],
  ["2026-07-06", "青葉商店", "ギフト箱", 10, 1250, 530, 0.1, "請求済"],
  ["2026-07-07", "港町スーパー", "冷凍惣菜セット", 18, 1800, 840, 0.08, "在庫確認"],
];

const changeLog = [];
let lastRun = "";
const selectedOrders = new Set();
const stockRules = {
  冷凍惣菜セット: 20,
  ギフト箱: 12,
  日用品A: 30,
  日用品B: 25,
};

function yen(value) {
  return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(value);
}

function render() {
  const rows = orders.map((row, index) => {
    const sales = row[3] * row[4];
    const profit = row[3] * (row[4] - row[5]);
    const stockLimit = stockRules[row[2]] || 0;
    const needsStockCheck = stockLimit > 0 && row[3] >= stockLimit * 0.8;
    return { index, date: row[0], client: row[1], item: row[2], qty: row[3], unit: row[4], cost: row[5], tax: row[6], status: row[7], sales, profit, stockLimit, needsStockCheck };
  });

  const totalSales = rows.reduce((sum, row) => sum + row.sales, 0);
  const totalProfit = rows.reduce((sum, row) => sum + row.profit, 0);
  const uninvoiced = rows.filter((row) => row.status === "未請求");
  const stock = rows.filter((row) => row.status === "在庫確認" || row.needsStockCheck);

  document.getElementById("metrics").innerHTML = [
    ["売上合計", yen(totalSales)],
    ["粗利合計", yen(totalProfit)],
    ["未請求", `${uninvoiced.length}件`],
    ["在庫確認", `${stock.length}件`],
    ["最終集計", lastRun || "初回表示"],
  ]
    .map(([label, value]) => `<div class="metric"><span class="label">${label}</span><span class="value">${value}</span></div>`)
    .join("");

  document.querySelector("#ordersTable tbody").innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${row.status === "未請求" ? `<input type="checkbox" class="order-check" data-index="${row.index}" ${selectedOrders.has(row.index) ? "checked" : ""} aria-label="${row.client}を確認対象にする" />` : "-"}</td>
          <td>${row.date}</td>
          <td>${row.client}</td>
          <td>${row.item}</td>
          <td>${row.qty}</td>
          <td>${yen(row.unit)}</td>
          <td><span class="status ${row.status === "請求済" ? "ok" : row.status === "未請求" ? "warn" : "alert"}">${row.status}</span></td>
        </tr>
      `,
    )
    .join("");

  document.getElementById("todoList").innerHTML = [
    ...uninvoiced.map((row) => `${row.client} の ${row.item} を請求書に追加: ${yen(row.sales)}`),
    ...stock.map((row) => `${row.item} の在庫数を確認: ${row.qty}個受注 / 仮在庫基準${row.stockLimit}個`),
  ]
    .map((item) => `<li>${item}</li>`)
    .join("");

  const taxable10 = uninvoiced.filter((row) => row.tax === 0.1).reduce((sum, row) => sum + row.sales, 0);
  const taxable8 = uninvoiced.filter((row) => row.tax === 0.08).reduce((sum, row) => sum + row.sales, 0);
  const taxTotal = Math.round(taxable10 * 0.1) + Math.round(taxable8 * 0.08);
  const invoiceTotal = taxable10 + taxable8 + taxTotal;
  const invoiceRows = uninvoiced.length
    ? uninvoiced.map((row) => `<tr><td>${row.client}</td><td>${row.item}</td><td>${row.qty}</td><td>${Math.round(row.tax * 100)}%</td><td>${yen(row.sales)}</td></tr>`).join("")
    : `<tr><td colspan="5">未請求の下書き対象はありません。</td></tr>`;
  document.getElementById("invoicePreview").innerHTML = `
    <div class="invoice-head">
      <div>
        <h3>請求書</h3>
        <p class="muted">請求日: 2026-07-08 / 支払期限: 2026-07-31</p>
      </div>
      <div class="invoice-total">${yen(invoiceTotal)}</div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>取引先</th><th>商品</th><th>数量</th><th>税率</th><th>小計</th></tr></thead>
        <tbody>
          ${invoiceRows}
          <tr><td colspan="4">10%対象小計</td><td>${yen(taxable10)}</td></tr>
          <tr><td colspan="4">8%対象小計</td><td>${yen(taxable8)}</td></tr>
          <tr><td colspan="4">消費税合計</td><td>${yen(taxTotal)}</td></tr>
        </tbody>
      </table>
    </div>
    <div class="split-note">
      この段階では送付用ではなく下書きです。担当者様が内容を見て「確認済み」にしてから出力します。
    </div>
    <h3>変更履歴</h3>
    <ul class="todo-list" id="changeLog">
      ${(changeLog.length ? changeLog : ["まだ確定操作はありません。"]).map((item) => `<li>${item}</li>`).join("")}
    </ul>
  `;
}

document.getElementById("ordersTable").addEventListener("change", (event) => {
  if (!event.target.classList.contains("order-check")) return;
  const index = Number(event.target.dataset.index);
  if (event.target.checked) {
    selectedOrders.add(index);
  } else {
    selectedOrders.delete(index);
  }
});

document.getElementById("runAutomation").addEventListener("click", () => {
  lastRun = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  render();
});
document.getElementById("approveInvoice").addEventListener("click", () => {
  const rows = [...selectedOrders].map((index) => orders[index]).filter((row) => row && row[7] === "未請求");
  const now = new Date().toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" });
  if (!rows.length) {
    changeLog.unshift(`${now} 確認する行を選択してください。未請求行のチェック後に確定できます。`);
    render();
    return;
  }
  const total = rows.reduce((sum, row) => sum + row[3] * row[4] * (1 + row[6]), 0);
  rows.forEach((row) => {
    row[7] = "請求済";
  });
  selectedOrders.clear();
  changeLog.unshift(`${now} 未請求${rows.length}件 / ${yen(Math.round(total))} の請求書下書きを確認済みにしました。`);
  render();
});
render();
