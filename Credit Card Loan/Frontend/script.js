// Replace with your Render Web Service URL after deploying the backend
const API_BASE_URL = "http://127.0.0.1:8000";

const form = document.getElementById("predictionForm");
const submitBtn = document.getElementById("submitBtn");

const placeholderState = document.getElementById("placeholderState");
const resultState = document.getElementById("resultState");
const errorBox = document.getElementById("errorBox");

const gaugeFill = document.getElementById("gaugeFill");
const probPercent = document.getElementById("probPercent");
const decisionBanner = document.getElementById("decisionBanner");
const riskLabel = document.getElementById("riskLabel");
const decisionSubtext = document.getElementById("decisionSubtext");
const predictionCode = document.getElementById("predictionCode");
const burdenVal = document.getElementById("burdenVal");

const PRESETS = {
  low: {
    person_age: 29,
    person_income: 75000,
    person_home_ownership: "MORTGAGE",
    person_emp_length: 6,
    loan_intent: "HOMEIMPROVEMENT",
    loan_grade: "A",
    loan_int_rate: 7.49,
    loan_percent_income: 0.11,
    cb_person_default_on_file: "N",
    cb_person_cred_hist_length: 7,
  },
  high: {
    person_age: 22,
    person_income: 20000,
    person_home_ownership: "RENT",
    person_emp_length: 0,
    loan_intent: "DEBTCONSOLIDATION",
    loan_grade: "E",
    loan_int_rate: 17.5,
    loan_percent_income: 0.65,
    cb_person_default_on_file: "Y",
    cb_person_cred_hist_length: 2,
  },
};

function applyPreset(data) {
  Object.entries(data).forEach(([key, value]) => {
    const el = document.getElementById(key);
    if (el) el.value = value;
  });
}

document.getElementById("presetLow").addEventListener("click", () => applyPreset(PRESETS.low));
document.getElementById("presetHigh").addEventListener("click", () => applyPreset(PRESETS.high));

function renderResult(result, payload) {
  placeholderState.classList.add("hidden");
  errorBox.classList.add("hidden");
  resultState.classList.remove("hidden");

  const prob = Number(result.default_probability ?? 0);
  const isHighRisk = Number(result.prediction) === 1;

  const arcLength = 251.2;
  const clamped = Math.max(0, Math.min(1, prob));
  gaugeFill.style.strokeDashoffset = arcLength * (1 - clamped);
  gaugeFill.style.stroke = isHighRisk ? "var(--high-risk)" : "var(--low-risk)";

  probPercent.textContent = `${(clamped * 100).toFixed(1)}%`;
  riskLabel.textContent = result.risk_label || (isHighRisk ? "High Risk" : "Low Risk");

  decisionBanner.className = `decision-banner ${isHighRisk ? "high" : "low"}`;
  decisionSubtext.textContent = isHighRisk
    ? "Elevated default risk detected — manual review or rejection recommended."
    : "Borrower profile falls within acceptable risk limits — eligible for approval.";

  predictionCode.textContent = `${result.prediction} (${isHighRisk ? "Default" : "Non-Default"})`;
  burdenVal.textContent = `${(payload.loan_percent_income * 100).toFixed(0)}% of income`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.classList.add("hidden");
  submitBtn.disabled = true;
  submitBtn.textContent = "Evaluating...";

  const payload = {
    person_age: parseInt(document.getElementById("person_age").value, 10),
    person_income: parseInt(document.getElementById("person_income").value, 10),
    person_home_ownership: document.getElementById("person_home_ownership").value,
    person_emp_length: parseFloat(document.getElementById("person_emp_length").value),
    loan_intent: document.getElementById("loan_intent").value,
    loan_grade: document.getElementById("loan_grade").value,
    loan_int_rate: parseFloat(document.getElementById("loan_int_rate").value),
    loan_percent_income: parseFloat(document.getElementById("loan_percent_income").value),
    cb_person_default_on_file: document.getElementById("cb_person_default_on_file").value,
    cb_person_cred_hist_length: parseInt(document.getElementById("cb_person_cred_hist_length").value, 10),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `Server responded with status ${response.status}`);
    }

    const result = await response.json();
    renderResult(result, payload);
  } catch (err) {
    errorBox.textContent = `Prediction error: ${err.message}`;
    errorBox.classList.remove("hidden");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Evaluate Credit Risk";
  }
});