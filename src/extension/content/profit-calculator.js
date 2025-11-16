// Jumia Seller Optimizer - Smart Calculator Engine
// PC Calculator Layout with AI-Powered Profit Calculations

(function () {
  "use strict";

  // Default commission rates (fallback) - Kenya focused
  const DEFAULT_COMMISSION_RATES = {
    "Audio & Hifi": 10.0,
    Automotive: 20.0,
    Bedding: 15.0,
    "Bulky Sporting Goods": 18.0,
    Camera: 10.0,
    Computers: 8.0,
    "Computing Accessories": 15.0,
    Cooktops: 10.0,
    Cookware: 20.0,
    "Data Storage": 15.0,
    "Desktops & Monitors": 15.0,
    Diapers: 15.0,
    "Electronics Accessories": 15.0,
    Fashion: 15.0,
    Fragrances: 22.0,
    Furniture: 20.0,
    "Gaming Consoles": 12.0,
    Grocery: 20.0,
    "Hair Extensions": 22.0,
    "Hair tools & beauty appliances": 15.0,
    "Health & Beauty": 22.0,
    Home: 20.0,
    "Kids & Baby": 20.0,
    "Large Appliances": 10.0,
    Lighting: 15.0,
    "Mobile Phones": 6.0,
    "Printers & Scanners": 15.0,
    "Small Appliances": 12.0,
    "Sporting Goods": 18.0,
  };

  // Default commission rate if category not found
  const DEFAULT_COMMISSION_RATE = 15.0;

  // Default currency - Kenyan Shilling
  const DEFAULT_CURRENCY = "KES";
  const CURRENCY_SYMBOL = "KSh";

  /**
   * Smart Calculator Class
   * PC Calculator Layout with AI-Powered Profit Calculations
   */
  class SmartCalculator {
    constructor() {
      this.commissionRates = { ...DEFAULT_COMMISSION_RATES };
      this.categories = [];
      this.apiBaseUrl = "https://your-dashboard-domain.com"; // Will be set from extension settings
      this.currency = DEFAULT_CURRENCY;
      this.currencySymbol = CURRENCY_SYMBOL;
      this.calculatorUI = null;
      this.isVisible = false;
    }

    /**
     * Initialize with API base URL
     */
    async initialize(apiBaseUrl) {
      this.apiBaseUrl = apiBaseUrl;
      await this.loadCategories();
    }

    /**
     * Load categories from dashboard API
     */
    async loadCategories() {
      try {
        const response = await fetch(`${this.apiBaseUrl}/api/categories`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const data = await response.json();
          this.categories = data.categories || [];
          // Update commission rates from API
          this.categories.forEach((cat) => {
            this.commissionRates[cat.name] = cat.commissionPercent;
          });
        }
      } catch (error) {
        console.warn(
          "Failed to load categories from API, using defaults:",
          error
        );
      }
    }

    /**
     * Get commission rate for a specific category
     * @param {string} category - Product category
     * @returns {number} Commission rate percentage
     */
    getCommissionRate(category) {
      if (!category) return DEFAULT_COMMISSION_RATE;

      // Try exact match first
      if (this.commissionRates[category]) {
        return this.commissionRates[category];
      }

      // Try case-insensitive match
      const normalizedCategory = category.toLowerCase();
      for (const [key, rate] of Object.entries(this.commissionRates)) {
        if (key.toLowerCase() === normalizedCategory) {
          return rate;
        }
      }

      // Try partial match
      for (const [key, rate] of Object.entries(this.commissionRates)) {
        if (
          key.toLowerCase().includes(normalizedCategory) ||
          normalizedCategory.includes(key.toLowerCase())
        ) {
          return rate;
        }
      }

      return DEFAULT_COMMISSION_RATE;
    }

    /**
     * Auto-detect category from product title and description
     * @param {string} title - Product title
     * @param {string} description - Product description
     * @returns {string} Detected category name
     */
    autoDetectCategory(title, description = "") {
      const text = (title + " " + description).toLowerCase();

      // Try to match against known categories
      for (const category of this.categories) {
        const categoryWords = category.name.toLowerCase().split(" ");
        const matches = categoryWords.filter(
          (word) => text.includes(word) && word.length > 2
        ).length;

        if (matches >= Math.min(2, categoryWords.length)) {
          return category.name;
        }
      }

      // Fallback to keyword matching
      const keywords = {
        "Mobile Phones": [
          "phone",
          "mobile",
          "smartphone",
          "iphone",
          "samsung",
          "huawei",
        ],
        Computers: ["laptop", "computer", "notebook", "pc", "macbook"],
        Fashion: ["shirt", "dress", "shoe", "bag", "watch", "jewelry"],
        "Electronics Accessories": [
          "charger",
          "cable",
          "case",
          "headphone",
          "earphone",
        ],
        Home: ["kitchen", "bathroom", "bedroom", "living room", "appliance"],
      };

      for (const [category, categoryKeywords] of Object.entries(keywords)) {
        if (categoryKeywords.some((keyword) => text.includes(keyword))) {
          return category;
        }
      }

      return "General";
    }

    /**
     * Get AI price recommendation
     * @param {Object} inputs - Calculation inputs
     * @returns {Promise<Object>} AI recommendation
     */
    async getAIRecommendation(inputs) {
      try {
        const response = await fetch(`${this.apiBaseUrl}/api/recommend/price`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            buyingPrice: inputs.costPrice,
            shippingCost: inputs.shippingCost || 0,
            packagingCost: inputs.packagingCost || 0,
            commissionPercent: this.getCommissionRate(inputs.category),
            desiredPrice: inputs.sellingPrice,
            categoryId: inputs.categoryId,
            competitorData: inputs.competitorData,
          }),
        });

        if (response.ok) {
          return await response.json();
        } else {
          console.warn("AI recommendation failed:", response.status);
          return null;
        }
      } catch (error) {
        console.error("AI recommendation error:", error);
        return null;
      }
    }

    /**
     * Calculate comprehensive profit analysis
     * @param {Object} inputs - Calculation inputs
     * @param {string} inputs.category - Product category
     * @param {number} inputs.costPrice - Product cost price
     * @param {number} inputs.sellingPrice - Selling price on Jumia
     * @param {number} inputs.shippingCost - Shipping cost (optional)
     * @param {number} inputs.packagingCost - Packaging cost (optional)
     * @param {number} inputs.additionalCosts - Other costs (optional)
     * @param {number} inputs.customCommissionRate - Override commission rate (optional)
     * @returns {Object} Detailed profit analysis
     */
    calculateProfit(inputs) {
      try {
        // Validate inputs
        const validation = this.validateInputs(inputs);
        if (!validation.isValid) {
          return {
            success: false,
            error: validation.error,
            details: validation.details,
          };
        }

        // Extract and normalize inputs
        const {
          category = "",
          costPrice = 0,
          sellingPrice = 0,
          shippingCost = 0,
          packagingCost = 0,
          additionalCosts = 0,
          customCommissionRate = null,
        } = inputs;

        // Get commission rate
        const commissionRate =
          customCommissionRate !== null
            ? customCommissionRate
            : this.getCommissionRate(category);

        // Calculate commission amount
        const commissionAmount = (sellingPrice * commissionRate) / 100;

        // Calculate total costs
        const totalCosts =
          costPrice + shippingCost + packagingCost + additionalCosts;

        // Calculate net profit
        const netProfit = sellingPrice - totalCosts - commissionAmount;

        // Calculate profit margin (as percentage of selling price)
        const profitMargin =
          sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;

        // Calculate ROI (return on investment)
        const roi = totalCosts > 0 ? (netProfit / totalCosts) * 100 : 0;

        // Calculate breakeven price
        const breakevenPrice = totalCosts / (1 - commissionRate / 100);

        // Calculate markup percentage
        const markup =
          costPrice > 0 ? ((sellingPrice - costPrice) / costPrice) * 100 : 0;

        // Determine profitability status
        const profitabilityStatus = this.getProfitabilityStatus(
          netProfit,
          profitMargin
        );

        return {
          success: true,
          inputs: {
            category,
            costPrice,
            sellingPrice,
            shippingCost,
            packagingCost,
            additionalCosts,
            commissionRate,
          },
          results: {
            commission_rate: commissionRate,
            commission_amount: commissionAmount,
            total_costs: totalCosts,
            net_profit: netProfit,
            profit_margin: profitMargin,
            roi: roi,
            breakeven_price: breakevenPrice,
            markup_percentage: markup,
            profitability_status: profitabilityStatus,
          },
          breakdown: {
            revenue: sellingPrice,
            costs: {
              product_cost: costPrice,
              shipping_cost: shippingCost,
              packaging_cost: packagingCost,
              additional_costs: additionalCosts,
              jumia_commission: commissionAmount,
              total: totalCosts + commissionAmount,
            },
            profit: {
              gross_profit: sellingPrice - costPrice,
              net_profit: netProfit,
              profit_per_unit: netProfit,
            },
          },
        };
      } catch (error) {
        return {
          success: false,
          error: "Calculation error",
          details: error.message,
        };
      }
    }

    /**
     * Validate calculation inputs
     * @param {Object} inputs - Input parameters
     * @returns {Object} Validation result
     */
    validateInputs(inputs) {
      const errors = [];

      if (!inputs || typeof inputs !== "object") {
        return {
          isValid: false,
          error: "Invalid input format",
          details: "Inputs must be an object",
        };
      }

      // Validate numeric fields
      const numericFields = [
        "costPrice",
        "sellingPrice",
        "shippingCost",
        "packagingCost",
        "additionalCosts",
        "customCommissionRate",
      ];

      for (const field of numericFields) {
        if (inputs[field] !== undefined && inputs[field] !== null) {
          const value = Number(inputs[field]);
          if (isNaN(value) || value < 0) {
            errors.push(`${field} must be a non-negative number`);
          }
        }
      }

      // Validate required fields
      if (!inputs.sellingPrice || inputs.sellingPrice <= 0) {
        errors.push("Selling price is required and must be greater than 0");
      }

      if (!inputs.costPrice || inputs.costPrice <= 0) {
        errors.push("Cost price is required and must be greater than 0");
      }

      // Validate commission rate if provided
      if (
        inputs.customCommissionRate !== undefined &&
        inputs.customCommissionRate !== null
      ) {
        const rate = Number(inputs.customCommissionRate);
        if (isNaN(rate) || rate < 0 || rate > 100) {
          errors.push("Commission rate must be between 0 and 100");
        }
      }

      return {
        isValid: errors.length === 0,
        error: errors.length > 0 ? "Validation failed" : null,
        details: errors.join("; "),
      };
    }

    /**
     * Determine profitability status
     * @param {number} netProfit - Net profit amount
     * @param {number} profitMargin - Profit margin percentage
     * @returns {Object} Status information
     */
    getProfitabilityStatus(netProfit, profitMargin) {
      if (netProfit > 0) {
        if (profitMargin >= 20) {
          return {
            status: "excellent",
            message: "Excellent profit margin",
            color: "success",
          };
        } else if (profitMargin >= 10) {
          return {
            status: "good",
            message: "Good profit margin",
            color: "success",
          };
        } else if (profitMargin >= 5) {
          return {
            status: "fair",
            message: "Fair profit margin",
            color: "warning",
          };
        } else {
          return {
            status: "low",
            message: "Low profit margin",
            color: "warning",
          };
        }
      } else if (netProfit === 0) {
        return {
          status: "breakeven",
          message: "Breakeven point",
          color: "info",
        };
      } else {
        return {
          status: "loss",
          message: "Loss - not profitable",
          color: "error",
        };
      }
    }

    /**
     * Get all available categories
     * @returns {Array} List of categories
     */
    getCategories() {
      return Object.keys(this.commissionRates).sort();
    }

    /**
     * Update commission rates
     * @param {Object} newRates - New commission rates
     * @returns {boolean} Success status
     */
    updateCommissionRates(newRates) {
      try {
        if (typeof newRates !== "object" || newRates === null) {
          return false;
        }

        // Validate new rates
        for (const [category, rate] of Object.entries(newRates)) {
          const numRate = Number(rate);
          if (isNaN(numRate) || numRate < 0 || numRate > 100) {
            console.warn(`Invalid commission rate for ${category}: ${rate}`);
            continue;
          }
          this.commissionRates[category] = numRate;
        }

        return true;
      } catch (error) {
        console.error("Error updating commission rates:", error);
        return false;
      }
    }

    /**
     * Calculate bulk profit for multiple scenarios
     * @param {Array} scenarios - Array of input scenarios
     * @returns {Array} Array of calculation results
     */
    calculateBulkProfit(scenarios) {
      if (!Array.isArray(scenarios)) {
        return [];
      }

      return scenarios.map((scenario, index) => ({
        index,
        ...this.calculateProfit(scenario),
      }));
    }

    /**
     * Generate profit optimization suggestions
     * @param {Object} calculation - Profit calculation result
     * @returns {Array} Array of suggestions
     */
    generateOptimizationSuggestions(calculation) {
      const suggestions = [];

      if (!calculation.success) {
        return suggestions;
      }

      const { results, inputs } = calculation;

      // Price optimization suggestions
      if (results.profit_margin < 10) {
        const suggestedPrice = inputs.costPrice * 1.3; // 30% markup
        suggestions.push({
          type: "pricing",
          priority: "high",
          title: "Consider increasing selling price",
          description: `Current margin is ${results.profit_margin.toFixed(
            1
          )}%. Consider pricing at ${
            this.currencySymbol
          }${suggestedPrice.toFixed(2)} for better profitability.`,
          impact: "Increase profit margin",
        });
      }

      // Cost reduction suggestions
      if (results.net_profit < 0) {
        suggestions.push({
          type: "cost",
          priority: "high",
          title: "Reduce costs to achieve profitability",
          description: `Current loss: ${this.currencySymbol}${Math.abs(
            results.net_profit
          ).toFixed(
            2
          )}. Consider negotiating better supplier prices or reducing operational costs.`,
          impact: "Turn loss into profit",
        });
      }

      // Commission optimization
      if (results.commission_rate > 15) {
        suggestions.push({
          type: "category",
          priority: "medium",
          title: "High commission category",
          description: `${inputs.category} has ${results.commission_rate}% commission. Consider if product fits in a lower commission category.`,
          impact: "Reduce commission costs",
        });
      }

      return suggestions;
    }

    /**
     * Create calculator UI
     * @returns {HTMLElement} Calculator UI element
     */
    createCalculatorUI() {
      const container = document.createElement("div");
      container.id = "jumia-profit-calculator";
      container.className = "jumia-calculator-container";

      container.innerHTML = `
        <div class="calculator-header">
          <h3>Profit Calculator</h3>
          <button class="close-btn" onclick="this.closest('.jumia-calculator-container').style.display='none'">×</button>
        </div>
        <div class="calculator-body">
          <div class="input-group">
            <label>Category:</label>
            <select id="calc-category">
              <option value="">Select Category</option>
              ${this.getCategories()
                .map((cat) => `<option value="${cat}">${cat}</option>`)
                .join("")}
            </select>
          </div>
          <div class="input-group">
            <label>Cost Price (${this.currencySymbol}):</label>
            <input type="number" id="calc-cost-price" placeholder="0.00" min="0" step="0.01">
          </div>
          <div class="input-group">
            <label>Selling Price (${this.currencySymbol}):</label>
            <input type="number" id="calc-selling-price" placeholder="0.00" min="0" step="0.01">
          </div>
          <div class="input-group">
            <label>Shipping Cost (${this.currencySymbol}):</label>
            <input type="number" id="calc-shipping-cost" placeholder="0.00" min="0" step="0.01" value="0">
          </div>
          <div class="input-group">
            <label>Packaging Cost (${this.currencySymbol}):</label>
            <input type="number" id="calc-packaging-cost" placeholder="0.00" min="0" step="0.01" value="0">
          </div>
          <div class="input-group">
            <label>Additional Costs (${this.currencySymbol}):</label>
            <input type="number" id="calc-additional-costs" placeholder="0.00" min="0" step="0.01" value="0">
          </div>
          <button id="calc-calculate-btn" class="calculate-btn">Calculate Profit</button>
          <div id="calc-results" class="results-container" style="display: none;"></div>
        </div>
      `;

      this.addCalculatorStyles();
      this.attachCalculatorEvents(container);

      return container;
    }

    /**
     * Add calculator styles
     */
    addCalculatorStyles() {
      if (document.getElementById("jumia-calculator-styles")) return;

      const styles = document.createElement("style");
      styles.id = "jumia-calculator-styles";
      styles.textContent = `
        .jumia-calculator-container {
          position: fixed;
          top: 20px;
          right: 20px;
          width: 350px;
          background: white;
          border: 1px solid #ddd;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          z-index: 10000;
          font-family: Arial, sans-serif;
        }
        .calculator-header {
          background: #ff6900;
          color: white;
          padding: 12px 16px;
          border-radius: 8px 8px 0 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .calculator-header h3 {
          margin: 0;
          font-size: 16px;
        }
        .close-btn {
          background: none;
          border: none;
          color: white;
          font-size: 20px;
          cursor: pointer;
          padding: 0;
          width: 24px;
          height: 24px;
        }
        .calculator-body {
          padding: 16px;
        }
        .input-group {
          margin-bottom: 12px;
        }
        .input-group label {
          display: block;
          margin-bottom: 4px;
          font-weight: bold;
          font-size: 12px;
          color: #333;
        }
        .input-group input, .input-group select {
          width: 100%;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 14px;
          box-sizing: border-box;
        }
        .calculate-btn {
          width: 100%;
          background: #ff6900;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 4px;
          font-size: 14px;
          font-weight: bold;
          cursor: pointer;
          margin-top: 8px;
        }
        .calculate-btn:hover {
          background: #e55a00;
        }
        .results-container {
          margin-top: 16px;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 4px;
          border: 1px solid #e9ecef;
        }
        .result-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 13px;
        }
        .result-item:last-child {
          margin-bottom: 0;
        }
        .result-label {
          font-weight: bold;
          color: #495057;
        }
        .result-value {
          color: #212529;
        }
        .profit-positive {
          color: #28a745;
          font-weight: bold;
        }
        .profit-negative {
          color: #dc3545;
          font-weight: bold;
        }
        .profit-status {
          text-align: center;
          padding: 8px;
          border-radius: 4px;
          margin-top: 8px;
          font-weight: bold;
          font-size: 12px;
        }
        .status-excellent { background: #d4edda; color: #155724; }
        .status-good { background: #d4edda; color: #155724; }
        .status-fair { background: #fff3cd; color: #856404; }
        .status-low { background: #fff3cd; color: #856404; }
        .status-loss { background: #f8d7da; color: #721c24; }
        .status-breakeven { background: #d1ecf1; color: #0c5460; }
      `;
      document.head.appendChild(styles);
    }

    /**
     * Attach calculator event listeners
     */
    attachCalculatorEvents(container) {
      const calculateBtn = container.querySelector("#calc-calculate-btn");
      const inputs = container.querySelectorAll("input, select");

      calculateBtn.addEventListener("click", () => {
        this.performCalculation(container);
      });

      // Auto-calculate on input change
      inputs.forEach((input) => {
        input.addEventListener("input", () => {
          if (this.hasValidInputs(container)) {
            this.performCalculation(container);
          }
        });
      });
    }

    /**
     * Check if calculator has valid inputs
     */
    hasValidInputs(container) {
      const costPrice =
        parseFloat(container.querySelector("#calc-cost-price").value) || 0;
      const sellingPrice =
        parseFloat(container.querySelector("#calc-selling-price").value) || 0;
      return costPrice > 0 && sellingPrice > 0;
    }

    /**
     * Perform profit calculation and display results
     */
    performCalculation(container) {
      const inputs = {
        category: container.querySelector("#calc-category").value,
        costPrice:
          parseFloat(container.querySelector("#calc-cost-price").value) || 0,
        sellingPrice:
          parseFloat(container.querySelector("#calc-selling-price").value) || 0,
        shippingCost:
          parseFloat(container.querySelector("#calc-shipping-cost").value) || 0,
        packagingCost:
          parseFloat(container.querySelector("#calc-packaging-cost").value) ||
          0,
        additionalCosts:
          parseFloat(container.querySelector("#calc-additional-costs").value) ||
          0,
      };

      const result = this.calculateProfit(inputs);
      this.displayResults(container, result);
    }

    /**
     * Display calculation results
     */
    displayResults(container, result) {
      const resultsContainer = container.querySelector("#calc-results");

      if (!result.success) {
        resultsContainer.innerHTML = `<div class="error">Error: ${result.error}</div>`;
        resultsContainer.style.display = "block";
        return;
      }

      const { results } = result;
      const statusClass = `status-${results.profitability_status.status}`;

      resultsContainer.innerHTML = `
        <div class="result-item">
          <span class="result-label">Commission Rate:</span>
          <span class="result-value">${results.commission_rate.toFixed(
            1
          )}%</span>
        </div>
        <div class="result-item">
          <span class="result-label">Commission Amount:</span>
          <span class="result-value">${
            this.currencySymbol
          }${results.commission_amount.toFixed(2)}</span>
        </div>
        <div class="result-item">
          <span class="result-label">Total Costs:</span>
          <span class="result-value">${
            this.currencySymbol
          }${results.total_costs.toFixed(2)}</span>
        </div>
        <div class="result-item">
          <span class="result-label">Net Profit:</span>
          <span class="result-value ${
            results.net_profit >= 0 ? "profit-positive" : "profit-negative"
          }">
            ${this.currencySymbol}${results.net_profit.toFixed(2)}
          </span>
        </div>
        <div class="result-item">
          <span class="result-label">Profit Margin:</span>
          <span class="result-value">${results.profit_margin.toFixed(1)}%</span>
        </div>
        <div class="result-item">
          <span class="result-label">ROI:</span>
          <span class="result-value">${results.roi.toFixed(1)}%</span>
        </div>
        <div class="profit-status ${statusClass}">
          ${results.profitability_status.message}
        </div>
      `;

      resultsContainer.style.display = "block";
    }

    /**
     * Show calculator UI
     */
    show() {
      if (!this.calculatorUI) {
        this.calculatorUI = this.createCalculatorUI();
        document.body.appendChild(this.calculatorUI);
      }
      this.calculatorUI.style.display = "block";
      this.isVisible = true;
    }

    /**
     * Hide calculator UI
     */
    hide() {
      if (this.calculatorUI) {
        this.calculatorUI.style.display = "none";
      }
      this.isVisible = false;
    }

    /**
     * Toggle calculator visibility
     */
    toggle() {
      if (this.isVisible) {
        this.hide();
      } else {
        this.show();
      }
    }
  }

  // Export for use in content script
  if (typeof window !== "undefined") {
    window.JumiaProfitCalculator = SmartCalculator;
  }

  // Export for Node.js (testing)
  if (typeof module !== "undefined" && module.exports) {
    module.exports = SmartCalculator;
  }
})();
