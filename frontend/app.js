const API_BASE = window.location.origin;
const TOKEN_KEY = "wallet_auth_token";

const el = {
  openLoginBtn: document.getElementById("openLoginBtn"),
  openRegisterBtn: document.getElementById("openRegisterBtn"),
  logoutBtn: document.getElementById("logoutBtn"),

  guestSection: document.getElementById("guestSection"),
  authSection: document.getElementById("authSection"),
  walletSection: document.getElementById("walletSection"),
  authLoginTab: document.getElementById("authLoginTab"),
  authRegisterTab: document.getElementById("authRegisterTab"),
  loginView: document.getElementById("loginView"),
  registerView: document.getElementById("registerView"),

  registerForm: document.getElementById("registerForm"),
  registerName: document.getElementById("registerName"),
  registerEmail: document.getElementById("registerEmail"),
  registerPassword: document.getElementById("registerPassword"),

  loginForm: document.getElementById("loginForm"),
  loginEmail: document.getElementById("loginEmail"),
  loginPassword: document.getElementById("loginPassword"),

  optionButtons: document.querySelectorAll(".option-btn"),
  walletViews: document.querySelectorAll(".wallet-view"),

  addForm: document.getElementById("addForm"),
  addAmount: document.getElementById("addAmount"),
  addDescription: document.getElementById("addDescription"),

  deductForm: document.getElementById("deductForm"),
  deductAmount: document.getElementById("deductAmount"),
  deductDescription: document.getElementById("deductDescription"),

  balanceBtn: document.getElementById("balanceBtn"),
  balanceOutput: document.getElementById("balanceOutput"),

  checkoutForm: document.getElementById("checkoutForm"),
  walletAmount: document.getElementById("walletAmount"),
  cardAmount: document.getElementById("cardAmount"),
  checkoutTotal: document.getElementById("checkoutTotal"),

  historyBtn: document.getElementById("historyBtn"),
  historyBody: document.getElementById("historyBody"),

  profileBtn: document.getElementById("profileBtn"),
  profileOutput: document.getElementById("profileOutput"),

  operationPlaceholder: document.getElementById("operationPlaceholder"),
  operationDetails: document.getElementById("operationDetails"),
  opAction: document.getElementById("opAction"),
  opRef: document.getElementById("opRef"),
  opLedgerCount: document.getElementById("opLedgerCount"),
  opSummary: document.getElementById("opSummary"),

  statusBox: document.getElementById("statusBox")
};

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function setStatus(message, type = "info") {
  el.statusBox.textContent = message;
  el.statusBox.classList.remove("success", "error");
  if (type === "success") el.statusBox.classList.add("success");
  if (type === "error") el.statusBox.classList.add("error");
}

function toJSON(data) {
  return JSON.stringify(data, null, 2);
}

function formatMoney(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : "0.00";
}

function renderOperationResult(action, data) {
  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  el.operationPlaceholder.classList.add("d-none");
  el.operationDetails.classList.remove("d-none");
  el.opAction.textContent = action;
  el.opRef.textContent = data.transactionRef || "-";
  el.opLedgerCount.textContent = String(data.ledgerEntriesPosted ?? "-");

  if (action === "Add Funds") {
    el.opSummary.textContent =
      `Added INR ${formatMoney(data.addedAmount)}. Balance moved from INR ${formatMoney(data.previousBalance)} to INR ${formatMoney(data.newBalance)}. Time: ${now}`;
    return;
  }
  if (action === "Deduct Funds") {
    el.opSummary.textContent =
      `Deducted INR ${formatMoney(data.deducted)}. New balance is INR ${formatMoney(data.newBalance)}. Time: ${now}`;
    return;
  }
  if (action === "Checkout") {
    el.opSummary.textContent =
      `Checkout completed. Wallet: INR ${formatMoney(data.paidByWallet)}, Card: INR ${formatMoney(data.paidByCard)}, Total: INR ${formatMoney(data.total)}. Remaining wallet balance: INR ${formatMoney(data.remainingBalance)}. Time: ${now}`;
    return;
  }

  el.opSummary.textContent = `Operation completed at ${now}.`;
}

function generateRequestKey(prefix) {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return `${prefix}_${window.crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`;
}

async function callApi(path, options = {}) {
  const {
    method = "GET",
    body = null,
    auth = false,
    idempotencyKey = ""
  } = options;

  const headers = { "Content-Type": "application/json" };

  if (auth) {
    const token = getToken();
    if (!token) throw new Error("Please login first.");
    headers.Authorization = `Bearer ${token}`;
  }

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data.detail ? ` ${data.detail}` : "";
    throw new Error(`${data.message || `Request failed (${response.status})`}${detail}`);
  }
  return data;
}

function switchAuthView(mode) {
  const isLogin = mode === "login";
  el.loginView.classList.toggle("d-none", !isLogin);
  el.registerView.classList.toggle("d-none", isLogin);
  el.authLoginTab.classList.toggle("btn-dark", isLogin);
  el.authLoginTab.classList.toggle("btn-outline-dark", !isLogin);
  el.authRegisterTab.classList.toggle("btn-dark", !isLogin);
  el.authRegisterTab.classList.toggle("btn-outline-dark", isLogin);
}

function switchWalletView(viewName) {
  el.walletViews.forEach((view) => {
    view.classList.toggle("d-none", view.id !== `view-${viewName}`);
  });
  el.optionButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });
}

function setAuthenticated(loggedIn) {
  el.guestSection.classList.toggle("d-none", loggedIn);
  el.walletSection.classList.toggle("d-none", !loggedIn);
}

el.openLoginBtn.addEventListener("click", () => {
  setAuthenticated(false);
  switchAuthView("login");
});

el.openRegisterBtn.addEventListener("click", () => {
  setAuthenticated(false);
  switchAuthView("register");
});

el.authLoginTab.addEventListener("click", () => switchAuthView("login"));
el.authRegisterTab.addEventListener("click", () => switchAuthView("register"));

el.optionButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const view = button.dataset.view;
    switchWalletView(view);

    try {
      if (view === "balance") {
        await loadBalance();
      }
      if (view === "history") {
        await loadHistory();
      }
    } catch (error) {
      setStatus(error.message, "error");
    }
  });
});

el.registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await callApi("/auth/register", {
      method: "POST",
      body: {
        name: el.registerName.value.trim(),
        email: el.registerEmail.value.trim(),
        password: el.registerPassword.value
      }
    });

    const registeredEmail = el.registerEmail.value.trim();
    el.registerForm.reset();
    el.loginEmail.value = registeredEmail;
    switchAuthView("login");
    setStatus("Registration successful. Please login now.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const data = await callApi("/auth/login", {
      method: "POST",
      body: {
        email: el.loginEmail.value.trim(),
        password: el.loginPassword.value
      }
    });
    if (!data.token) throw new Error("Token not found in login response.");

    setToken(data.token);
    el.loginForm.reset();
    setAuthenticated(true);
    switchWalletView("add");
    setStatus("Login successful. Wallet options are now available.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.logoutBtn.addEventListener("click", () => {
  clearToken();
  setAuthenticated(false);
  switchAuthView("login");
  setStatus("Logged out.", "success");
});

el.addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const requestKey = generateRequestKey("add");
    const data = await callApi("/wallet/add", {
      method: "POST",
      auth: true,
      idempotencyKey: requestKey,
      body: {
        amount: Number(el.addAmount.value),
        description: el.addDescription.value.trim()
      }
    });

    el.addForm.reset();
    renderOperationResult("Add Funds", data);
    setStatus(`${data.message || "Funds added."} Ref: ${data.transactionRef}`, "success");
    await loadBalance();
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.deductForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const requestKey = generateRequestKey("deduct");
    const data = await callApi("/wallet/deduct", {
      method: "POST",
      auth: true,
      idempotencyKey: requestKey,
      body: {
        amount: Number(el.deductAmount.value),
        description: el.deductDescription.value.trim()
      }
    });

    el.deductForm.reset();
    renderOperationResult("Deduct Funds", data);
    setStatus(`${data.message || "Funds deducted."} Ref: ${data.transactionRef}`, "success");
    await loadBalance();
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const requestKey = generateRequestKey("checkout");
    const data = await callApi("/wallet/checkout", {
      method: "POST",
      auth: true,
      idempotencyKey: requestKey,
      body: {
        walletAmount: Number(el.walletAmount.value),
        cardAmount: Number(el.cardAmount.value),
        total: Number(el.checkoutTotal.value)
      }
    });

    el.checkoutForm.reset();
    renderOperationResult("Checkout", data);
    setStatus(`${data.message || "Checkout successful."} Ref: ${data.transactionRef}`, "success");
    await loadBalance();
  } catch (error) {
    setStatus(error.message, "error");
  }
});

async function loadBalance() {
  const data = await callApi("/wallet/balance", { auth: true });
  el.balanceOutput.textContent = `Available Balance: INR ${formatMoney(data.balance)}`;
}

async function loadHistory() {
  const data = await callApi("/wallet/history", { auth: true });
  const items = data.transactions || [];
  if (items.length === 0) {
    el.historyBody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">No transactions found.</td></tr>';
    return;
  }

  el.historyBody.innerHTML = items
    .map((item) => {
      return `<tr>
        <td>${item.type}</td>
        <td>${Number(item.amount).toFixed(2)}</td>
        <td>${item.description || "-"}</td>
        <td>${item.ref_id || "-"}</td>
        <td>${item.created_at}</td>
      </tr>`;
    })
    .join("");
}

async function loadProfile() {
  const data = await callApi("/auth/me", { auth: true });
  el.profileOutput.textContent = toJSON(data);
}

el.balanceBtn.addEventListener("click", async () => {
  try {
    await loadBalance();
    setStatus("Balance loaded.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.historyBtn.addEventListener("click", async () => {
  try {
    await loadHistory();
    setStatus("History loaded.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

el.profileBtn.addEventListener("click", async () => {
  try {
    await loadProfile();
    setStatus("Profile loaded.", "success");
  } catch (error) {
    setStatus(error.message, "error");
  }
});

(() => {
  setAuthenticated(false);
  switchAuthView("login");
  setStatus("Welcome. Please login or register to continue.");
})();
