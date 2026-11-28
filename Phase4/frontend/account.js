const API_URL = "/api";
let spendingSeries = [];

// Shared language helpers (i18n.js)
const { setText, setRaw, setMoney, setDate, showError, makeError, fromResponse } = SmartStore;

document.addEventListener("DOMContentLoaded", () => {
    document.addEventListener("smartstore:languagechange", () => {
        if (spendingSeries.length) renderSpendingChart(spendingSeries);
    });

    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const logoutButton = document.getElementById("logout-button");

    if (loginForm) {
        loginForm.addEventListener("submit", loginCustomer);
        watchCardReader();

        // A card UID typed by hand + Enter, with no email: log in with the card
        document.getElementById("card_id").addEventListener("keydown", event => {
            const uid = event.target.value.trim();

            if (event.key === "Enter" && uid && !document.getElementById("email").value.trim()) {
                event.preventDefault();
                loginWithCard(uid);
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener("submit", registerCustomer);
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutCustomer);
    }

    const periodForm = document.getElementById("reporting-period-form");
    if (periodForm) {
        periodForm.addEventListener("submit", event => {
            event.preventDefault();
            loadReportingPeriod();
        });
    }

    const searchForm = document.getElementById("purchase-search-form");
    if (searchForm) {
        searchForm.addEventListener("submit", searchPurchaseHistory);
    }

    if (document.getElementById("customer-greeting")) {
        loadDashboard();
    }

    const closeButton = document.getElementById("close-details");

    if (closeButton) {
        closeButton.addEventListener("click", () => {
            document.getElementById("transaction-details").hidden = true;
        });
    }
});


// Message element used by the current page.
function messageElement() {
    return document.getElementById("form-message")
        || document.getElementById("dashboard-message");
}

// Display a message (a translation key) on the current page.
function showMessage(key, isError = false, vars) {
    const element = messageElement();
    if (!element) return;

    setText(element, key, vars);
    element.classList.toggle("error", isError);
    if (!isError) SmartStore.notify(key, vars);
}

// Display an error (translated when possible) on the current page.
function showFailure(error, fallbackKey) {
    const element = messageElement();
    if (!element) return;

    showError(element, error, fallbackKey);
    element.classList.add("error");
    SmartStore.showToast(element.textContent, true);
}


// CUSTOMER LOGIN
async function loginCustomer(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch(`${API_URL}/customer/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw response.status === 401
                ? makeError("err_login_failed")
                : fromResponse(data, "err_login_generic");
        }

        // Optional: link the membership card that was tapped on the reader
        const card_id = document.getElementById("card_id").value.trim();

        if (card_id) {
            const cardResponse = await fetch(`${API_URL}/customer/card`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({ card_id })
            });

            if (!cardResponse.ok) {
                // Already logged in at this point: log out again so the customer
                // can fix the card and try again from the same form
                await fetch(`${API_URL}/customer/logout`, { method: "POST", credentials: "same-origin" });
                throw fromResponse(await cardResponse.json(), "err_card_link_failed");
            }

            SmartStore.notifyOnNextPage("msg_card_linked");
            window.location.href = data.customer && data.customer.role === 1 ? "admin.html" : "account.html";
            return;
        }

        SmartStore.notifyOnNextPage("msg_login_success");
        window.location.href = data.customer && data.customer.role === 1 ? "admin.html" : "account.html";

    } catch (error) {
        showFailure(error, "err_login_generic");
    }
}


// CUSTOMER REGISTRATION
async function registerCustomer(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch(`${API_URL}/customer/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw fromResponse(data, "err_register_failed");
        }

        // Registration automatically logs the customer in.
        SmartStore.notifyOnNextPage("msg_registration_success");
        window.location.href = "account.html";

    } catch (error) {
        showFailure(error, "err_register_failed");
    }
}


// Login page: when a card is tapped on the ESP32 reader (MQTT), fill in the card field
// (same idea as the membership step at checkout)
async function watchCardReader() {
    const cardInput = document.getElementById("card_id");

    // Ignore cards that were tapped before this page was opened
    let lastScanId;

    try {
        const response = await fetch(`${API_URL}/membership/last-card`, { cache: "no-store" });
        lastScanId = (await response.json()).scan_id;
    } catch (error) {
        return; // the UID can still be typed in by hand
    }

    setInterval(async () => {
        try {
            const response = await fetch(`${API_URL}/membership/last-card`, { cache: "no-store" });
            const card = await response.json();

            if (card.uid && card.scan_id !== lastScanId) {
                lastScanId = card.scan_id;
                cardInput.value = card.uid;
                loginWithCard(card.uid);
            }
        } catch (error) {
            // Try again on the next second
        }
    }, 1000);
}


// Log in with a membership card instead of email + password
// (same route the checkout uses to recognize a member)
async function loginWithCard(uid) {
    showMessage("msg_card_detected", false, { uid });

    try {
        const response = await fetch(`${API_URL}/customer/card/scan`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify({ card_id: uid })
        });

        if (response.ok) {
            SmartStore.notifyOnNextPage("msg_card_login");
            window.location.href = "account.html";
            return;
        }

        if (response.status === 404) {
            // New card: keep the UID in the field so it gets linked
            // when the customer logs in with their email and password
            showMessage("msg_card_not_linked", true);
            return;
        }

        throw fromResponse(await response.json(), "err_login_generic");

    } catch (error) {
        showFailure(error, "err_login_generic");
    }
}


// LOAD CUSTOMER DASHBOARD
// (The link to admin.html for administrators is added by qol.js.)
async function loadDashboard() {
    try {
        const customerResponse = await fetch(`${API_URL}/customer/me`, {
            credentials: "same-origin"
        });

        if (customerResponse.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const customerData = await customerResponse.json();

        if (!customerResponse.ok) {
            throw fromResponse(customerData, "err_load_profile");
        }

        const customer = customerData.customer;

        setText(document.getElementById("customer-greeting"), "acct_hello", {
            name: customer.name
        });

        const membership = document.getElementById("membership-number");
        if (customer.membership_number) {
            setRaw(membership, customer.membership_number);
        } else {
            setText(membership, "not_assigned");
        }

        const cardStatus = document.getElementById("card-status");
        if (customer.card_id) {
            setText(cardStatus, "acct_card_linked", { last4: customer.card_id.slice(-4) });
        } else {
            setText(cardStatus, "acct_card_none");
        }

        document.getElementById("customer-points").textContent =
            customer.points ?? 0;

        await loadReportingPeriod();

    } catch (error) {
        showFailure(error, "err_load_profile");
    }
}


function reportingPeriodQuery() {
    const parameters = new URLSearchParams();
    const startDate = document.getElementById("period-start").value;
    const endDate = document.getElementById("period-end").value;
    if (startDate) parameters.set("start_date", startDate);
    if (endDate) parameters.set("end_date", endDate);
    const query = parameters.toString();
    return query ? `?${query}` : "";
}


// LOAD RECEIPTS AND SPENDING FOR THE SELECTED PERIOD
async function loadReportingPeriod() {
    await Promise.all([loadTransactions(), loadPurchaseSummary()]);
}


async function loadPurchaseSummary() {
    try {
        const response = await fetch(
            `${API_URL}/customer/purchase-summary${reportingPeriodQuery()}`,
            { credentials: "same-origin" }
        );

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        if (!response.ok) {
            throw fromResponse(data, "err_load_summary");
        }

        setMoney(document.getElementById("spending-total"), data.summary.total_spent);
        document.getElementById("transaction-count").textContent =
            data.summary.transaction_count;
    } catch (error) {
        showFailure(error, "err_load_summary");
    }
}


// LOAD TRANSACTION HISTORY
async function loadTransactions() {
    const transactionList = document.getElementById("transaction-list");

    try {
        const response = await fetch(`${API_URL}/customer/transactions${reportingPeriodQuery()}`, {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw fromResponse(data, "err_load_transactions");
        }

        const transactions = data.transactions || [];
        spendingSeries = groupTransactionsByDay(transactions);
        renderSpendingChart(spendingSeries);

        transactionList.replaceChildren();

        if (transactions.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "history-message";
            setText(emptyMessage, "tx_empty");
            transactionList.appendChild(emptyMessage);
            return;
        }

        transactions.forEach(transaction => {
            const card = document.createElement("div");
            card.className = "transaction-card";

            const information = document.createElement("div");
            information.className = "transaction-information";

            const title = document.createElement("h3");
            setText(title, "tx_title", { id: transaction.transaction_id });

            const date = document.createElement("p");
            setDate(date, transaction.date);

            const points = document.createElement("p");
            setText(points, "points_earned", { n: transaction.points_earned });

            const total = document.createElement("strong");
            setMoney(total, transaction.total);

            const detailsButton = document.createElement("button");
            detailsButton.type = "button";
            detailsButton.className = "transaction-details-btn";
            setText(detailsButton, "view_details");

            detailsButton.addEventListener("click", () => {
                loadTransactionDetails(transaction.transaction_id);
            });

            information.append(title, date, points);

            const rightSide = document.createElement("div");
            rightSide.className = "transaction-right";
            rightSide.append(total, detailsButton);

            card.append(information, rightSide);
            transactionList.appendChild(card);
        });

    } catch (error) {
        spendingSeries = [];
        document.getElementById("spending-chart").hidden = true;
        const chartMessage = document.getElementById("spending-chart-message");
        chartMessage.hidden = false;
        showError(chartMessage, error, "err_load_transactions");
        showError(transactionList, error, "err_load_transactions");
    }
}


function groupTransactionsByDay(transactions) {
    const dailyTotals = new Map();
    transactions.forEach(transaction => {
        const day = localDateKey(new Date(transaction.date));
        dailyTotals.set(day, (dailyTotals.get(day) || 0) + Number(transaction.total));
    });

    if (!dailyTotals.size) return [];

    const firstPurchaseDate = Array.from(dailyTotals.keys()).sort()[0];
    const startDate = document.getElementById("period-start").value || firstPurchaseDate;
    const endDate = document.getElementById("period-end").value || localDateKey(new Date());
    const cursor = new Date(`${startDate}T12:00:00`);
    const lastDate = new Date(`${endDate}T12:00:00`);
    const series = [];

    while (cursor <= lastDate) {
        const date = localDateKey(cursor);
        series.push({
            date,
            total: dailyTotals.get(date) || 0,
            hasPurchases: dailyTotals.has(date)
        });
        cursor.setDate(cursor.getDate() + 1);
    }

    return series;
}


function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}


function renderSpendingChart(series) {
    const chart = document.getElementById("spending-chart");
    const message = document.getElementById("spending-chart-message");
    chart.replaceChildren();

    if (!series.length) {
        chart.hidden = true;
        setText(message, "spending_chart_empty");
        message.hidden = false;
        return;
    }

    message.hidden = true;
    chart.hidden = false;

    const namespace = "http://www.w3.org/2000/svg";
    const left = 72;
    const right = 700;
    const top = 24;
    const bottom = 184;
    const maximum = series.reduce((highest, day) => Math.max(highest, day.total), 0);
    const scaleMaximum = maximum || 1;
    const points = series.map((day, index) => ({
        day,
        x: series.length === 1
            ? (left + right) / 2
            : left + index * (right - left) / (series.length - 1),
        y: bottom - (day.total / scaleMaximum) * (bottom - top)
    }));

    const addLine = (x1, y1, x2, y2, className) => {
        const line = document.createElementNS(namespace, "line");
        line.setAttribute("x1", x1);
        line.setAttribute("y1", y1);
        line.setAttribute("x2", x2);
        line.setAttribute("y2", y2);
        line.setAttribute("class", className);
        chart.appendChild(line);
    };
    const addLabel = (x, y, text, anchor) => {
        const label = document.createElementNS(namespace, "text");
        label.setAttribute("x", x);
        label.setAttribute("y", y);
        label.setAttribute("text-anchor", anchor);
        label.setAttribute("class", "spending-chart-label");
        label.textContent = text;
        chart.appendChild(label);
    };
    const formatDay = day => new Date(`${day}T12:00:00`).toLocaleDateString(
        SmartStore.lang === "fr" ? "fr-CA" : "en-CA",
        { month: "short", day: "numeric" }
    );

    addLine(left, top, right, top, "spending-chart-grid");
    addLine(left, bottom, right, bottom, "spending-chart-axis");
    addLabel(left - 8, top + 4, SmartStore.money(maximum), "end");
    addLabel(left - 8, bottom, SmartStore.money(0), "end");
    chart.setAttribute("aria-label", SmartStore.t("spending_chart_aria", {
        count: series.length
    }));

    if (points.length > 1) {
        const line = document.createElementNS(namespace, "polyline");
        line.setAttribute("points", points.map(point => `${point.x},${point.y}`).join(" "));
        line.setAttribute("class", "spending-chart-line");
        chart.appendChild(line);
    }

    points.filter(point => point.day.hasPurchases).forEach(({ day, x, y }) => {
        const circle = document.createElementNS(namespace, "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", "5");
        circle.setAttribute("class", "spending-chart-point");

        const title = document.createElementNS(namespace, "title");
        title.textContent = `${formatDay(day.date)} — ${SmartStore.money(day.total)}`;
        circle.appendChild(title);
        chart.appendChild(circle);
    });

    if (series.length === 1) {
        addLabel((left + right) / 2, 222, formatDay(series[0].date), "middle");
    } else {
        addLabel(left, 222, formatDay(series[0].date), "start");
        addLabel(right, 222, formatDay(series[series.length - 1].date), "end");
    }
}


// LOAD ONE TRANSACTION'S DETAILS
async function loadTransactionDetails(transactionId) {
    try {
        const response = await fetch(
            `${API_URL}/customer/transactions/${transactionId}`,
            {
                credentials: "same-origin"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw fromResponse(data, "err_load_details");
        }

        const detailsSection = document.getElementById("transaction-details");
        const itemsContainer = document.getElementById("transaction-items");

        itemsContainer.replaceChildren();

        setDate(document.getElementById("detail-transaction-date"), data.transaction.date);
        setMoney(document.getElementById("detail-total"), data.transaction.total);
        setText(document.getElementById("detail-points"), "points_earned", {
            n: data.transaction.points_earned
        });

        (data.items || []).forEach(item => {
            const row = document.createElement("div");
            row.className = "transaction-item";

            const name = document.createElement("span");
            name.textContent = `${item.product_name} × ${item.quantity}`;

            const unitPrice = document.createElement("span");
            setMoney(unitPrice, item.price);

            const lineTotal = document.createElement("strong");
            setMoney(lineTotal, item.line_total);

            row.append(name, unitPrice, lineTotal);
            itemsContainer.appendChild(row);
        });

        detailsSection.hidden = false;
        detailsSection.scrollIntoView({ behavior: "smooth" });

    } catch (error) {
        showFailure(error, "err_load_details");
    }
}


async function searchPurchaseHistory(event) {
    event.preventDefault();
    const query = document.getElementById("purchase-search-query").value.trim();
    const resultsContainer = document.getElementById("purchase-search-results");
    const historySection = document.getElementById("purchase-price-history");
    historySection.hidden = true;
    resultsContainer.replaceChildren();

    if (!query) return;

    try {
        const response = await fetch(
            `${API_URL}/customer/purchase-search?q=${encodeURIComponent(query)}`,
            { credentials: "same-origin" }
        );
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        if (!response.ok) {
            throw fromResponse(data, "err_search_purchases");
        }

        if (!data.products.length) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "history-message";
            setText(emptyMessage, "purchase_search_empty");
            resultsContainer.appendChild(emptyMessage);
            return;
        }

        data.products.forEach(product => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "purchase-search-result";
            button.setAttribute("aria-label", SmartStore.t("purchase_search_result", {
                name: product.product_name,
                n: product.times_purchased
            }));

            const name = document.createElement("strong");
            name.textContent = product.product_name;
            const count = document.createElement("span");
            setText(count, "purchase_count", { n: product.times_purchased });
            button.append(name, count);
            button.addEventListener("click", () => loadProductPurchaseHistory(product.product_id));
            resultsContainer.appendChild(button);
        });
    } catch (error) {
        showFailure(error, "err_search_purchases");
    }
}


async function loadProductPurchaseHistory(productId) {
    try {
        const response = await fetch(
            `${API_URL}/customer/products/${productId}/purchase-history`,
            { credentials: "same-origin" }
        );
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        if (!response.ok) {
            throw fromResponse(data, "err_search_purchases");
        }

        const section = document.getElementById("purchase-price-history");
        const purchases = data.purchases || [];
        setRaw(document.getElementById("purchase-history-title"), data.product.product_name);
        setText(document.getElementById("purchase-history-count"), "purchase_count", {
            n: data.product.times_purchased
        });
        renderPriceTrend(purchases, data.product.product_name);

        const list = document.getElementById("purchase-price-list");
        list.replaceChildren();
        purchases.forEach(purchase => {
            const row = document.createElement("div");
            row.className = "purchase-price-row";

            const date = document.createElement("span");
            setDate(date, purchase.date);

            const quantity = document.createElement("span");
            if (purchase.quantity > 1) {
                setText(quantity, "quantity_purchased", { n: purchase.quantity });
            }

            const price = document.createElement("strong");
            const priceLabel = document.createElement("span");
            setText(priceLabel, "unit_price");
            setMoney(price, purchase.unit_price);
            row.append(date, quantity, priceLabel, price);
            list.appendChild(row);
        });

        section.hidden = false;
        section.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (error) {
        showFailure(error, "err_search_purchases");
    }
}


function renderPriceTrend(purchases, productName) {
    const chart = document.getElementById("price-trend-chart");
    const namespace = "http://www.w3.org/2000/svg";
    chart.replaceChildren();
    chart.setAttribute("aria-label", SmartStore.t("price_trend_aria", {
        name: productName
    }));

    const values = purchases.map(purchase => Number(purchase.unit_price));
    const minimum = values.reduce((lowest, value) => Math.min(lowest, value), Infinity);
    const maximum = values.reduce((highest, value) => Math.max(highest, value), -Infinity);
    const left = 62;
    const right = 368;
    const top = 18;
    const bottom = 112;
    const points = purchases.map((purchase, index) => {
        const x = purchases.length === 1
            ? (left + right) / 2
            : left + index * (right - left) / (purchases.length - 1);
        const y = maximum === minimum
            ? (top + bottom) / 2
            : bottom - ((Number(purchase.unit_price) - minimum) / (maximum - minimum)) * (bottom - top);
        return { x, y, purchase };
    });

    const baseline = document.createElementNS(namespace, "line");
    baseline.setAttribute("x1", left);
    baseline.setAttribute("x2", right);
    baseline.setAttribute("y1", bottom);
    baseline.setAttribute("y2", bottom);
    baseline.setAttribute("class", "price-chart-axis");
    chart.appendChild(baseline);

    const addLabel = (x, y, text, anchor) => {
        const label = document.createElementNS(namespace, "text");
        label.setAttribute("x", x);
        label.setAttribute("y", y);
        label.setAttribute("text-anchor", anchor);
        label.setAttribute("class", "price-chart-label");
        label.textContent = text;
        chart.appendChild(label);
    };

    addLabel(left - 8, top + 4, SmartStore.money(maximum), "end");
    addLabel(left - 8, bottom, SmartStore.money(minimum), "end");
    const dateLocale = SmartStore.lang === "fr" ? "fr-CA" : "en-CA";
    addLabel(left, 140, new Date(purchases[0].date).toLocaleDateString(dateLocale, {
        month: "short",
        day: "numeric"
    }), "start");
    addLabel(right, 140, new Date(purchases[purchases.length - 1].date).toLocaleDateString(dateLocale, {
        month: "short",
        day: "numeric"
    }), "end");

    if (points.length > 1) {
        const line = document.createElementNS(namespace, "polyline");
        line.setAttribute("points", points.map(point => `${point.x},${point.y}`).join(" "));
        line.setAttribute("class", "price-chart-line");
        chart.appendChild(line);
    }

    points.forEach(({ x, y, purchase }) => {
        const circle = document.createElementNS(namespace, "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", "5");
        circle.setAttribute("class", "price-chart-point");

        const title = document.createElementNS(namespace, "title");
        title.textContent = `${SmartStore.formatDate(purchase.date)} — ${SmartStore.money(purchase.unit_price)}`;
        circle.appendChild(title);
        chart.appendChild(circle);
    });
}


// CUSTOMER LOGOUT
async function logoutCustomer() {
    try {
        const response = await fetch(`${API_URL}/customer/logout`, {
            method: "POST",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw makeError("err_logout");
        }

        SmartStore.notifyOnNextPage("msg_logout_success");
        window.location.href = "index.html";

    } catch (error) {
        showFailure(error, "err_logout");
    }
}
