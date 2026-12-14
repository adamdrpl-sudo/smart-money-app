// Smart Money Pro Planner - Application Logic

// --- Constants & Config ---
const STORAGE_KEY_TX = 'smart_money_transactions';
const STORAGE_KEY_GOALS = 'smart_money_goals';
const STORAGE_KEY_BUDGETS = 'smart_money_budgets';
const STORAGE_KEY_CLOUD_URL = 'smart_money_cloud_api_url';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const CATEGORIES = {
  income: [
    { id: 'salary', name: '💼 เงินเดือน / รายได้ประจำ' },
    { id: 'bonus', name: '💰 โบนัส / คอมมิชชั่น' },
    { id: 'business', name: '🛍️ ธุรกิจส่วนตัว / ค้าขาย' },
    { id: 'freelance', name: '💻 ฟรีแลนซ์ / รายได้เสริม' },
    { id: 'dividend', name: '📈 เงินปันผล / ดอกเบี้ย' },
    { id: 'other_income', name: '🪙 รายรับอื่นๆ' }
  ],
  expense: [
    { id: 'kids_education', name: '🎓 ค่าเล่าเรียน & พัฒนาการลูก', defaultTag: 'needs' },
    { id: 'kids_medical', name: '🏥 หาหมอ & สุขภาพลูก', defaultTag: 'needs' },
    { id: 'kids_essentials', name: '🍼 ของใช้, แพมเพิส & เสื้อผ้าลูก', defaultTag: 'needs' },
    { id: 'housing', name: '🏠 ค่าที่พัก / ผ่อนบ้าน / ค่าเช่า', defaultTag: 'needs' },
    { id: 'food', name: '🍲 ค่าอาหาร & วัตถุดิบ', defaultTag: 'needs' },
    { id: 'household', name: '🧴 ของใช้ในบ้าน & ส่วนตัว', defaultTag: 'needs' },
    { id: 'transport', name: '🚗 ค่าเดินทาง & น้ำมัน & รถสาธารณะ', defaultTag: 'needs' },
    { id: 'utilities', name: '💡 ค่าน้ำ / ค่าไฟ / อินเทอร์เน็ต / โทรศัพท์', defaultTag: 'needs' },
    { id: 'healthcare', name: '💊 ค่ารักษาพยาบาล & ยา', defaultTag: 'needs' },
    { id: 'insurance', name: '🛡️ เบี้ยประกันชีวิต & สุขภาพ', defaultTag: 'needs' },
    { id: 'shopping', name: '🛍️ ช้อปปิ้ง & เสื้อผ้า & แฟชั่น', defaultTag: 'wants' },
    { id: 'dining_out', name: '☕ คาเฟ่ & บุฟเฟต์ & สังสรรค์', defaultTag: 'wants' },
    { id: 'travel', name: '✈️ ท่องเที่ยว & โรงแรม & ทริป', defaultTag: 'wants' },
    { id: 'subscriptions', name: '🎬 สตรีมมิ่ง & บริการสมาชิก', defaultTag: 'wants' },
    { id: 'entertainment', name: '🎮 งานอดิเรก & ความบันเทิง', defaultTag: 'wants' },
    { id: 'other_expense', name: '📦 รายจ่ายเบ็ดเตล็ดอื่นๆ', defaultTag: 'wants' }
  ],
  savings: [
    { id: 'business_invest', name: '🏢 ลงทุนธุรกิจ / เครื่องซักผ้าหยอดเหรียญ', defaultTag: 'savings' },
    { id: 'emergency_fund', name: '🛡️ กองทุนสำรองฉุกเฉิน', defaultTag: 'savings' },
    { id: 'dca_funds', name: '📈 กองทุนรวม / DCA หุ้น', defaultTag: 'savings' },
    { id: 'gold_assets', name: '🪙 ทองคำ / สินทรัพย์ทางเลือก', defaultTag: 'savings' },
    { id: 'fixed_deposit', name: '🏦 เงินฝากดอกเบี้ยสูง / สลากออมทรัพย์', defaultTag: 'savings' },
    { id: 'pension_retirement', name: '🎓 กองทุนเกษียณ / RMF / SSF / กบข.', defaultTag: 'savings' }
  ]
};

// --- State ---
let transactions = [];
let goals = [];
let budgets = {};
let currentSelectedDate = new Date(); // Tracks selected year and month
let categoryChartInstance = null;

// --- Initialize ---
document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  initEventListeners();
  populateCategorySelects();
  updateMonthDisplay();
  renderAll();
  initCloudSync();
  lucide.createIcons();
});

// --- LocalStorage Management ---
function initStorage() {
  const isInitialized = localStorage.getItem('smart_money_initialized');
  const storedTx = localStorage.getItem(STORAGE_KEY_TX);
  const storedGoals = localStorage.getItem(STORAGE_KEY_GOALS);
  const storedBudgets = localStorage.getItem(STORAGE_KEY_BUDGETS);

  if (storedTx !== null) {
    try {
      // ลบข้อมูลตัวอย่างปลอม (s1-s12) ออกอัตโนมัติ ให้เหลือเฉพาะข้อมูลจริงจาก Google Sheets
      transactions = (JSON.parse(storedTx) || []).filter(t => !/^s\d+$/.test(String(t.id || '')));
      saveTransactions();
    } catch (e) {
      transactions = [];
    }
  } else {
    // ไม่โหลดข้อมูลตัวอย่างปลอมเมื่อเปิดเครื่องใหม่ ให้รอซิงค์ข้อมูลจริงจาก Google Sheets เท่านั้น
    transactions = [];
    localStorage.setItem('smart_money_initialized', 'true');
    saveTransactions();
  }

  if (storedGoals) {
    goals = JSON.parse(storedGoals);
  } else {
    goals = getDefaultGoals();
    saveGoals();
  }

  if (storedBudgets) {
    budgets = JSON.parse(storedBudgets);
  } else {
    budgets = {
      food: 8000,
      household: 2500,
      housing: 10000,
      transport: 3500,
      dining_out: 4000,
      shopping: 3000,
      subscriptions: 800
    };
    saveBudgets();
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(transactions));
}

function saveGoals() {
  localStorage.setItem(STORAGE_KEY_GOALS, JSON.stringify(goals));
}

function saveBudgets() {
  localStorage.setItem(STORAGE_KEY_BUDGETS, JSON.stringify(budgets));
}

function getDefaultGoals() {
  return [
    {
      id: 'g-1',
      name: '🛡️ กองทุนสำรองฉุกเฉิน 6 เดือน',
      target: 120000,
      current: 75000,
      icon: '🛡️',
      deadline: '2026-12-31'
    },
    {
      id: 'g-2',
      name: '✈️ ทริปท่องเที่ยวพักผ่อนสิ้นปี',
      target: 45000,
      current: 30000,
      icon: '✈️',
      deadline: '2026-12-15'
    },
    {
      id: 'g-3',
      name: '🏡 เงินดาวน์ที่อยู่อาศัยในฝัน',
      target: 350000,
      current: 110000,
      icon: '🏡',
      deadline: '2028-06-30'
    }
  ];
}

function loadSampleData(shouldRender = true) {
  const now = currentSelectedDate;
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  transactions = [
    { id: 's1', type: 'income', category: 'salary', amount: 48000, date: `${year}-${month}-01`, frameworkTag: 'income', note: 'เงินเดือนประจำ' },
    { id: 's2', type: 'income', category: 'freelance', amount: 8500, date: `${year}-${month}-12`, frameworkTag: 'income', note: 'รับงานออกแบบกราฟิก' },
    { id: 's3', type: 'expense', category: 'housing', amount: 9500, date: `${year}-${month}-02`, frameworkTag: 'needs', note: 'ค่าเช่าห้องพัก + ส่วนกลาง' },
    { id: 's4', type: 'expense', category: 'food', amount: 6800, date: `${year}-${month}-05`, frameworkTag: 'needs', note: 'ค่าอาหาร & ซื้อของสดเข้าตู้เย็น' },
    { id: 's5', type: 'expense', category: 'transport', amount: 2800, date: `${year}-${month}-07`, frameworkTag: 'needs', note: 'เติมน้ำมัน & บัตร BTS' },
    { id: 's6', type: 'expense', category: 'utilities', amount: 1850, date: `${year}-${month}-10`, frameworkTag: 'needs', note: 'ค่าน้ำ ค่าไฟ อินเทอร์เน็ต' },
    { id: 's7', type: 'expense', category: 'insurance', amount: 2200, date: `${year}-${month}-15`, frameworkTag: 'needs', note: 'ประกันสุขภาพคุ้มครองโรคร้าย' },
    { id: 's8', type: 'expense', category: 'dining_out', amount: 2400, date: `${year}-${month}-08`, frameworkTag: 'wants', note: 'ชาบู & กินเลี้ยงฉลองงานเสร็จ' },
    { id: 's9', type: 'expense', category: 'shopping', amount: 2150, date: `${year}-${month}-14`, frameworkTag: 'wants', note: 'เสื้อผ้าใส่ทำงาน' },
    { id: 's10', type: 'expense', category: 'subscriptions', amount: 420, date: `${year}-${month}-16`, frameworkTag: 'wants', note: 'Netflix & Spotify' },
    { id: 's11', type: 'savings', category: 'emergency_fund', amount: 5000, date: `${year}-${month}-02`, frameworkTag: 'savings', note: 'ออมเข้ากองทุนฉุกเฉิน' },
    { id: 's12', type: 'savings', category: 'dca_funds', amount: 7000, date: `${year}-${month}-03`, frameworkTag: 'savings', note: 'DCA กองทุนรวมดัชนี S&P 500' }
  ];

  saveTransactions();
  if (shouldRender) {
    renderAll();
    showToast('โหลดข้อมูลตัวอย่างเรียบร้อยแล้ว!');
  }
}

// --- Month Navigation ---
function updateMonthDisplay() {
  const y = currentSelectedDate.getFullYear();
  const m = currentSelectedDate.getMonth();
  document.getElementById('currentMonthLabel').textContent = `${THAI_MONTHS[m]} ${y}`;
}

function changeMonth(delta) {
  currentSelectedDate.setMonth(currentSelectedDate.getMonth() + delta);
  updateMonthDisplay();
  renderAll();
}

function getSelectedYearMonthKey() {
  const y = currentSelectedDate.getFullYear();
  const m = String(currentSelectedDate.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

// --- Populate UI Selects ---
function populateCategorySelects() {
  const modalCategory = document.getElementById('txCategory');
  const filterCategory = document.getElementById('txCategoryFilter');
  const currentType = document.getElementById('txType').value;

  // Modal Category select based on current selected type
  modalCategory.innerHTML = '';
  const list = CATEGORIES[currentType] || [];
  list.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    modalCategory.appendChild(opt);
  });

  // Filter Category select (all expense & savings & income categories)
  filterCategory.innerHTML = '<option value="all">ทุกหมวดหมู่</option>';
  ['income', 'expense', 'savings'].forEach(typeKey => {
    const group = document.createElement('optgroup');
    group.label = typeKey === 'income' ? '--- รายรับ ---' : typeKey === 'expense' ? '--- รายจ่าย ---' : '--- เงินออม ---';
    CATEGORIES[typeKey].forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name;
      group.appendChild(opt);
    });
    filterCategory.appendChild(group);
  });
}

function getCategoryName(catId) {
  for (const type in CATEGORIES) {
    const found = CATEGORIES[type].find(c => c.id === catId);
    if (found) return found.name;
  }
  return catId;
}

// --- Filtering & Computation ---
function getMonthTransactions() {
  const ym = getSelectedYearMonthKey();
  return transactions.filter(t => t.date && t.date.startsWith(ym));
}

function computeStats(monthTx) {
  let income = 0;
  let expense = 0;
  let savings = 0;
  let needs = 0;
  let wants = 0;

  monthTx.forEach(t => {
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') {
      income += amt;
    } else if (t.type === 'expense') {
      expense += amt;
      if (t.frameworkTag === 'needs') needs += amt;
      else if (t.frameworkTag === 'wants') wants += amt;
      else if (t.frameworkTag === 'savings') savings += amt;
    } else if (t.type === 'savings') {
      savings += amt;
    }
  });

  const netBalance = income - expense - savings;
  const savingsRate = income > 0 ? ((savings / income) * 100) : 0;
  const expenseRatio = income > 0 ? ((expense / income) * 100) : 0;

  return {
    income,
    expense,
    savings,
    needs,
    wants,
    netBalance,
    savingsRate,
    expenseRatio
  };
}

// --- Render Functions ---
function renderAll() {
  const monthTx = getMonthTransactions();
  const stats = computeStats(monthTx);

  renderKPIs(stats, monthTx);
  render503020(stats);
  renderCharts(monthTx);
  renderTransactionsTable();
  renderGoals();
  renderBudgets(monthTx);
  renderKidsTracker();
  lucide.createIcons();
}

function formatMoney(num) {
  return '฿' + (Number(num) || 0).toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function renderKPIs(stats, monthTx) {
  document.getElementById('statIncome').textContent = formatMoney(stats.income);
  document.getElementById('statExpense').textContent = formatMoney(stats.expense);
  document.getElementById('statBalance').textContent = formatMoney(stats.netBalance);
  document.getElementById('statSavingsRate').textContent = `${Math.round(stats.savingsRate)}%`;

  // Income count
  const incCount = monthTx.filter(t => t.type === 'income').length;
  document.getElementById('incomeCount').textContent = `${incCount} รายการ`;

  // Expense ratio
  document.getElementById('expenseRatio').textContent = `${Math.round(stats.expenseRatio)}%`;

  // Net Balance status
  const balEl = document.getElementById('balanceStatusText');
  if (stats.netBalance >= 0) {
    balEl.textContent = 'กระแสเงินสดเป็นบวก (+)';
    balEl.className = 'font-medium text-emerald-600';
  } else {
    balEl.textContent = 'กระแสเงินสดติดลบ (-) ระวังการใช้จ่าย';
    balEl.className = 'font-medium text-rose-600';
  }

  // Savings bar
  const sBar = document.getElementById('savingsRateBar');
  const cappedSavingsPercent = Math.min(Math.max(stats.savingsRate, 0), 100);
  sBar.style.width = `${cappedSavingsPercent}%`;
  sBar.className = stats.savingsRate >= 20 ? 'bg-emerald-500 h-1.5 rounded-full' : 'bg-amber-500 h-1.5 rounded-full';

  // Financial health card
  const badge = document.getElementById('healthGradeBadge');
  const advice = document.getElementById('healthAdviceText');

  if (stats.income === 0) {
    badge.textContent = 'รอข้อมูลรายรับ';
    badge.className = 'text-xs px-2 py-0.5 rounded-full bg-slate-400 text-white';
    advice.textContent = 'ยังไม่มีการบันทึกรายรับในเดือนนี้ เริ่มต้นบันทึกเงินเดือนหรือรายรับเพื่อประเมินผล';
  } else if (stats.savingsRate >= 25 && stats.netBalance >= 0) {
    badge.textContent = 'ระดับดีเยี่ยม (A+)';
    badge.className = 'text-xs px-2 py-0.5 rounded-full bg-emerald-600 text-white';
    advice.textContent = 'สุดยอดมาก! คุณออมเงินได้มากกว่า 25% ของรายได้ และคุมค่าใช้จ่ายได้ดีเยี่ยม มีความมั่นคงสูง';
  } else if (stats.savingsRate >= 15 && stats.netBalance >= 0) {
    badge.textContent = 'ระดับดี (B)';
    badge.className = 'text-xs px-2 py-0.5 rounded-full bg-blue-600 text-white';
    advice.textContent = 'การเงินอยู่ในเกณฑ์แข็งแรง ควบคุมค่าใช้จ่ายได้ดี พยายามขยับสัดส่วนการออม/ลงทุนให้แตะ 20%';
  } else if (stats.netBalance >= 0) {
    badge.textContent = 'ระดับพอใช้ (C)';
    badge.className = 'text-xs px-2 py-0.5 rounded-full bg-amber-500 text-white';
    advice.textContent = 'มีเงินเหลือเล็กน้อย แต่สัดส่วนเงินออมยังต่ำกว่าเกณฑ์ แนะนำให้ทบทวนหมวดหมู่ Wants เพื่อลดค่าใช้จ่ายฟุ่มเฟือย';
  } else {
    badge.textContent = 'ต้องระวังเร่งด่วน (D)';
    badge.className = 'text-xs px-2 py-0.5 rounded-full bg-rose-600 text-white';
    advice.textContent = 'กระแสเงินสดติดลบ! รายจ่ายมากกว่ารายรับ ควรหยุดค่าใช้จ่ายหมวดฟุ่มเฟือยชั่วคราวและตรวจสอบหนี้สิน';
  }
}

function render503020(stats) {
  const income = stats.income;
  document.getElementById('totalIncomeFor503020').textContent = formatMoney(income);

  // Targets
  const targetNeeds = income * 0.50;
  const targetWants = income * 0.30;
  const targetSavings = income * 0.20;

  // Actuals
  const actualNeeds = stats.needs;
  const actualWants = stats.wants;
  const actualSavings = stats.savings;

  // Percentages relative to income
  const pctNeeds = income > 0 ? (actualNeeds / income) * 100 : 0;
  const pctWants = income > 0 ? (actualWants / income) * 100 : 0;
  const pctSavings = income > 0 ? (actualSavings / income) * 100 : 0;

  // Dashboard Overview 50/30/20 card
  document.getElementById('needsRatioLabel').textContent = `${formatMoney(actualNeeds)} (${Math.round(pctNeeds)}%)`;
  document.getElementById('wantsRatioLabel').textContent = `${formatMoney(actualWants)} (${Math.round(pctWants)}%)`;
  document.getElementById('savingsRatioLabel').textContent = `${formatMoney(actualSavings)} (${Math.round(pctSavings)}%)`;

  const needsBar = document.getElementById('needsProgressBar');
  const wantsBar = document.getElementById('wantsProgressBar');
  const savingsBar = document.getElementById('savingsProgressBar');

  needsBar.style.width = `${Math.min(pctNeeds, 100)}%`;
  wantsBar.style.width = `${Math.min(pctWants, 100)}%`;
  savingsBar.style.width = `${Math.min(pctSavings, 100)}%`;

  // Status limits text
  document.getElementById('needsLimitStatus').textContent = pctNeeds > 50 ? '⚠️ เกินเกณฑ์ 50%' : '✅ ปกติ';
  document.getElementById('wantsLimitStatus').textContent = pctWants > 30 ? '⚠️ เกินเกณฑ์ 30%' : '✅ ปกติ';
  document.getElementById('savingsLimitStatus').textContent = pctSavings >= 20 ? '✅ บรรลุเป้าหมาย' : '💡 ต่ำกว่า 20%';

  // Tab 3 Buckets
  document.getElementById('bucketNeedsActual').textContent = formatMoney(actualNeeds);
  document.getElementById('bucketNeedsBudget').textContent = formatMoney(targetNeeds);
  document.getElementById('bucketNeedsBar').style.width = `${Math.min(pctNeeds * 2, 100)}%`; // Relative to 50% max

  document.getElementById('bucketWantsActual').textContent = formatMoney(actualWants);
  document.getElementById('bucketWantsBudget').textContent = formatMoney(targetWants);
  document.getElementById('bucketWantsBar').style.width = `${Math.min(pctWants * (100 / 30), 100)}%`;

  document.getElementById('bucketSavingsActual').textContent = formatMoney(actualSavings);
  document.getElementById('bucketSavingsBudget').textContent = formatMoney(targetSavings);
  document.getElementById('bucketSavingsBar').style.width = `${Math.min(pctSavings * (100 / 20), 100)}%`;

  // Badges
  const b1Badge = document.getElementById('bucket1StatusBadge');
  b1Badge.textContent = pctNeeds > 50 ? 'เกินเป้าหมาย 50%' : 'อยู่ในเกณฑ์';
  b1Badge.className = pctNeeds > 50 ? 'text-xs font-semibold text-rose-600' : 'text-xs font-semibold text-emerald-600';

  const b2Badge = document.getElementById('bucket2StatusBadge');
  b2Badge.textContent = pctWants > 30 ? 'เกินเป้าหมาย 30%' : 'อยู่ในเกณฑ์';
  b2Badge.className = pctWants > 30 ? 'text-xs font-semibold text-rose-600' : 'text-xs font-semibold text-emerald-600';

  const b3Badge = document.getElementById('bucket3StatusBadge');
  b3Badge.textContent = pctSavings >= 20 ? 'บรรลุเป้า 20%+' : 'ยังไม่ถึงเกณฑ์';
  b3Badge.className = pctSavings >= 20 ? 'text-xs font-semibold text-emerald-600' : 'text-xs font-semibold text-amber-600';
}

function renderCharts(monthTx) {
  // Aggregate expenses by category
  const expenseTx = monthTx.filter(t => t.type === 'expense');
  const catTotals = {};

  expenseTx.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
  });

  const labels = Object.keys(catTotals).map(cId => getCategoryName(cId).replace(/^.*? /, ''));
  const data = Object.values(catTotals);

  const noDataEl = document.getElementById('noCategoryData');
  const canvas = document.getElementById('categoryChart');

  if (data.length === 0) {
    noDataEl.classList.remove('hidden');
    canvas.classList.add('hidden');
    if (categoryChartInstance) {
      categoryChartInstance.destroy();
      categoryChartInstance = null;
    }
    return;
  }

  noDataEl.classList.add('hidden');
  canvas.classList.remove('hidden');

  const palette = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#06b6d4', '#ec4899', '#14b8a6', '#f97316', '#6366f1',
    '#84cc16', '#64748b'
  ];

  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  const ctx = canvas.getContext('2d');
  categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: palette.slice(0, labels.length),
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 10,
            font: { family: 'Prompt', size: 11 },
            padding: 8
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const val = context.raw;
              const total = data.reduce((a, b) => a + b, 0);
              const pct = Math.round((val / total) * 100);
              return ` ${context.label}: ฿${val.toLocaleString()} (${pct}%)`;
            }
          }
        }
      },
      cutout: '65%'
    }
  });
}

function renderTransactionsTable() {
  const monthTx = getMonthTransactions();
  const search = document.getElementById('txSearchInput').value.toLowerCase().trim();
  const typeFilter = document.getElementById('txTypeFilter').value;
  const categoryFilter = document.getElementById('txCategoryFilter').value;

  const filtered = monthTx.filter(t => {
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
    if (search) {
      const catName = getCategoryName(t.category).toLowerCase();
      const note = (t.note || '').toLowerCase();
      if (!catName.includes(search) && !note.includes(search)) return false;
    }
    return true;
  });

  // Sort descending by date
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  const tbody = document.getElementById('transactionTableBody');
  const emptyNotice = document.getElementById('emptyTransactionNotice');

  tbody.innerHTML = '';
  if (filtered.length === 0) {
    emptyNotice.classList.remove('hidden');
  } else {
    emptyNotice.classList.add('hidden');
    filtered.forEach(t => {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-slate-50 transition border-b border-slate-100';

      const typeBadge = t.type === 'income'
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">รายรับ</span>'
        : t.type === 'expense'
        ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">รายจ่าย</span>'
        : '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">ออม/ลงทุน</span>';

      const tagBadge = t.frameworkTag === 'needs'
        ? '<span class="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">Needs (50%)</span>'
        : t.frameworkTag === 'wants'
        ? '<span class="text-[11px] font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">Wants (30%)</span>'
        : t.frameworkTag === 'savings'
        ? '<span class="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Savings (20%)</span>'
        : '-';

      const amountColor = t.type === 'income' ? 'text-emerald-600 font-bold' : t.type === 'expense' ? 'text-rose-600 font-bold' : 'text-blue-600 font-bold';
      const amountPrefix = t.type === 'income' ? '+' : '-';

      tr.innerHTML = `
        <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">${t.date}</td>
        <td class="py-3 px-4 font-medium text-slate-800">
          <div class="flex items-center gap-1.5">
            <span>${getCategoryName(t.category)}</span>
          </div>
        </td>
        <td class="py-3 px-4 text-slate-600 text-xs">
          ${t.note ? escapeHTML(t.note) : '<span class="text-slate-300">-</span>'}
        </td>
        <td class="py-3 px-4">${tagBadge}</td>
        <td class="py-3 px-4 text-right font-mono text-sm ${amountColor}">
          ${amountPrefix}฿${Number(t.amount).toLocaleString()}
        </td>
        <td class="py-3 px-4 text-center">
          <div class="flex items-center justify-center gap-1">
            <button onclick="editTransaction('${t.id}')" class="p-1 text-slate-400 hover:text-indigo-600 rounded transition" title="แก้ไข">
              <i data-lucide="edit-3" class="w-4 h-4"></i>
            </button>
            <button onclick="deleteTransaction('${t.id}')" class="p-1 text-slate-400 hover:text-rose-600 rounded transition" title="ลบ">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Dashboard Recent list (top 3)
  const recentList = document.getElementById('dashboardRecentList');
  recentList.innerHTML = '';
  const top3 = [...monthTx].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);

  if (top3.length === 0) {
    recentList.innerHTML = '<p class="text-xs text-slate-400 py-2 text-center">ยังไม่มีรายการ</p>';
  } else {
    top3.forEach(t => {
      const item = document.createElement('div');
      item.className = 'flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-none';
      const amtColor = t.type === 'income' ? 'text-emerald-600' : 'text-slate-700';
      const prefix = t.type === 'income' ? '+' : '-';
      item.innerHTML = `
        <div class="truncate pr-2">
          <span class="font-medium text-slate-800">${getCategoryName(t.category)}</span>
          <span class="text-slate-400 text-[11px] block">${t.date} ${t.note ? '• ' + escapeHTML(t.note) : ''}</span>
        </div>
        <span class="font-bold font-mono ${amtColor}">${prefix}฿${Number(t.amount).toLocaleString()}</span>
      `;
      recentList.appendChild(item);
    });
  }
}

function renderGoals() {
  const container = document.getElementById('goalsGrid');
  container.innerHTML = '';

  if (goals.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
        <i data-lucide="target" class="w-12 h-12 mx-auto mb-2 text-slate-300 stroke-1"></i>
        <p class="font-medium text-slate-600">ยังไม่มีเป้าหมายทางการเงิน</p>
        <p class="text-xs text-slate-400 mt-1">กด "เพิ่มเป้าหมายใหม่" เพื่อกำหนดเป้าหมายการออมของคุณ</p>
      </div>
    `;
    // Update Top Goal in Dashboard
    document.getElementById('topGoalTitle').textContent = 'ยังไม่มีเป้าหมาย';
    document.getElementById('topGoalPercent').textContent = '0%';
    document.getElementById('topGoalProgress').style.width = '0%';
    document.getElementById('topGoalCurrent').textContent = '฿0';
    document.getElementById('topGoalTarget').textContent = '฿0';
    return;
  }

  // Set Top Goal on Dashboard (first goal)
  const top = goals[0];
  const topPct = top.target > 0 ? Math.min(Math.round((top.current / top.target) * 100), 100) : 0;
  document.getElementById('topGoalIcon').textContent = top.icon || '🎯';
  document.getElementById('topGoalTitle').textContent = top.name;
  document.getElementById('topGoalPercent').textContent = `${topPct}%`;
  document.getElementById('topGoalProgress').style.width = `${topPct}%`;
  document.getElementById('topGoalCurrent').textContent = formatMoney(top.current);
  document.getElementById('topGoalTarget').textContent = formatMoney(top.target);

  // Render all goals
  goals.forEach(g => {
    const pct = g.target > 0 ? Math.min(Math.round((g.current / g.target) * 100), 100) : 0;
    const remaining = Math.max(g.target - g.current, 0);

    const card = document.createElement('div');
    card.className = 'bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between';

    card.innerHTML = `
      <div>
        <div class="flex items-start justify-between mb-3">
          <div class="flex items-center gap-3">
            <span class="text-2xl p-2 bg-slate-50 rounded-xl border border-slate-100">${g.icon || '🎯'}</span>
            <div>
              <h4 class="font-bold text-slate-900 text-sm sm:text-base">${escapeHTML(g.name)}</h4>
              <p class="text-xs text-slate-400">กำหนด: ${g.deadline || 'ไม่ระบุ'}</p>
            </div>
          </div>
          <span class="text-xs font-bold px-2 py-0.5 rounded-full ${pct >= 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}">${pct}%</span>
        </div>

        <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden my-3">
          <div class="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
        </div>

        <div class="flex justify-between text-xs text-slate-500">
          <span>สะสมแล้ว: <b class="text-slate-800">${formatMoney(g.current)}</b></span>
          <span>เป้าหมาย: <b class="text-slate-800">${formatMoney(g.target)}</b></span>
        </div>

        <div class="mt-2 text-xs text-slate-400 text-right">
          ${pct >= 100 ? '<span class="text-emerald-600 font-semibold">🎉 บรรลุเป้าหมายแล้ว!</span>' : `ยังขาดอีก ${formatMoney(remaining)}`}
        </div>
      </div>

      <div class="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <button onclick="quickAddGoalMoney('${g.id}')" class="font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
          <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i> เติมเงินออม
        </button>
        <div class="flex items-center gap-2">
          <button onclick="editGoal('${g.id}')" class="text-slate-400 hover:text-indigo-600" title="แก้ไข"><i data-lucide="edit-3" class="w-4 h-4"></i></button>
          <button onclick="deleteGoal('${g.id}')" class="text-slate-400 hover:text-rose-600" title="ลบ"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderBudgets(monthTx) {
  const container = document.getElementById('budgetProgressContainer');
  container.innerHTML = '';

  const expenseTx = monthTx.filter(t => t.type === 'expense');
  const catTotals = {};
  expenseTx.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount);
  });

  const budgetKeys = Object.keys(budgets);
  if (budgetKeys.length === 0) {
    container.innerHTML = '<p class="col-span-full text-xs text-slate-400 text-center py-4">ยังไม่ได้ตั้งงบประมาณรายหมวด กด "ตั้งค่างบประมาณ" เพื่อกำหนด</p>';
    return;
  }

  budgetKeys.forEach(catId => {
    const limit = budgets[catId];
    if (!limit || limit <= 0) return;

    const actual = catTotals[catId] || 0;
    const pct = Math.round((actual / limit) * 100);
    const isOver = actual > limit;

    const item = document.createElement('div');
    item.className = 'p-3.5 rounded-xl border ' + (isOver ? 'border-rose-300 bg-rose-50/50' : 'border-slate-200 bg-slate-50/50');

    item.innerHTML = `
      <div class="flex justify-between items-center text-xs mb-1.5">
        <span class="font-semibold text-slate-800">${getCategoryName(catId)}</span>
        <span class="font-bold ${isOver ? 'text-rose-600' : 'text-slate-700'}">${pct}%</span>
      </div>
      <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
        <div class="${isOver ? 'bg-rose-500' : pct > 80 ? 'bg-amber-500' : 'bg-indigo-600'} h-2 rounded-full transition-all" style="width: ${Math.min(pct, 100)}%"></div>
      </div>
      <div class="flex justify-between text-[11px] text-slate-500 mt-1.5">
        <span>ใช้ไป: <b>${formatMoney(actual)}</b></span>
        <span>งบ: <b>${formatMoney(limit)}</b></span>
      </div>
    `;
    container.appendChild(item);
  });
}

// --- Event Listeners & Modals ---
function initEventListeners() {
  // Month controls
  document.getElementById('btnPrevMonth').addEventListener('click', () => changeMonth(-1));
  document.getElementById('btnNextMonth').addEventListener('click', () => changeMonth(1));

  // Tab Navigation
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('.nav-tab-link').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('btnView503020').addEventListener('click', () => switchTab('framework503020'));

  // Transaction Modal Open/Close
  const txModal = document.getElementById('transactionModal');
  const openModal = () => {
    resetTxForm();
    txModal.classList.remove('hidden');
  };
  const closeModal = () => txModal.classList.add('hidden');

  document.getElementById('btnOpenAddModal').addEventListener('click', openModal);
  document.getElementById('btnOpenAddModal2').addEventListener('click', openModal);
  document.getElementById('btnCloseTxModal').addEventListener('click', closeModal);
  document.getElementById('btnCancelTxModal').addEventListener('click', closeModal);

  // Kids Growth Tracker Listeners
  const btnAmni = document.getElementById('btnQuickAddAmni');
  if (btnAmni) btnAmni.addEventListener('click', () => openAddModalForKid('อัมนี'));
  const btnAlya = document.getElementById('btnQuickAddAlya');
  if (btnAlya) btnAlya.addEventListener('click', () => openAddModalForKid('อัลยา'));

  const selAmni = document.getElementById('btnSelectKidAmni');
  if (selAmni) selAmni.addEventListener('click', () => setKidTagInModal('อัมนี'));
  const selAlya = document.getElementById('btnSelectKidAlya');
  if (selAlya) selAlya.addEventListener('click', () => setKidTagInModal('อัลยา'));
  const clrKid = document.getElementById('btnClearKid');
  if (clrKid) clrKid.addEventListener('click', () => setKidTagInModal(''));

  const searchKid = document.getElementById('kidsSearchInput');
  if (searchKid) searchKid.addEventListener('input', renderKidsTransactionsTable);
  const catKid = document.getElementById('kidsCategoryFilter');
  if (catKid) catKid.addEventListener('change', renderKidsTransactionsTable);

  // Type buttons inside Transaction modal
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.type-btn').forEach(b => {
        b.className = 'type-btn p-2 rounded-xl border border-slate-200 text-center font-medium hover:bg-slate-50 transition';
      });
      const t = btn.dataset.type;
      document.getElementById('txType').value = t;

      if (t === 'income') {
        btn.className = 'type-btn active p-2 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 font-bold text-center transition';
        document.getElementById('frameworkTagContainer').classList.add('hidden');
      } else if (t === 'expense') {
        btn.className = 'type-btn active p-2 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-700 font-bold text-center transition';
        document.getElementById('frameworkTagContainer').classList.remove('hidden');
      } else {
        btn.className = 'type-btn active p-2 rounded-xl border-2 border-blue-500 bg-blue-50 text-blue-700 font-bold text-center transition';
        document.getElementById('frameworkTagContainer').classList.remove('hidden');
      }

      populateCategorySelects();
      syncFrameworkTagWithCategory();
    });
  });

  // Category change in modal auto-selects default 50/30/20 tag
  document.getElementById('txCategory').addEventListener('change', syncFrameworkTagWithCategory);

  // Transaction Form Submit
  document.getElementById('txForm').addEventListener('submit', (e) => {
    e.preventDefault();
    handleTxSubmit();
  });

  // Filter Listeners
  document.getElementById('txSearchInput').addEventListener('input', renderTransactionsTable);
  document.getElementById('txTypeFilter').addEventListener('change', renderTransactionsTable);
  document.getElementById('txCategoryFilter').addEventListener('change', renderTransactionsTable);

  // Goal Modal Open/Close
  const goalModal = document.getElementById('goalModal');
  document.getElementById('btnOpenAddGoalModal').addEventListener('click', () => {
    resetGoalForm();
    goalModal.classList.remove('hidden');
  });
  document.getElementById('btnCloseGoalModal').addEventListener('click', () => goalModal.classList.add('hidden'));
  document.getElementById('btnCancelGoalModal').addEventListener('click', () => goalModal.classList.add('hidden'));

  document.getElementById('goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    handleGoalSubmit();
  });

  // Budget Modal
  const budgetModal = document.getElementById('budgetModal');
  document.getElementById('btnOpenBudgetModal').addEventListener('click', openBudgetModal);
  document.getElementById('btnCloseBudgetModal').addEventListener('click', () => budgetModal.classList.add('hidden'));
  document.getElementById('btnCancelBudgetModal').addEventListener('click', () => budgetModal.classList.add('hidden'));
  document.getElementById('budgetForm').addEventListener('submit', handleBudgetSubmit);

  // Quick Express Bar (Zendai Replacement)
  const quickForm = document.getElementById('quickExpressForm');
  if (quickForm) {
    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleQuickExpressSubmit();
    });
  }

  // Voice Recognition
  const btnVoice = document.getElementById('btnVoiceInput');
  if (btnVoice) {
    btnVoice.addEventListener('click', toggleVoiceDictation);
  }

  // Settings & Actions
  document.getElementById('btnLoadSampleData').addEventListener('click', () => {
    if (confirm('ต้องการโหลดข้อมูลตัวอย่างสำหรับเดือนนี้หรือไม่?')) {
      loadSampleData(true);
    }
  });

  // Smart Import Modal
  const smartImportModal = document.getElementById('smartImportModal');
  const openSmartImport = () => {
    document.getElementById('smartImportDefaultDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('smartImportPreviewContainer').classList.add('hidden');
    document.getElementById('btnConfirmSmartImport').disabled = true;
    document.getElementById('smartImportSummaryText').textContent = '';
    smartImportModal.classList.remove('hidden');
    lucide.createIcons();
  };
  const closeSmartImport = () => smartImportModal.classList.add('hidden');

  document.getElementById('btnOpenSmartImportModal').addEventListener('click', openSmartImport);
  const btnSettingsImport = document.getElementById('btnOpenSmartImportFromSettings');
  if (btnSettingsImport) btnSettingsImport.addEventListener('click', openSmartImport);
  document.getElementById('btnCloseSmartImportModal').addEventListener('click', closeSmartImport);
  document.getElementById('btnCancelSmartImport').addEventListener('click', closeSmartImport);
  document.getElementById('btnParseSmartText').addEventListener('click', handleSmartParse);
  document.getElementById('zendaiCsvFileInput').addEventListener('change', handleZendaiCsvUpload);
  document.getElementById('selectAllParsed').addEventListener('change', toggleSelectAllParsed);
  document.getElementById('btnConfirmSmartImport').addEventListener('click', confirmSmartImport);

  document.getElementById('btnClearAllData').addEventListener('click', () => {
    if (confirm('คุณแน่ใจหรือไม่ว่าต้องการล้างข้อมูลทั้งหมด? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
      transactions = [];
      goals = [];
      budgets = {};
      saveTransactions();
      saveGoals();
      saveBudgets();
      localStorage.setItem('smart_money_initialized', 'true');
      // เก็บ Cloud API URL ไว้ ไม่ให้หลุด
      if (!localStorage.getItem(STORAGE_KEY_CLOUD_URL)) {
        localStorage.setItem(STORAGE_KEY_CLOUD_URL, DEFAULT_CLOUD_API_URL);
      }
      renderAll();
      showToast('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว');
    }
  });

  document.getElementById('btnExportCSV').addEventListener('click', exportToCSV);
  document.getElementById('btnExportJSON').addEventListener('click', exportToJSON);
  document.getElementById('importJSONInput').addEventListener('change', importFromJSON);

  const btnZendai = document.getElementById('btnImportZendaiOneClick');
  if (btnZendai) {
    btnZendai.addEventListener('click', () => {
      if (window.ZENDAI_DATA && Array.isArray(window.ZENDAI_DATA)) {
        if (confirm(`พบประวัติเซนไดบิล & Google Keep รวม ${window.ZENDAI_DATA.length.toLocaleString()} รายการ (2024 - 2026)\n\nคุณต้องการนำเข้าข้อมูลทั้งหมดเข้าสู่ Smart Money ทันทีใช่หรือไม่?`)) {
          const existingIds = new Set(transactions.map(t => t.id));
          let count = 0;
          window.ZENDAI_DATA.forEach(item => {
            if (!existingIds.has(item.id)) {
              transactions.push(item);
              existingIds.add(item.id);
              count++;
            }
          });
          transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
          saveTransactions();
          renderAll();
          showToast(`🎉 นำเข้าข้อมูลทั้งหมด ${count.toLocaleString()} รายการเรียบร้อยแล้ว!`);
          // เปลี่ยนไปหน้า Dashboard
          const dashBtn = document.querySelector('[data-tab="dashboard"]');
          if (dashBtn) dashBtn.click();
        }
      } else {
        alert('ไม่พบข้อมูลเซนได กรุณาตรวจสอบไฟล์');
      }
    });
  }
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-pane').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.nav-tab').forEach(b => {
    b.classList.remove('active', 'text-emerald-700', 'bg-emerald-50');
    b.classList.add('text-slate-600');
    if (b.dataset.tab === tabId) {
      b.classList.add('active', 'text-emerald-700', 'bg-emerald-50');
      b.classList.remove('text-slate-600');
    }
  });

  const targetPane = document.getElementById(`tab-${tabId}`);
  if (targetPane) {
    targetPane.classList.remove('hidden');
  }

  // If switched to dashboard or transactions, trigger chart re-render
  if (tabId === 'dashboard') {
    renderCharts(getMonthTransactions());
  }
  lucide.createIcons();
}

function syncFrameworkTagWithCategory() {
  const type = document.getElementById('txType').value;
  const catId = document.getElementById('txCategory').value;
  const tagSelect = document.getElementById('txFrameworkTag');

  if (type === 'income') {
    tagSelect.value = 'income';
    return;
  }

  const list = CATEGORIES[type] || [];
  const found = list.find(c => c.id === catId);
  if (found && found.defaultTag) {
    tagSelect.value = found.defaultTag;
  }
}

function resetTxForm() {
  document.getElementById('txId').value = '';
  document.getElementById('txAmount').value = '';
  document.getElementById('txNote').value = '';
  setKidTagInModal('');
  
  // Set default date to today
  const todayStr = new Date().toISOString().split('T')[0];
  document.getElementById('txDate').value = todayStr;
  
  // Default to Expense
  document.querySelector('.type-btn[data-type="expense"]').click();
  document.getElementById('modalTxTitle').innerHTML = '<i data-lucide="plus-circle" class="w-5 h-5 text-emerald-600"></i> บันทึกรายการใหม่';
  lucide.createIcons();
}

function handleTxSubmit() {
  const id = document.getElementById('txId').value || 'tx_' + Date.now();
  const type = document.getElementById('txType').value;
  const amount = parseFloat(document.getElementById('txAmount').value);
  const date = document.getElementById('txDate').value;
  const category = document.getElementById('txCategory').value;
  const frameworkTag = type === 'income' ? 'income' : document.getElementById('txFrameworkTag').value;
  let note = document.getElementById('txNote').value.trim();

  if (!amount || amount <= 0 || !date) {
    alert('กรุณากรอกจำนวนเงินและวันที่ให้ถูกต้อง');
    return;
  }

  // จัดการแท็กของลูกรัก
  const kidTagInput = document.getElementById('txKidTag');
  const kidTag = kidTagInput ? kidTagInput.value : '';
  let tag = kidTag || (note.includes('อัมนี') ? 'อัมนี' : note.includes('อัลยา') ? 'อัลยา' : '');

  if (kidTag && !note.includes(kidTag)) {
    note = `${note} #${kidTag}`.trim();
  }

  const existingIdx = transactions.findIndex(t => t.id === id);
  const newTx = { id, type, amount, date, category, frameworkTag, note, tag };

  if (existingIdx >= 0) {
    transactions[existingIdx] = newTx;
    showToast('แก้ไขรายการสำเร็จ');
  } else {
    transactions.push(newTx);
    showToast(kidTag ? `บันทึกรายการของ [น้อง${kidTag}] สำเร็จ 💖` : 'บันทึกรายการสำเร็จ');
  }

  saveTransactions();
  document.getElementById('transactionModal').classList.add('hidden');
  renderAll();
}

// Window scope for onclick attributes
window.editTransaction = function(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  document.getElementById('txId').value = tx.id;
  document.getElementById('txAmount').value = tx.amount;
  document.getElementById('txDate').value = tx.date ? tx.date.substring(0, 10) : '';
  document.getElementById('txNote').value = tx.note || '';

  // Trigger type button
  const typeBtn = document.querySelector(`.type-btn[data-type="${tx.type}"]`);
  if (typeBtn) typeBtn.click();

  document.getElementById('txCategory').value = tx.category;
  document.getElementById('txFrameworkTag').value = tx.frameworkTag || 'needs';

  const kid = getKidFromTx(tx);
  setKidTagInModal(kid || '');

  document.getElementById('modalTxTitle').innerHTML = '<i data-lucide="edit-3" class="w-5 h-5 text-indigo-600"></i> แก้ไขรายการ';
  document.getElementById('transactionModal').classList.remove('hidden');
  lucide.createIcons();
};

window.deleteTransaction = function(id) {
  if (confirm('คุณต้องการลบรายการนี้ใช่หรือไม่?')) {
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    renderAll();
    showToast('กำลังลบรายการออกจาก Google Sheets...');

    const apiUrl = localStorage.getItem('smart_money_cloud_api_url') || DEFAULT_CLOUD_API_URL;
    if (apiUrl) {
      fetch(`${apiUrl}?action=deleteTx&id=${encodeURIComponent(id)}`)
        .then(r => r.json())
        .then(res => {
          if (res && res.status === 'success') {
            showToast('ลบรายการออกจาก Google Sheets ถาวรแล้ว ✅');
          } else {
            showToast('ลบรายการในเครื่องแล้ว (ไม่พบในชีต)');
          }
        })
        .catch(() => {
          showToast('ลบรายการในเครื่องแล้ว (ซิงค์ลบในชีตไม่สำเร็จ)');
        });
    }
  }
};

// --- Goals Logic ---
function resetGoalForm() {
  document.getElementById('goalId').value = '';
  document.getElementById('goalName').value = '';
  document.getElementById('goalTarget').value = '';
  document.getElementById('goalCurrent').value = '0';
  document.getElementById('goalIcon').value = '🎯';
  document.getElementById('goalDeadline').value = '';
  document.getElementById('modalGoalTitle').innerHTML = '<i data-lucide="target" class="w-5 h-5 text-emerald-600"></i> เพิ่มเป้าหมายการเงิน';
  lucide.createIcons();
}

function handleGoalSubmit() {
  const id = document.getElementById('goalId').value || 'goal_' + Date.now();
  const name = document.getElementById('goalName').value.trim();
  const target = parseFloat(document.getElementById('goalTarget').value);
  const current = parseFloat(document.getElementById('goalCurrent').value) || 0;
  const icon = document.getElementById('goalIcon').value.trim() || '🎯';
  const deadline = document.getElementById('goalDeadline').value;

  if (!name || !target || target <= 0) {
    alert('กรุณากรอกชื่อและจำนวนเงินเป้าหมายให้ครบถ้วน');
    return;
  }

  const existingIdx = goals.findIndex(g => g.id === id);
  const newGoal = { id, name, target, current, icon, deadline };

  if (existingIdx >= 0) {
    goals[existingIdx] = newGoal;
    showToast('แก้ไขเป้าหมายสำเร็จ');
  } else {
    goals.push(newGoal);
    showToast('เพิ่มเป้าหมายใหม่สำเร็จ');
  }

  saveGoals();
  document.getElementById('goalModal').classList.add('hidden');
  renderAll();
}

window.editGoal = function(id) {
  const g = goals.find(x => x.id === id);
  if (!g) return;

  document.getElementById('goalId').value = g.id;
  document.getElementById('goalName').value = g.name;
  document.getElementById('goalTarget').value = g.target;
  document.getElementById('goalCurrent').value = g.current || 0;
  document.getElementById('goalIcon').value = g.icon || '🎯';
  document.getElementById('goalDeadline').value = g.deadline || '';

  document.getElementById('modalGoalTitle').innerHTML = '<i data-lucide="edit-3" class="w-5 h-5 text-indigo-600"></i> แก้ไขเป้าหมายการเงิน';
  document.getElementById('goalModal').classList.remove('hidden');
  lucide.createIcons();
};

window.deleteGoal = function(id) {
  if (confirm('คุณต้องการลบเป้าหมายนี้ใช่หรือไม่?')) {
    goals = goals.filter(g => g.id !== id);
    saveGoals();
    renderAll();
    showToast('ลบเป้าหมายสำเร็จ');
  }
};

window.quickAddGoalMoney = function(id) {
  const g = goals.find(x => x.id === id);
  if (!g) return;
  const input = prompt(`ต้องการเพิ่มเงินสะสมใน "${g.name}" เท่าใด? (บาท)`, '1000');
  if (input !== null) {
    const val = parseFloat(input);
    if (!isNaN(val) && val > 0) {
      g.current = (g.current || 0) + val;
      saveGoals();
      renderAll();
      showToast(`เติมเงินเข้า "${g.name}" สำเร็จ +฿${val.toLocaleString()}`);
    }
  }
};

// --- Category Budget Modal ---
function openBudgetModal() {
  const container = document.getElementById('budgetInputsContainer');
  container.innerHTML = '';

  CATEGORIES.expense.forEach(c => {
    const currentVal = budgets[c.id] || '';
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-3';
    row.innerHTML = `
      <span class="text-xs font-medium text-slate-700 truncate w-1/2">${c.name}</span>
      <input type="number" data-category="${c.id}" value="${currentVal}" placeholder="ไม่จำกัด" class="budget-input w-1/2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 text-xs font-semibold">
    `;
    container.appendChild(row);
  });

  document.getElementById('budgetModal').classList.remove('hidden');
}

function handleBudgetSubmit(e) {
  e.preventDefault();
  document.querySelectorAll('.budget-input').forEach(input => {
    const cat = input.dataset.category;
    const val = parseFloat(input.value);
    if (!isNaN(val) && val > 0) {
      budgets[cat] = val;
    } else {
      delete budgets[cat];
    }
  });

  saveBudgets();
  document.getElementById('budgetModal').classList.add('hidden');
  renderBudgets(getMonthTransactions());
  showToast('บันทึกงบประมาณรายหมวดเรียบร้อย');
}

// --- Export & Import ---
function exportToCSV() {
  if (transactions.length === 0) {
    alert('ไม่มีข้อมูลรายการสำหรับส่งออก');
    return;
  }

  // BOM for UTF-8 so Excel displays Thai characters correctly
  let csv = '\uFEFFวันที่,ประเภท,หมวดหมู่,สัดส่วน 50/30/20,จำนวนเงิน (บาท),บันทึก\n';

  transactions.forEach(t => {
    const typeLabel = t.type === 'income' ? 'รายรับ' : t.type === 'expense' ? 'รายจ่าย' : 'ออม/ลงทุน';
    const catLabel = `"${getCategoryName(t.category).replace(/"/g, '""')}"`;
    const tagLabel = t.frameworkTag === 'needs' ? 'Needs 50%' : t.frameworkTag === 'wants' ? 'Wants 30%' : t.frameworkTag === 'savings' ? 'Savings 20%' : '-';
    const note = `"${(t.note || '').replace(/"/g, '""')}"`;
    csv += `${t.date},${typeLabel},${catLabel},${tagLabel},${t.amount},${note}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smart-money-records-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('ส่งออกไฟล์ Excel (CSV) สำเร็จ!');
}

function exportToJSON() {
  const data = {
    exportDate: new Date().toISOString(),
    transactions,
    goals,
    budgets
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smart-money-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('สำรองข้อมูลไฟล์ JSON สำเร็จ!');
}

function importFromJSON(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const parsed = JSON.parse(evt.target.result);
      if (Array.isArray(parsed)) {
        transactions = parsed;
        saveTransactions();
      } else {
        if (parsed.transactions && Array.isArray(parsed.transactions)) {
          transactions = parsed.transactions;
          saveTransactions();
        }
        if (parsed.goals && Array.isArray(parsed.goals)) {
          goals = parsed.goals;
          saveGoals();
        }
        if (parsed.budgets && typeof parsed.budgets === 'object') {
          budgets = parsed.budgets;
          saveBudgets();
        }
      }
      renderAll();
      showToast('นำเข้าข้อมูลสำเร็จแล้ว!');
    } catch (err) {
      alert('ไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบรูปแบบไฟล์');
    }
  };
  reader.readAsText(file);
}

// --- Utility Functions ---
function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
const escapeHtml = escapeHTML;

function showToast(msg) {
  const existing = document.getElementById('toastNotification');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'toastNotification';
  toast.className = 'fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl z-50 text-xs sm:text-sm font-medium flex items-center gap-2 animate-bounce';
  toast.innerHTML = `<span>✨</span><span>${msg}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2800);
}

// --- Smart Import (Zendai / LINE / Gemini Text & CSV Parser) ---
let parsedItems = [];

function handleZendaiCsvUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    document.getElementById('smartImportInput').value = evt.target.result;
    handleSmartParse();
    showToast('อ่านไฟล์ CSV จากเซนไดเรียบร้อยแล้ว');
  };
  reader.readAsText(file, 'utf-8');
}

function handleSmartParse() {
  const text = document.getElementById('smartImportInput').value.trim();
  if (!text) {
    alert('กรุณากรอกหรือวางข้อความเพื่อทำการวิเคราะห์');
    return;
  }

  const defaultDate = document.getElementById('smartImportDefaultDate').value || new Date().toISOString().split('T')[0];
  parsedItems = parseBulkText(text, defaultDate);

  renderParsedPreview();
}

function normalizeDate(dateStr, fallbackDate) {
  if (!dateStr) return fallbackDate;
  dateStr = dateStr.trim();
  // Format YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  
  // Format DD/MM/YYYY or DD/MM or DD-MM-YYYY or DD-MM
  const m = dateStr.match(/^(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?$/);
  if (m) {
    let day = m[1].padStart(2, '0');
    let month = m[2].padStart(2, '0');
    let year = m[3];
    if (!year) {
      year = (fallbackDate && fallbackDate.split('-')[0]) || String(new Date().getFullYear());
    } else {
      if (year.length === 2) year = '20' + year;
      if (parseInt(year) > 2400) year = String(parseInt(year) - 543);
    }
    return `${year}-${month}-${day}`;
  }

  // Format e.g. "15 พ.ย." or "17 พ.ย. 2026"
  const thaiMonthsMap = {
    'ม.ค.': '01', 'ก.พ.': '02', 'มี.ค.': '03', 'เม.ย.': '04', 'พ.ค.': '05', 'มิ.ย.': '06',
    'ก.ค.': '07', 'ส.ค.': '08', 'ก.ย.': '09', 'ต.ค.': '10', 'พ.ย.': '11', 'ธ.ค.': '12'
  };
  const thaiMatch = dateStr.match(/^(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)(?:\s*(\d{2,4}))?/);
  if (thaiMatch) {
    let day = thaiMatch[1].padStart(2, '0');
    let month = thaiMonthsMap[thaiMatch[2]] || '11';
    let year = thaiMatch[3];
    if (!year) {
      year = (fallbackDate && fallbackDate.split('-')[0]) || String(new Date().getFullYear());
    } else {
      if (year.length === 2) year = '20' + year;
      if (parseInt(year) > 2400) year = String(parseInt(year) - 543);
    }
    return `${year}-${month}-${day}`;
  }

  return fallbackDate;
}

function inferTypeAndCategory(rawText) {
  const text = rawText.toLowerCase();

  // 1. Detect Type
  let type = 'expense';
  if (/รับ|เงินเดือน|โบนัส|ปันผล|ขาย|เงินโอน|ดอกเบี้ย|income|salary|bonus/i.test(text)) {
    type = 'income';
  } else if (/ออม|ฉุกเฉิน|dca|หุ้น|กองทุน|ฝากประจำ|ทอง|crypto|บิทคอยน์|savings|invest/i.test(text)) {
    type = 'savings';
  }

  // 2. Category matching
  let category = 'other_expense';
  let frameworkTag = 'wants';

  if (type === 'income') {
    if (/เงินเดือน|salary/i.test(text)) category = 'salary';
    else if (/โบนัส|bonus|คอมมิชชั่น/i.test(text)) category = 'bonus';
    else if (/ธุรกิจ|ขาย|ออเดอร์|ลูกค้า/i.test(text)) category = 'business';
    else if (/ฟรีแลนซ์|freelance|จ้าง|รับงาน/i.test(text)) category = 'freelance';
    else if (/ปันผล|ดอกเบี้ย|dividend/i.test(text)) category = 'dividend';
    else category = 'other_income';
    frameworkTag = 'income';
  } else if (type === 'savings') {
    if (/ฉุกเฉิน|สำรอง/i.test(text)) category = 'emergency_fund';
    else if (/หุ้น|กองทุน|dca|s&p|fund|set/i.test(text)) category = 'dca_funds';
    else if (/ทอง|ทองคำ|crypto|บิทคอยน์/i.test(text)) category = 'gold_assets';
    else if (/ฝากประจำ|สลาก/i.test(text)) category = 'fixed_deposit';
    else category = 'pension_retirement';
    frameworkTag = 'savings';
  } else {
    // Expense Categories
    if (/ข้าว|อาหาร|กิน|ก๋วยเตี๋ยว|ตลาด|เซเว่น|7-11|วัตถุดิบ|ซูชิ|kfc|mcdonald|กับข้าว|หมูกระทะ|ผลไม้|ไก่|ไก่ย่าง|หมู|ผัก|น้ำแข็ง|ขนมปัง|ขนม|ของสด/i.test(text)) {
      category = 'food';
      frameworkTag = 'needs';
    } else if (/น้ำมัน|น้ำมันรถ|ส่งลูก|ไปโรงเรียน|bts|mrt|รถ|ทางด่วน|แท็กซี่|taxi|grab|bolt|วิน|เดินทาง|ตั๋วรถ/i.test(text)) {
      category = 'transport';
      frameworkTag = 'needs';
    } else if (/ห้อง|บ้าน|คอนโด|ค่าเช่า|เช่า|ส่วนกลาง|ผ่อนบ้าน|เครื่องครัว|ของใช้ในบ้าน/i.test(text)) {
      category = 'housing';
      frameworkTag = 'needs';
    } else if (/น้ำ|ไฟ|ค่าไฟ|ค่าน้ำ|เน็ต|wifi|โทรศัพท์|ais|true|dtac/i.test(text)) {
      category = 'utilities';
      frameworkTag = 'needs';
    } else if (/ยา|หมอ|คลินิก|โรงพยาบาล|ทำฟัน|ฟัน|รักษา/i.test(text)) {
      category = 'healthcare';
      frameworkTag = 'needs';
    } else if (/ประกัน|aia|fwd|ประกันชีวิต/i.test(text)) {
      category = 'insurance';
      frameworkTag = 'needs';
    } else if (/ค่าเรียน|โรงเรียน|กวดวิชา|ภาษาอังกฤษ|น้อง|ลูก|ค่าเทอม|การศึกษา/i.test(text)) {
      category = 'other_expense';
      frameworkTag = 'needs'; // Essential for children/education
    } else if (/กาแฟ|คาเฟ่|cafe|starbucks|amazon|บุฟเฟต์|ชาบู|เหล้า|เบียร์|ปาร์ตี้|ชานม|น้ำอ้อย/i.test(text)) {
      category = 'dining_out';
      frameworkTag = 'wants';
    } else if (/ช้อป|shopee|lazada|tiktok|เสื้อ|กางเกง|รองเท้า|กระเป๋า|เครื่องสำอาง|ของเล่น/i.test(text)) {
      category = 'shopping';
      frameworkTag = 'wants';
    } else if (/netflix|spotify|youtube|disney|รายเดือน|สมาชิก/i.test(text)) {
      category = 'subscriptions';
      frameworkTag = 'wants';
    } else if (/เที่ยว|โรงแรม|ทริป|รีสอร์ท|เครื่องบิน|ตั๋วบิน/i.test(text)) {
      category = 'travel';
      frameworkTag = 'wants';
    } else if (/เกม|steam|ของเล่น|คอนเสิร์ต|ตั๋วหนัง|หนังสือ/i.test(text)) {
      category = 'entertainment';
      frameworkTag = 'wants';
    } else {
      category = 'other_expense';
      frameworkTag = 'wants';
    }
  }

  return {
    type,
    category,
    frameworkTag,
    categoryName: getCategoryName(category)
  };
}

function parseBulkText(rawText, defaultDate) {
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  const results = [];
  let activeContextDate = defaultDate;

  lines.forEach((line, idx) => {
    // Skip table separators or headers
    if (/^(วันที่|date|รายการ|หมวดหมู่|ประเภท|---)/i.test(line)) return;

    // Check if line is PURELY a date (e.g. "17/11", "15/11", "14/11", "17 พ.ย.", "15/11/2026")
    const pureDateMatch = line.match(/^(\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?|\d{1,2}\s*(?:ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)(?:\s*\d{2,4})?)$/);
    if (pureDateMatch) {
      activeContextDate = normalizeDate(pureDateMatch[1], defaultDate);
      return; // It's a date header line, apply to all subsequent items!
    }

    // 1. Check if CSV or TSV
    if (line.includes(',') || line.includes('\t')) {
      const parts = line.split(/[,\t]/).map(p => p.trim().replace(/^["']|["']$/g, ''));
      if (parts.length >= 2) {
        let amount = 0;
        let note = '';
        let date = activeContextDate;

        parts.forEach(p => {
          const cleanP = p.replace(/,/g, '').replace(/[฿บาท]/g, '').trim();
          const num = parseFloat(cleanP);
          if (!isNaN(num) && num > 0 && amount === 0 && !/\d{4}-\d{2}-\d{2}/.test(p)) {
            amount = num;
          } else if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(p) || /\d{1,2}[-/]\d{1,2}/.test(p)) {
            date = normalizeDate(p, activeContextDate);
          } else if (p.length > 0 && isNaN(cleanP)) {
            note += (note ? ' ' : '') + p;
          }
        });

        if (amount > 0) {
          const inferred = inferTypeAndCategory(note || line);
          results.push({
            id: 'parsed_' + Date.now() + '_' + idx,
            date,
            amount,
            note: note || inferred.categoryName,
            type: inferred.type,
            category: inferred.category,
            frameworkTag: inferred.frameworkTag,
            selected: true
          });
          return;
        }
      }
    }

    // 2. Natural text line parsing (e.g. "กาแฟ 50", "น้ำมันรถส่งลูกไปโรงเรียน 500", "ค่าเรียนภาษาอังกฤษ อัลยา 400")
    let cleanLine = line.replace(/^[\s*\-•\d+.)]+/, '').trim();

    // Check inline date in text (e.g. "17/11 กาแฟ 50")
    let date = activeContextDate;
    const dateMatch = cleanLine.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?)/);
    if (dateMatch && (dateMatch[0].includes('/') || dateMatch[0].includes('-'))) {
      date = normalizeDate(dateMatch[0], activeContextDate);
      cleanLine = cleanLine.replace(dateMatch[0], '').trim();
    }

    // Extract amount: e.g. "60", "500", "45,000", "45000.50"
    const amountMatch = cleanLine.match(/(?:฿\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:บาท|.-|บ\.)?/);
    if (amountMatch) {
      const rawNum = amountMatch[1].replace(/,/g, '');
      const amount = parseFloat(rawNum);
      if (!isNaN(amount) && amount > 0) {
        let note = cleanLine.replace(amountMatch[0], '').replace(/[=:\-•]/g, '').trim();
        if (!note) note = cleanLine.trim();

        const inferred = inferTypeAndCategory(cleanLine);
        results.push({
          id: 'parsed_' + Date.now() + '_' + idx,
          date,
          amount,
          note: note || inferred.categoryName,
          type: inferred.type,
          category: inferred.category,
          frameworkTag: inferred.frameworkTag,
          selected: true
        });
      }
    }
  });

  return results;
}

function renderParsedPreview() {
  const container = document.getElementById('smartImportPreviewContainer');
  const tbody = document.getElementById('parsedItemsTableBody');
  const countEl = document.getElementById('parsedItemCount');
  const summaryEl = document.getElementById('smartImportSummaryText');
  const confirmBtn = document.getElementById('btnConfirmSmartImport');

  tbody.innerHTML = '';
  countEl.textContent = parsedItems.length;

  if (parsedItems.length === 0) {
    container.classList.remove('hidden');
    tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">ไม่พบรายการที่สามารถวิเคราะห์ได้ กรุณาตรวจสอบข้อความ</td></tr>';
    confirmBtn.disabled = true;
    summaryEl.textContent = '';
    return;
  }

  container.classList.remove('hidden');
  confirmBtn.disabled = false;

  let totalAmount = 0;
  parsedItems.forEach((item, index) => {
    if (item.selected) totalAmount += item.amount;

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50 transition border-b border-slate-100 text-xs';

    const typeBadge = item.type === 'income'
      ? '<span class="text-emerald-700 font-bold">🟢 รายรับ</span>'
      : item.type === 'expense'
      ? '<span class="text-rose-700 font-bold">🔴 รายจ่าย</span>'
      : '<span class="text-blue-700 font-bold">🔵 ออม</span>';

    const tagBadge = item.frameworkTag === 'needs'
      ? '<span class="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">Needs 50%</span>'
      : item.frameworkTag === 'wants'
      ? '<span class="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">Wants 30%</span>'
      : item.frameworkTag === 'savings'
      ? '<span class="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Savings 20%</span>'
      : '-';

    tr.innerHTML = `
      <td class="p-2 text-center">
        <input type="checkbox" ${item.selected ? 'checked' : ''} onchange="toggleParsedItemSelection(${index}, this.checked)">
      </td>
      <td class="p-2 whitespace-nowrap">${typeBadge}</td>
      <td class="p-2 font-medium text-slate-800">${escapeHTML(item.note)}</td>
      <td class="p-2 text-slate-600 whitespace-nowrap">${getCategoryName(item.category)}</td>
      <td class="p-2 whitespace-nowrap">${tagBadge}</td>
      <td class="p-2 text-right font-mono font-bold ${item.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}">
        ฿${item.amount.toLocaleString()}
      </td>
    `;
    tbody.appendChild(tr);
  });

  const selectedCount = parsedItems.filter(i => i.selected).length;
  summaryEl.textContent = `เลือก ${selectedCount} จาก ${parsedItems.length} รายการ (ยอดรวมที่เลือก: ฿${totalAmount.toLocaleString()})`;
}

window.toggleParsedItemSelection = function(index, checked) {
  if (parsedItems[index]) {
    parsedItems[index].selected = checked;
    const selectedCount = parsedItems.filter(i => i.selected).length;
    const totalAmount = parsedItems.filter(i => i.selected).reduce((sum, i) => sum + i.amount, 0);
    document.getElementById('smartImportSummaryText').textContent = `เลือก ${selectedCount} จาก ${parsedItems.length} รายการ (ยอดรวมที่เลือก: ฿${totalAmount.toLocaleString()})`;
    document.getElementById('btnConfirmSmartImport').disabled = selectedCount === 0;
  }
};

function toggleSelectAllParsed(e) {
  const checked = e.target.checked;
  parsedItems.forEach(i => i.selected = checked);
  renderParsedPreview();
}

function confirmSmartImport() {
  const selected = parsedItems.filter(i => i.selected);
  if (selected.length === 0) {
    alert('กรุณาเลือกอย่างน้อย 1 รายการเพื่อนำเข้า');
    return;
  }

  selected.forEach(item => {
    transactions.push({
      id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      type: item.type,
      category: item.category,
      amount: item.amount,
      date: item.date,
      frameworkTag: item.frameworkTag,
      note: item.note
    });
  });

  saveTransactions();
  document.getElementById('smartImportModal').classList.add('hidden');
  renderAll();
  showToast(`นำเข้าสำเร็จ ${selected.length} รายการแล้ว! 🎉`);
}

// --- Quick Express & Voice Dictation Logic ---
function handleQuickExpressSubmit() {
  const inputEl = document.getElementById('quickExpressInput');
  const text = inputEl.value.trim();
  if (!text) return;

  const todayStr = new Date().toISOString().split('T')[0];
  const parsedList = parseBulkText(text, todayStr);

  if (parsedList.length > 0) {
    parsedList.forEach(item => {
      transactions.push({
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        type: item.type,
        category: item.category,
        amount: item.amount,
        date: item.date,
        frameworkTag: item.frameworkTag,
        note: item.note
      });
    });

    saveTransactions();
    inputEl.value = '';
    renderAll();

    if (parsedList.length === 1) {
      const item = parsedList[0];
      const typePrefix = item.type === 'income' ? '🟢 รายรับ' : item.type === 'expense' ? '🔴 รายจ่าย' : '🔵 เงินออม';
      showToast(`⚡ บันทึกสำเร็จ: ${item.note} ฿${item.amount.toLocaleString()} (${typePrefix})`);
    } else {
      showToast(`⚡ บันทึกสำเร็จทั้งหมด ${parsedList.length} รายการ (แยกประเภทและ 50/30/20 ให้เรียบร้อย) 🎉`);
    }
  } else {
    alert('ไม่พบจำนวนเงินในข้อความ กรุณาใส่จำนวนเงิน เช่น "ข้าวเที่ยง 65" หรือ "กาแฟ 50"');
  }
}

let speechRecognitionInstance = null;
let isRecording = false;

function toggleVoiceDictation() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('เบราว์เซอร์ของคุณยังไม่รองรับการสั่งด้วยเสียง แนะนำให้เปิดผ่าน Google Chrome หรือ Safari บนมือถือครับ');
    return;
  }

  const btnVoice = document.getElementById('btnVoiceInput');

  if (isRecording) {
    if (speechRecognitionInstance) speechRecognitionInstance.stop();
    isRecording = false;
    btnVoice.className = 'p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition';
    return;
  }

  speechRecognitionInstance = new SpeechRecognition();
  speechRecognitionInstance.lang = 'th-TH';
  speechRecognitionInstance.interimResults = false;
  speechRecognitionInstance.maxAlternatives = 1;

  speechRecognitionInstance.onstart = function() {
    isRecording = true;
    btnVoice.className = 'p-2.5 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-600 animate-pulse transition';
    showToast('🎙️ กำลังฟังเสียง... พูดเช่น "ค่ากาแฟ 65 บาท"');
  };

  speechRecognitionInstance.onresult = function(event) {
    const transcript = event.results[0][0].transcript;
    document.getElementById('quickExpressInput').value = transcript;
    showToast(`ได้ยิน: "${transcript}"`);
    handleQuickExpressSubmit();
  };

  speechRecognitionInstance.onerror = function() {
    isRecording = false;
    btnVoice.className = 'p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition';
    showToast('ไม่สามารถจับเสียงได้ กรุณาลองใหม่อีกครั้ง');
  };

  speechRecognitionInstance.onend = function() {
    isRecording = false;
    btnVoice.className = 'p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition';
  };

  speechRecognitionInstance.start();
}

// ==========================================
// TELEGRAM & CLOUD SYNC MODULE
// ==========================================
const DEFAULT_CLOUD_API_URL = "https://script.google.com/macros/s/AKfycbwsfjSCFAK2rlAp1WPr3DRSDumj1_Rdl8qcO2yEvDng2WOlRVmcELUS55Wo3rg47iePNQ/exec";

function initCloudSync() {
  let savedUrl = localStorage.getItem(STORAGE_KEY_CLOUD_URL);
  if (!savedUrl) {
    savedUrl = DEFAULT_CLOUD_API_URL;
    localStorage.setItem(STORAGE_KEY_CLOUD_URL, savedUrl);
  }

  const urlInput = document.getElementById('cloudApiUrlInput');
  const badge = document.getElementById('telegramSyncBadge');
  const btnSave = document.getElementById('btnSaveCloudApiUrl');
  const btnTrigger = document.getElementById('btnTriggerCloudSync');
  const btnHeaderSync = document.getElementById('btnSyncTelegram');

  if (savedUrl) {
    if (urlInput) urlInput.value = savedUrl;
    if (badge) {
      badge.textContent = '🟢 เชื่อมต่อคลาวด์แล้ว';
      badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
    }
    // Auto sync silently in background when opening the app
    syncFromCloud(true);
  } else {
    if (badge) {
      badge.textContent = 'ยังไม่เชื่อมต่อ';
      badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700';
    }
  }

  if (btnSave) {
    btnSave.addEventListener('click', () => {
      const url = (urlInput.value || '').trim();
      if (!url) {
        localStorage.removeItem(STORAGE_KEY_CLOUD_URL);
        if (badge) {
          badge.textContent = 'ยังไม่เชื่อมต่อ';
          badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700';
        }
        showToast('ลบการเชื่อมต่อคลาวด์แล้ว');
        return;
      }
      localStorage.setItem(STORAGE_KEY_CLOUD_URL, url);
      if (badge) {
        badge.textContent = '🟢 เชื่อมต่อคลาวด์แล้ว';
        badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
      }
      showToast('บันทึกการเชื่อมต่อคลาวด์สำเร็จ! กำลังซิงก์ข้อมูล...');
      syncFromCloud(false);
    });
  }

  if (btnTrigger) {
    btnTrigger.addEventListener('click', () => syncFromCloud(false));
  }

  if (btnHeaderSync) {
    btnHeaderSync.addEventListener('click', () => {
      showToast('🔄 กำลังเชื่อมต่อซิงก์ข้อมูลจาก Telegram...');
      syncFromCloud(false);
    });
  }

  const btnPushManual = document.getElementById('btnPushToCloudManual');
  if (btnPushManual) {
    btnPushManual.addEventListener('click', async () => {
      showToast('🔄 กำลังดึงข้อมูลล่าสุดจาก Google Sheet & Telegram...');
      syncFromCloud(false);
    });
  }

  // 1. ซิงก์อัตโนมัติเมื่อผู้ใช้สลับกลับมาที่แท็บเว็บนี้ (เช่น หลังจากพิมพ์ใน Telegram)
  window.addEventListener('focus', () => syncFromCloud(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncFromCloud(true);
    }
  });

  // 2. ซิงก์อัตโนมัติทุก 30 วินาทีเมื่อเปิดหน้าจอทิ้งไว้
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      syncFromCloud(true);
    }
  }, 30000);
}

let isSyncing = false;

async function syncFromCloud(silent = false) {
  if (isSyncing) return;
  
  let url = localStorage.getItem(STORAGE_KEY_CLOUD_URL) || DEFAULT_CLOUD_API_URL;
  if (!url) {
    if (!silent) {
      alert('กรุณาใส่ Google Apps Script Web App URL ในแท็บ "จัดการข้อมูล & Export" ก่อนครับ');
      const settingsTabBtn = document.querySelector('[data-tab="settings"]');
      if (settingsTabBtn) settingsTabBtn.click();
    }
    return;
  }

  const iconSync = document.getElementById('iconSyncTelegram');
  if (iconSync) iconSync.classList.add('animate-spin');
  isSyncing = true;

  // สำหรับการเปิดผ่าน file:/// ให้ใช้ JSONP ทันทีโดยไม่ต้องรอ CORS fetch fail
  if (window.location.protocol === 'file:') {
    try {
      await syncViaJsonp(url, silent);
    } catch (fallbackErr) {
      console.warn('JSONP Sync error:', fallbackErr);
      if (!silent) showToast('⚠️ การเชื่อมต่อ Telegram ล่าช้า กรุณาลองใหม่อีกครั้ง');
    } finally {
      if (iconSync) iconSync.classList.remove('animate-spin');
      isSyncing = false;
    }
    return;
  }

  // เพิ่ม Timeout 10 วินาทีเพื่อป้องกันการหมุนค้าง
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();

    if (data.status === 'success' && Array.isArray(data.transactions)) {
      let newCount = 0;
      let updatedCount = 0;
      data.transactions.forEach(cloudTx => {
        if (!cloudTx.amount) return;
        const existingIndex = transactions.findIndex(t => t.id === cloudTx.id);
        if (existingIndex !== -1) {
          let changed = false;
          if (cloudTx.category && transactions[existingIndex].category !== cloudTx.category) {
            transactions[existingIndex].category = cloudTx.category;
            changed = true;
          }
          if (cloudTx.rule503020 && transactions[existingIndex].frameworkTag !== cloudTx.rule503020) {
            transactions[existingIndex].frameworkTag = cloudTx.rule503020;
            changed = true;
          }
          const expectedNote = (cloudTx.note || '') + (cloudTx.tag ? ` #${cloudTx.tag}` : '');
          if (expectedNote && transactions[existingIndex].note !== expectedNote) {
            transactions[existingIndex].note = expectedNote;
            changed = true;
          }
          if (changed) updatedCount++;
        } else {
          transactions.unshift({
            id: cloudTx.id || ('tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4)),
            date: cloudTx.date ? cloudTx.date.substring(0, 10) : new Date().toISOString().substring(0, 10),
            type: cloudTx.type || 'expense',
            category: cloudTx.category || 'other_expense',
            frameworkTag: cloudTx.rule503020 || 'wants',
            amount: Number(cloudTx.amount),
            note: (cloudTx.note || '') + (cloudTx.tag ? ` #${cloudTx.tag}` : '')
          });
          newCount++;
        }
      });

      if (newCount > 0 || updatedCount > 0) {
        transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        saveTransactions();
        renderAll();
        showToast(`🎉 ซิงก์ข้อมูลสำเร็จ! (เพิ่ม ${newCount} รายการใหม่, อัปเดต ${updatedCount} รายการ)`);
      } else {
        if (!silent) showToast('ข้อมูลเป็นปัจจุบันแล้ว (ไม่มีรายการใหม่จาก Telegram)');
      }
    } else {
      if (!silent) showToast('เชื่อมต่อสำเร็จ แต่ยังไม่มีรายการบันทึก');
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('Direct fetch failed, trying JSONP fallback...', err);
    try {
      await syncViaJsonp(url, silent);
    } catch (fallbackErr) {
      console.error('Cloud Sync Error:', fallbackErr);
      if (!silent) {
        showToast('⚠️ เชื่อมต่อคลาวด์ล่าช้าหรือติดขัด กรุณาลองใหม่อีกครั้ง');
      }
    }
  } finally {
    if (iconSync) iconSync.classList.remove('animate-spin');
    isSyncing = false;
  }
}

function syncViaJsonp(url, silent = false) {
  return new Promise((resolve, reject) => {
    const callbackName = 'smartMoneyJsonpCallback_' + Date.now();
    const script = document.createElement('script');
    const separator = url.includes('?') ? '&' : '?';
    script.src = `${url}${separator}callback=${callbackName}`;

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('JSONP Timeout'));
    }, 12000);

    function cleanup() {
      clearTimeout(timer);
      delete window[callbackName];
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[callbackName] = function(data) {
      cleanup();
      if (data && data.status === 'success' && Array.isArray(data.transactions)) {
        let newCount = 0;
        let updatedCount = 0;
        data.transactions.forEach(cloudTx => {
          if (!cloudTx.amount) return;
          const existingIndex = transactions.findIndex(t => t.id === cloudTx.id);
          if (existingIndex !== -1) {
            let changed = false;
            if (cloudTx.category && transactions[existingIndex].category !== cloudTx.category) {
              transactions[existingIndex].category = cloudTx.category;
              changed = true;
            }
            if (cloudTx.rule503020 && transactions[existingIndex].frameworkTag !== cloudTx.rule503020) {
              transactions[existingIndex].frameworkTag = cloudTx.rule503020;
              changed = true;
            }
            const expectedNote = (cloudTx.note || '') + (cloudTx.tag ? ` #${cloudTx.tag}` : '');
            if (expectedNote && transactions[existingIndex].note !== expectedNote) {
              transactions[existingIndex].note = expectedNote;
              changed = true;
            }
            if (changed) updatedCount++;
          } else {
            transactions.unshift({
              id: cloudTx.id || ('tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4)),
              date: cloudTx.date ? cloudTx.date.substring(0, 10) : new Date().toISOString().substring(0, 10),
              type: cloudTx.type || 'expense',
              category: cloudTx.category || 'other_expense',
              frameworkTag: cloudTx.rule503020 || 'wants',
              amount: Number(cloudTx.amount),
              note: (cloudTx.note || '') + (cloudTx.tag ? ` #${cloudTx.tag}` : '')
            });
            newCount++;
          }
        });
        if (newCount > 0 || updatedCount > 0) {
          transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
          saveTransactions();
          renderAll();
          showToast(`🎉 ซิงก์ข้อมูลสำเร็จ! (เพิ่ม ${newCount} รายการใหม่, อัปเดต ${updatedCount} รายการ)`);
        } else {
          if (!silent) showToast('ข้อมูลเป็นปัจจุบันแล้ว (ไม่มีรายการใหม่จาก Telegram)');
        }
        resolve();
      } else {
        resolve();
      }
    };

    script.onerror = function() {
      cleanup();
      reject(new Error('Script load error'));
    };

    document.head.appendChild(script);
  });
}

// ==========================================
// Kids Growth Tracker Logic (Amni & Alya)
// ==========================================
let currentKidFilter = 'all';

function setKidTagInModal(kid) {
  const kidTagInput = document.getElementById('txKidTag');
  const label = document.getElementById('selectedKidLabel');
  const catSelect = document.getElementById('txCategory');
  
  if (kidTagInput) kidTagInput.value = kid;
  if (label) {
    if (kid === 'อัมนี') {
      label.textContent = '👧 น้องอัมนี';
      label.className = 'text-[11px] font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full';
      if (catSelect && (catSelect.value === 'food' || catSelect.value === 'other_expense')) {
        catSelect.value = 'kids_education';
      }
    } else if (kid === 'อัลยา') {
      label.textContent = '👶 น้องอัลยา';
      label.className = 'text-[11px] font-bold text-pink-700 bg-pink-100 px-2.5 py-0.5 rounded-full';
      if (catSelect && (catSelect.value === 'food' || catSelect.value === 'other_expense')) {
        catSelect.value = 'kids_medical';
      }
    } else {
      label.textContent = 'ไม่ได้เลือก';
      label.className = 'text-[11px] font-semibold text-slate-400';
    }
  }
}

function openAddModalForKid(kid) {
  const txModal = document.getElementById('transactionModal');
  resetTxForm();
  setKidTagInModal(kid);
  txModal.classList.remove('hidden');
  lucide.createIcons();
}

function filterKidsTable(kid) {
  currentKidFilter = kid;
  document.querySelectorAll('.kid-filter-btn').forEach(btn => {
    btn.className = 'kid-filter-btn px-3 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 transition';
  });
  if (kid === 'all') {
    const b = document.getElementById('btnKidFilterAll');
    if (b) b.className = 'kid-filter-btn active px-3 py-1.5 rounded-lg bg-white text-slate-900 shadow-xs font-bold transition';
  } else if (kid === 'อัมนี') {
    const b = document.getElementById('btnKidFilterAmni');
    if (b) b.className = 'kid-filter-btn active px-3 py-1.5 rounded-lg bg-white text-rose-700 shadow-xs font-bold transition';
  } else if (kid === 'อัลยา') {
    const b = document.getElementById('btnKidFilterAlya');
    if (b) b.className = 'kid-filter-btn active px-3 py-1.5 rounded-lg bg-white text-pink-700 shadow-xs font-bold transition';
  }
  renderKidsTransactionsTable();
}

function getKidFromTx(t) {
  const tag = (t.tag || '').toString();
  const note = (t.note || '').toString();
  if (tag.includes('อัมนี') || note.includes('อัมนี')) return 'อัมนี';
  if (tag.includes('อัลยา') || note.includes('อัลยา')) return 'อัลยา';
  return null;
}

function getKidSubCategory(t) {
  const cat = t.category || '';
  const note = (t.note || '').toLowerCase();
  
  if (cat === 'kids_education' || /เทอม|เรียน|กุรอ่าน|หนังสือ|พิเศษ|คณิต/.test(note)) {
    return 'kids_education';
  }
  if (cat === 'kids_medical' || cat === 'healthcare' || /หมอ|ยา|วัคซีน|คลินิก|รพ|รักษา/.test(note)) {
    return 'kids_medical';
  }
  if (cat === 'kids_essentials' || /นม|แพมเพิส|ชุด|เสื้อ|เป้|ของใช้|ของลูก/.test(note)) {
    return 'kids_essentials';
  }
  return 'other';
}

function renderKidsTracker() {
  const currentYear = new Date().getFullYear();
  const currentMonthKey = getSelectedYearMonthKey();
  
  let amniTotal = 0;
  let alyaTotal = 0;
  let amniEdu = 0, amniMed = 0, amniEss = 0, amniOther = 0;
  let alyaEdu = 0, alyaMed = 0, alyaEss = 0, alyaOther = 0;
  let amniCount = 0, alyaCount = 0;
  
  let yearTotal = 0, yearCount = 0;
  let monthTotal = 0, monthCount = 0;
  
  transactions.forEach(t => {
    const kid = getKidFromTx(t);
    if (!kid) return;
    
    const amt = Number(t.amount) || 0;
    const subCat = getKidSubCategory(t);
    const yKey = (t.date || '').substring(0, 4);
    const ymKey = (t.date || '').substring(0, 7);
    
    if (yKey === String(currentYear)) {
      yearTotal += amt;
      yearCount++;
    }
    if (ymKey === currentMonthKey) {
      monthTotal += amt;
      monthCount++;
    }
    
    if (kid === 'อัมนี') {
      amniTotal += amt;
      amniCount++;
      if (subCat === 'kids_education') amniEdu += amt;
      else if (subCat === 'kids_medical') amniMed += amt;
      else if (subCat === 'kids_essentials') amniEss += amt;
      else amniOther += amt;
    } else if (kid === 'อัลยา') {
      alyaTotal += amt;
      alyaCount++;
      if (subCat === 'kids_education') alyaEdu += amt;
      else if (subCat === 'kids_medical') alyaMed += amt;
      else if (subCat === 'kids_essentials') alyaEss += amt;
      else alyaOther += amt;
    }
  });

  // Update Dashboard Widget
  const dashAmni = document.getElementById('dashAmniTotal');
  const dashAlya = document.getElementById('dashAlyaTotal');
  if (dashAmni) dashAmni.textContent = formatMoney(amniTotal);
  if (dashAlya) dashAlya.textContent = formatMoney(alyaTotal);

  // Update Kids Tab Totals
  const grandTotalEl = document.getElementById('kidsGrandTotal');
  if (grandTotalEl) grandTotalEl.textContent = formatMoney(amniTotal + alyaTotal);
  
  const yearTotalEl = document.getElementById('kidsYearTotal');
  const yearCountEl = document.getElementById('kidsYearCount');
  if (yearTotalEl) yearTotalEl.textContent = formatMoney(yearTotal);
  if (yearCountEl) yearCountEl.textContent = `${yearCount} รายการ`;

  const monthTotalEl = document.getElementById('kidsMonthTotal');
  const monthCountEl = document.getElementById('kidsMonthCount');
  if (monthTotalEl) monthTotalEl.textContent = formatMoney(monthTotal);
  if (monthCountEl) monthCountEl.textContent = `${monthCount} รายการ`;

  // Update Amni Card
  const amniLife = document.getElementById('amniLifetimeTotal');
  const amniCountEl = document.getElementById('amniTxCount');
  if (amniLife) amniLife.textContent = formatMoney(amniTotal);
  if (amniCountEl) amniCountEl.textContent = `${amniCount} รายการ`;

  const amniEduPct = amniTotal > 0 ? Math.round((amniEdu / amniTotal) * 100) : 0;
  const amniMedPct = amniTotal > 0 ? Math.round((amniMed / amniTotal) * 100) : 0;
  const amniEssPct = amniTotal > 0 ? Math.round(((amniEss + amniOther) / amniTotal) * 100) : 0;

  if (document.getElementById('amniEduAmt')) document.getElementById('amniEduAmt').textContent = formatMoney(amniEdu);
  if (document.getElementById('amniEduBar')) document.getElementById('amniEduBar').style.width = `${amniEduPct}%`;
  if (document.getElementById('amniEduPct')) document.getElementById('amniEduPct').textContent = `${amniEduPct}%`;

  if (document.getElementById('amniMedAmt')) document.getElementById('amniMedAmt').textContent = formatMoney(amniMed);
  if (document.getElementById('amniMedBar')) document.getElementById('amniMedBar').style.width = `${amniMedPct}%`;
  if (document.getElementById('amniMedPct')) document.getElementById('amniMedPct').textContent = `${amniMedPct}%`;

  if (document.getElementById('amniEssAmt')) document.getElementById('amniEssAmt').textContent = formatMoney(amniEss + amniOther);
  if (document.getElementById('amniEssBar')) document.getElementById('amniEssBar').style.width = `${amniEssPct}%`;
  if (document.getElementById('amniEssPct')) document.getElementById('amniEssPct').textContent = `${amniEssPct}%`;

  // Update Alya Card
  const alyaLife = document.getElementById('alyaLifetimeTotal');
  const alyaCountEl = document.getElementById('alyaTxCount');
  if (alyaLife) alyaLife.textContent = formatMoney(alyaTotal);
  if (alyaCountEl) alyaCountEl.textContent = `${alyaCount} รายการ`;

  const alyaEduPct = alyaTotal > 0 ? Math.round((alyaEdu / alyaTotal) * 100) : 0;
  const alyaMedPct = alyaTotal > 0 ? Math.round((alyaMed / alyaTotal) * 100) : 0;
  const alyaEssPct = alyaTotal > 0 ? Math.round(((alyaEss + alyaOther) / alyaTotal) * 100) : 0;

  if (document.getElementById('alyaEduAmt')) document.getElementById('alyaEduAmt').textContent = formatMoney(alyaEdu);
  if (document.getElementById('alyaEduBar')) document.getElementById('alyaEduBar').style.width = `${alyaEduPct}%`;
  if (document.getElementById('alyaEduPct')) document.getElementById('alyaEduPct').textContent = `${alyaEduPct}%`;

  if (document.getElementById('alyaMedAmt')) document.getElementById('alyaMedAmt').textContent = formatMoney(alyaMed);
  if (document.getElementById('alyaMedBar')) document.getElementById('alyaMedBar').style.width = `${alyaMedPct}%`;
  if (document.getElementById('alyaMedPct')) document.getElementById('alyaMedPct').textContent = `${alyaMedPct}%`;

  if (document.getElementById('alyaEssAmt')) document.getElementById('alyaEssAmt').textContent = formatMoney(alyaEss + alyaOther);
  if (document.getElementById('alyaEssBar')) document.getElementById('alyaEssBar').style.width = `${alyaEssPct}%`;
  if (document.getElementById('alyaEssPct')) document.getElementById('alyaEssPct').textContent = `${alyaEssPct}%`;

  renderKidsTransactionsTable();
}

function renderKidsTransactionsTable() {
  const tbody = document.getElementById('kidsTableBody');
  if (!tbody) return;

  const search = (document.getElementById('kidsSearchInput')?.value || '').toLowerCase().trim();
  const catFilter = document.getElementById('kidsCategoryFilter')?.value || 'all';

  const kidTxs = transactions.filter(t => {
    const kid = getKidFromTx(t);
    if (!kid) return false;
    if (currentKidFilter !== 'all' && kid !== currentKidFilter) return false;
    
    const subCat = getKidSubCategory(t);
    if (catFilter !== 'all' && subCat !== catFilter) return false;

    if (search) {
      const matchText = `${t.note || ''} ${t.categoryName || ''} ${t.amount || ''} ${kid}`.toLowerCase();
      if (!matchText.includes(search)) return false;
    }

    return true;
  });

  kidTxs.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (kidTxs.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center py-8 text-slate-400 text-xs">
          <div class="flex flex-col items-center gap-1.5">
            <span class="text-2xl">👧👶</span>
            <span>ไม่พบรายการค่าใช้จ่ายลูกรักตามเงื่อนไขที่เลือก</span>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = kidTxs.map(t => {
    const kid = getKidFromTx(t);
    const subCat = getKidSubCategory(t);
    let subCatBadge = '<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">📦 อื่นๆ</span>';
    if (subCat === 'kids_education') {
      subCatBadge = '<span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold">🎓 การศึกษา</span>';
    } else if (subCat === 'kids_medical') {
      subCatBadge = '<span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-bold">🏥 หาหมอ & สุขภาพ</span>';
    } else if (subCat === 'kids_essentials') {
      subCatBadge = '<span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-xs font-bold">🍼 ของใช้ & เสื้อผ้า</span>';
    }

    const kidBadge = kid === 'อัมนี'
      ? '<span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 w-fit">👧 อัมนี</span>'
      : '<span class="px-2.5 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold flex items-center gap-1 w-fit">👶 อัลยา</span>';

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">${t.date ? t.date.substring(0, 10) : '-'}</td>
        <td class="py-3 px-3">${kidBadge}</td>
        <td class="py-3 px-3 whitespace-nowrap">${subCatBadge}</td>
        <td class="py-3 px-4 font-medium text-slate-900">${escapeHTML(t.note || '-')}</td>
        <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${formatMoney(t.amount)}</td>
        <td class="py-3 px-3 text-center whitespace-nowrap">
          <button onclick="editTransaction('${t.id}')" class="text-slate-400 hover:text-emerald-600 p-1 transition" title="แก้ไข">
            <i data-lucide="edit-2" class="w-4 h-4"></i>
          </button>
          <button onclick="deleteTransaction('${t.id}')" class="text-slate-400 hover:text-rose-600 p-1 transition" title="ลบ">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

// Global functions for onclick handlers
window.filterKidsTable = filterKidsTable;
window.openAddModalForKid = openAddModalForKid;
window.setKidTagInModal = setKidTagInModal;




