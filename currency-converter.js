// ========== DARK MODE TOGGLE ==========
const themeToggle = document.getElementById("theme-toggle");
const body = document.body;

if (localStorage.getItem("theme") === "dark") {
    body.classList.add("dark");
    themeToggle.textContent = "☀️ Light Mode";
} else {
    themeToggle.textContent = "🌙 Dark Mode";
}

themeToggle.addEventListener("click", () => {
    body.classList.toggle("dark");
    if (body.classList.contains("dark")) {
        localStorage.setItem("theme", "dark");
        themeToggle.textContent = "☀️ Light Mode";
    } else {
        localStorage.setItem("theme", "light");
        themeToggle.textContent = "🌙 Dark Mode";
    }
});

// ========== GLOBAL VARIABLES ==========
let currencies = [];
let fromCurrency = "USD";
let toCurrency = "EUR";
let liveRates = {}; // Store all live rates

// ========== LOAD ALL CURRENCIES AND RATES ==========
async function loadAllCurrenciesAndRates() {
    const fromSearch = document.getElementById("from-search");
    const toSearch = document.getElementById("to-search");
    const convertBtn = document.getElementById("convert");
    
    fromSearch.placeholder = "Loading currencies...";
    toSearch.placeholder = "Loading currencies...";
    convertBtn.disabled = true;
    convertBtn.textContent = "⏳ Loading...";
    
    try {
        // Fetch all currency symbols
        const symbolsResponse = await fetch("https://api.exchangerate.host/symbols");
        const symbolsData = await symbolsResponse.json();
        
        if (symbolsData.symbols) {
            currencies = Object.keys(symbolsData.symbols).map(key => ({
                code: key,
                name: symbolsData.symbols[key].description
            }));
            console.log(`✅ Loaded ${currencies.length} currencies from API`);
        } else {
            throw new Error("Failed to load symbols");
        }
        
        // Fetch live rates (using USD as base)
        const ratesResponse = await fetch("https://api.exchangerate.host/latest?base=USD");
        const ratesData = await ratesResponse.json();
        
        if (ratesData.rates) {
            liveRates = ratesData.rates;
            liveRates["USD"] = 1; // Add USD itself
            console.log(`✅ Loaded live rates for ${Object.keys(liveRates).length} currencies`);
        } else {
            throw new Error("Failed to load rates");
        }
        
    } catch (error) {
        console.error("⚠️ API Error:", error);
        // Fallback - common currencies with approximate rates
        currencies = [
            { code: "USD", name: "US Dollar" }, { code: "EUR", name: "Euro" },
            { code: "GBP", name: "British Pound" }, { code: "PKR", name: "Pakistani Rupee" },
            { code: "INR", name: "Indian Rupee" }, { code: "JPY", name: "Japanese Yen" },
            { code: "CAD", name: "Canadian Dollar" }, { code: "AUD", name: "Australian Dollar" },
            { code: "CHF", name: "Swiss Franc" }, { code: "CNY", name: "Chinese Yuan" },
            { code: "NZD", name: "New Zealand Dollar" }, { code: "BRL", name: "Brazilian Real" },
            { code: "ZAR", name: "South African Rand" }, { code: "MXN", name: "Mexican Peso" },
            { code: "SGD", name: "Singapore Dollar" }, { code: "HKD", name: "Hong Kong Dollar" },
            { code: "SEK", name: "Swedish Krona" }, { code: "KRW", name: "South Korean Won" },
            { code: "TRY", name: "Turkish Lira" }, { code: "RUB", name: "Russian Ruble" },
            { code: "AED", name: "UAE Dirham" }, { code: "SAR", name: "Saudi Riyal" },
            { code: "THB", name: "Thai Baht" }, { code: "MYR", name: "Malaysian Ringgit" },
            { code: "IDR", name: "Indonesian Rupiah" }, { code: "PHP", name: "Philippine Peso" },
            { code: "VND", name: "Vietnamese Dong" }, { code: "EGP", name: "Egyptian Pound" },
            { code: "NGN", name: "Nigerian Naira" }, { code: "KES", name: "Kenyan Shilling" }
        ];
        
        // Fallback rates
        liveRates = {
            "USD": 1, "EUR": 0.92, "GBP": 0.79, "PKR": 278.50, "INR": 83.50,
            "JPY": 148.50, "CAD": 1.36, "AUD": 1.52, "CHF": 0.88, "CNY": 7.24,
            "NZD": 1.64, "BRL": 5.12, "ZAR": 18.90, "MXN": 16.80, "SGD": 1.34,
            "HKD": 7.82, "SEK": 10.55, "KRW": 1340, "TRY": 32.15, "RUB": 91.50,
            "AED": 3.67, "SAR": 3.75, "THB": 36.50, "MYR": 4.75, "IDR": 15750,
            "PHP": 56.20, "VND": 25400, "EGP": 48.50, "NGN": 1480, "KES": 132
        };
    } finally {
        fromSearch.placeholder = "Search currency...";
        toSearch.placeholder = "Search currency...";
        convertBtn.disabled = false;
        convertBtn.textContent = "💱 Convert";
        displayCurrencies("from");
        displayCurrencies("to");
    }
}

// ========== GET LIVE EXCHANGE RATE (Supports ANY currency) ==========
async function getExchangeRate(from, to, amount) {
    // First check if we have live rates loaded
    if (liveRates && Object.keys(liveRates).length > 0) {
        // Check if both currencies exist in our rates
        if (liveRates[from] && liveRates[to]) {
            // Convert using live rates: from → USD → to
            const fromRate = liveRates[from];  // How many 'from' equals 1 USD
            const toRate = liveRates[to];      // How many 'to' equals 1 USD
            
            // Calculate cross rate
            const rate = toRate / fromRate;
            const convertedAmount = (amount * rate).toFixed(2);
            
            console.log(`✅ ${amount} ${from} = ${convertedAmount} ${to} (Rate: ${rate.toFixed(4)})`);
            
            return {
                convertedAmount: convertedAmount,
                rate: rate,
                source: "live-rates"
            };
        }
    }
    
    // If live rates don't have the currencies, try direct API call
    try {
        console.log(`🌐 Fetching live rate for ${from}→${to}`);
        const response = await fetch(`https://api.exchangerate.host/convert?from=${from}&to=${to}&amount=${amount}`);
        const data = await response.json();
        
        if (data.success && data.result) {
            const rate = data.info?.rate || (data.result / amount);
            console.log(`✅ API rate: ${amount} ${from} = ${data.result.toFixed(2)} ${to}`);
            return {
                convertedAmount: data.result.toFixed(2),
                rate: rate,
                source: "api-direct"
            };
        } else {
            throw new Error("API returned invalid data");
        }
    } catch (error) {
        console.error(`❌ Failed to get rate for ${from}→${to}:`, error);
        
        // Last resort: return 1:1 with warning
        return {
            convertedAmount: amount.toFixed(2),
            rate: 1.0,
            source: "default",
            error: true
        };
    }
}

// ========== DISPLAY CURRENCIES ==========
function displayCurrencies(type, filter = "") {
    const list = document.getElementById(`${type}-list`);
    const searchTerm = filter.toLowerCase();
    
    let filtered = currencies;
    if (searchTerm) {
        filtered = currencies.filter(c => 
            c.code.toLowerCase().includes(searchTerm) || 
            c.name.toLowerCase().includes(searchTerm)
        );
    }
    
    list.innerHTML = "";
    
    if (filtered.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No currencies found";
        li.style.padding = "12px 16px";
        li.style.color = "#888";
        list.appendChild(li);
        return;
    }
    
    // Limit to 200 for performance, but show most relevant first
    const displayFiltered = filtered.slice(0, 200);
    
    displayFiltered.forEach(currency => {
        const li = document.createElement("li");
        li.textContent = `${currency.code} - ${currency.name}`;
        li.dataset.code = currency.code;
        list.appendChild(li);
    });
    
    if (filtered.length > 200) {
        const li = document.createElement("li");
        li.textContent = `+ ${filtered.length - 200} more currencies...`;
        li.style.color = "#888";
        li.style.fontStyle = "italic";
        li.style.cursor = "default";
        list.appendChild(li);
    }
}

// ========== SETUP DROPDOWNS ==========
function setupDropdown(type) {
    const search = document.getElementById(`${type}-search`);
    const list = document.getElementById(`${type}-list`);
    
    search.addEventListener("focus", () => {
        displayCurrencies(type);
        list.classList.add("show");
    });
    
    search.addEventListener("input", (e) => {
        displayCurrencies(type, e.target.value);
        list.classList.add("show");
    });
    
    list.addEventListener("click", (e) => {
        if (e.target.tagName === "LI" && e.target.dataset.code) {
            search.value = e.target.dataset.code;
            list.classList.remove("show");
            
            if (type === "from") fromCurrency = e.target.dataset.code;
            else toCurrency = e.target.dataset.code;
        }
    });
    
    document.addEventListener("click", (e) => {
        if (!search.parentElement.contains(e.target)) {
            list.classList.remove("show");
        }
    });
}

// ========== PERFORM CONVERSION ==========
async function convertCurrency() {
    const amountInput = document.getElementById("amount");
    const amount = parseFloat(amountInput.value);
    const resultDiv = document.getElementById("result");
    const resultText = document.getElementById("result-text");
    const copyBtn = document.getElementById("copy-result");
    
    if (isNaN(amount) || amount <= 0) {
        resultText.textContent = "⚠️ Please enter a valid amount greater than 0";
        resultDiv.style.background = "#fee2e2";
        setTimeout(() => {
            resultDiv.style.background = "";
        }, 1500);
        return;
    }
    
    const fromInput = document.getElementById("from-search").value;
    const toInput = document.getElementById("to-search").value;
    
    fromCurrency = fromInput || "USD";
    toCurrency = toInput || "EUR";
    
    resultText.textContent = "🔄 Fetching live exchange rate...";
    copyBtn.style.display = "none";
    
    try {
        const { convertedAmount, rate, source, error } = await getExchangeRate(fromCurrency, toCurrency, amount);
        
        if (error) {
            resultText.innerHTML = `⚠️ Could not convert ${fromCurrency} to ${toCurrency}. Try another pair.`;
            resultDiv.style.background = "#fee2e2";
        } else {
            resultText.innerHTML = `${amount} ${fromCurrency} = <strong>${convertedAmount} ${toCurrency}</strong>`;
            resultDiv.style.background = "#d1fae5";
            
            // Add a small note if using approximate rates
            if (source === "default") {
                resultText.innerHTML += `<small style="display:block; font-size:0.7rem;">(Approximate rate)</small>`;
            }
        }
        
        setTimeout(() => {
            resultDiv.style.background = "";
        }, 500);
        
        copyBtn.style.display = "inline-block";
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(`${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}`);
            copyBtn.textContent = "✅ Copied!";
            setTimeout(() => {
                copyBtn.textContent = "📋 Copy";
            }, 2000);
        };
        
        if (!error) {
            addToHistory(amount, fromCurrency, convertedAmount, toCurrency, rate);
        }
        
    } catch (error) {
        resultText.textContent = "❌ Conversion failed. Check your internet connection.";
        resultDiv.style.background = "#fee2e2";
        console.error(error);
    }
}

// ========== HISTORY MANAGEMENT ==========
let conversionHistory = [];

function addToHistory(amount, from, converted, to, rate) {
    const historyItem = {
        id: Date.now(),
        amount: amount,
        from: from,
        converted: converted,
        to: to,
        rate: typeof rate === 'number' ? rate.toFixed(4) : rate,
        timestamp: new Date().toLocaleTimeString()
    };
    
    conversionHistory.unshift(historyItem);
    
    if (conversionHistory.length > 10) conversionHistory.pop();
    
    localStorage.setItem("conversionHistory", JSON.stringify(conversionHistory));
    updateHistoryUI();
    
    const historyDiv = document.querySelector(".history");
    historyDiv.classList.add("active");
}

function updateHistoryUI() {
    const historyList = document.getElementById("history-list");
    historyList.innerHTML = "";
    
    if (conversionHistory.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No conversions yet";
        li.className = "empty-history";
        historyList.appendChild(li);
        return;
    }
    
    conversionHistory.forEach(item => {
        const li = document.createElement("li");
        li.innerHTML = `
            <span>${item.amount} ${item.from} → ${item.converted} ${item.to}</span>
            <small style="opacity:0.7; font-size:0.7rem;">${item.timestamp}</small>
            <button class="delete-history-item" data-id="${item.id}">🗑️</button>
        `;
        historyList.appendChild(li);
    });
    
    document.querySelectorAll(".delete-history-item").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const id = parseInt(btn.dataset.id);
            conversionHistory = conversionHistory.filter(item => item.id !== id);
            localStorage.setItem("conversionHistory", JSON.stringify(conversionHistory));
            updateHistoryUI();
            e.stopPropagation();
        });
    });
}

function loadHistory() {
    const saved = localStorage.getItem("conversionHistory");
    if (saved) {
        conversionHistory = JSON.parse(saved);
        updateHistoryUI();
        
        if (conversionHistory.length > 0) {
            document.querySelector(".history").classList.add("active");
        }
    }
}

// ========== SWAP CURRENCIES ==========
function swapCurrencies() {
    const fromSearch = document.getElementById("from-search");
    const toSearch = document.getElementById("to-search");
    
    const temp = fromSearch.value;
    fromSearch.value = toSearch.value;
    toSearch.value = temp;
    
    fromCurrency = fromSearch.value || "USD";
    toCurrency = toSearch.value || "EUR";
    
    const swapBtn = document.getElementById("swap");
    swapBtn.style.transform = "rotate(180deg)";
    setTimeout(() => {
        swapBtn.style.transform = "";
    }, 300);
}

// ========== CLEAR HISTORY ==========
function setupClearHistory() {
    const clearBtn = document.getElementById("clear-history");
    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            conversionHistory = [];
            localStorage.removeItem("conversionHistory");
            updateHistoryUI();
        });
    }
}

// ========== COLLAPSIBLE HISTORY ==========
function setupHistoryToggle() {
    const historyHeader = document.querySelector(".history-header");
    const historyDiv = document.querySelector(".history");
    
    if (historyHeader) {
        historyHeader.addEventListener("click", () => {
            historyDiv.classList.toggle("active");
        });
    }
}

// ========== AMOUNT VALIDATION ==========
function setupAmountValidation() {
    const amountInput = document.getElementById("amount");
    
    amountInput.addEventListener("input", () => {
        if (amountInput.value < 0) amountInput.value = 0;
    });
}

// ========== INITIALIZE APP ==========
async function init() {
    setupDropdown("from");
    setupDropdown("to");
    
    document.getElementById("from-search").value = "USD";
    document.getElementById("to-search").value = "PKR";
    document.getElementById("amount").value = "1";
    
    document.getElementById("convert").addEventListener("click", convertCurrency);
    document.getElementById("swap").addEventListener("click", swapCurrencies);
    
    document.getElementById("amount").addEventListener("keypress", (e) => {
        if (e.key === "Enter") convertCurrency();
    });
    
    setupHistoryToggle();
    setupClearHistory();
    setupAmountValidation();
    
    loadHistory();
    await loadAllCurrenciesAndRates();
}

// Start the app
init();