// ============================================
// SERPAPI PRICING (NO FREE TIER)
// ============================================

/*
SERPAPI PRICING:
❌ NO FREE TIER

Paid Plans:
1. Developer: $50/month
   - 5,000 searches/month
   - All search engines
   - API support

2. Production: $130/month
   - 15,000 searches/month
   
3. Enterprise: Custom pricing
   - 50,000+ searches/month

Trial: 100 FREE searches (one-time only)
Sign up at: https://serpapi.com/
*/

// ============================================
// FREE ALTERNATIVES TO SERPAPI
// ============================================

// --------------------------------------------
// OPTION 1: GOOGLE CUSTOM SEARCH API (FREE TIER)
// --------------------------------------------

/*
PRICING:
✅ 100 queries/day FREE
💰 $5 per 1,000 queries after (up to 10k/day)

LIMITATIONS:
- Only 10 results per query
- Text search only (no shopping-specific data)
- No price information
- Need to scrape product pages for prices

BEST FOR: Basic search, then scrape prices yourself
*/

const axios = require("axios");
const cheerio = require("cheerio");

class GoogleSearchWithCraping {
  constructor() {
    this.apiKey = process.env.GOOGLE_CSE_API_KEY;
    this.searchEngineId = process.env.GOOGLE_CSE_ID;
  }

  async search(query, options = {}) {
    try {
      // Step 1: Google Custom Search (FREE 100/day)
      const params = {
        key: this.apiKey,
        cx: this.searchEngineId,
        q: query,
        // num: 10,
      };

      const response = await axios.get(
        "https://www.googleapis.com/customsearch/v1",
        { params }
      );

      const results = response.data.items || [];
      console.log("first results: ", results)

      // Step 2: Scrape prices from results (FREE)
      const productsWithPrices = await Promise.all(
        results.map(async (item) => {
          const price = await this.scrapePrice(item.link);
          return {
            title: item.title,
            link: item.link,
            snippet: item.snippet,
            image: item.pagemap?.cse_image?.[0]?.src,
            price: price.value,
            currency: price.currency,
            store: this.extractStore(item.link),
          };
        })
      );

      console.log("second result: ", productsWithPrices)

      return {
        success: true,
        products: productsWithPrices,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async scrapePrice(url) {
    try {
      const { data } = await axios.get(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        timeout: 5000,
      });

      const $ = cheerio.load(data);

      // Common price selectors
      const selectors = [
        ".price",
        ".product-price",
        '[itemprop="price"]',
        ".sale-price",
        ".current-price",
        ".product__price",
        ".price-now",
        "#priceblock_ourprice", // Amazon
        ".a-price-whole", // Amazon
        ".notranslate", // Some sites
        "[data-price]",
        ".money",
      ];

      for (const selector of selectors) {
        const priceText = $(selector).first().text().trim();
        if (priceText) {
          const parsed = this.parsePrice(priceText);
          if (parsed.value) return parsed;
        }
      }

      return { value: null, currency: null };
    } catch (error) {
      return { value: null, currency: null };
    }
  }

//   parsePrice(priceText) {
//     // Remove whitespace and common words
//     const cleaned = priceText
//       .replace(/\s+/g, "")
//       .replace(/price|from|starting|at/gi, "");

//     // Extract currency symbol
//     const currencyMap = {
//       "\$": "USD",
//       "£": "GBP",
//       "€": "EUR",
//       "¥": "JPY",
//       "₦": "NGN",
//       "₹": "INR",
//     };
//   }
  parsePrice(priceText) {
    const numericMatch = priceText.match(/[\d,]+\.?\d*/);
    if (!numericMatch) return { value: null, currency: null };

    const value = parseFloat(numericMatch[0].replace(/,/g, ""));
    const currency = priceText.includes("$") ? "USD" : "USD";

    return { value, currency };
  }

  extractStore(url) {
    try {
      const hostname = new URL(url).hostname;
      return hostname.replace("www.", "").split(".")[0];
    } catch {
      return "Unknown";
    }
  }
}

module.exports = GoogleSearchWithCraping
// --------------------------------------------
// OPTION 2: SCRAPERAPI (FREE TIER)
// --------------------------------------------

/*
PRICING:
✅ 1,000 API calls/month FREE
💰 $49/month for 100,000 calls

FEATURES:
- Handles proxy rotation
- Bypasses anti-bot measures
- Good for scraping product pages

BEST FOR: Scraping product prices at scale
*/

class ScraperAPIClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = "http://api.scraperapi.com";
  }

  async scrapeUrl(url) {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          api_key: this.apiKey,
          url: url,
        },
      });

      const $ = cheerio.load(response.data);

      // Extract price using same logic as before
      const price = this.extractPrice($);

      return {
        success: true,
        price: price.value,
        currency: price.currency,
        html: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  extractPrice($) {
    const selectors = [
      '[itemprop="price"]',
      ".price",
      ".product-price",
      "[data-price]",
    ];

    for (const selector of selectors) {
      const priceText = $(selector).first().text().trim();
      if (priceText) {
        const match = priceText.match(/[\d,]+\.?\d*/);
        if (match) {
          return {
            value: parseFloat(match[0].replace(/,/g, "")),
            currency: "USD",
          };
        }
      }
    }

    return { value: null, currency: null };
  }
}

// --------------------------------------------
// OPTION 3: BRIGHTDATA WEB SCRAPER (FREE TRIAL)
// --------------------------------------------

/*
PRICING:
✅ Free trial available
💰 Pay-as-you-go pricing

FEATURES:
- Pre-built scrapers for Amazon, eBay, Walmart, etc.
- Returns structured data with prices
- Very reliable

BEST FOR: E-commerce scraping
*/

// --------------------------------------------
// OPTION 4: PUPPETEER/PLAYWRIGHT (100% FREE)
// --------------------------------------------

/*
PRICING:
✅ Completely FREE (open source)

REQUIREMENTS:
- Your own server/hosting
- Handle your own proxies
- More technical setup

BEST FOR: Full control, no API costs
*/

// const puppeteer = require("puppeteer");

class PuppeteerProductScraper {
  async searchAndScrape(
    query,
    stores = ["amazon.com", "ebay.com", "walmart.com"]
  ) {
    const browser = await puppeteer.launch({ headless: true });

    try {
      const results = await Promise.all(
        stores.map((store) => this.scrapeStore(browser, query, store))
      );

      return {
        success: true,
        products: results.flat(),
      };
    } finally {
      await browser.close();
    }
  }

  async scrapeStore(browser, query, store) {
    const page = await browser.newPage();

    try {
      // Navigate to store search page
      const searchUrl = this.getSearchUrl(store, query);
      await page.goto(searchUrl, { waitUntil: "networkidle0" });

      // Extract products (store-specific selectors)
      const products = await page.evaluate((storeName) => {
        // Store-specific extraction logic
        const items = [];

        if (storeName.includes("amazon")) {
          document
            .querySelectorAll('[data-component-type="s-search-result"]')
            .forEach((el) => {
              const title = el.querySelector("h2")?.innerText;
              const price = el.querySelector(".a-price-whole")?.innerText;
              const image = el.querySelector("img")?.src;
              const link = el.querySelector("h2 a")?.href;

              if (title && price) {
                items.push({
                  title,
                  price: parseFloat(price),
                  image,
                  link,
                  store: "Amazon",
                });
              }
            });
        }

        // Add more stores...

        return items;
      }, store);

      return products.slice(0, 20);
    } catch (error) {
      console.error(`Error scraping ${store}:`, error.message);
      return [];
    } finally {
      await page.close();
    }
  }

  getSearchUrl(store, query) {
    const encodedQuery = encodeURIComponent(query);
    const urls = {
      "amazon.com": `https://www.amazon.com/s?k=${encodedQuery}`,
      "ebay.com": `https://www.ebay.com/sch/i.html?_nkw=${encodedQuery}`,
      "walmart.com": `https://www.walmart.com/search?q=${encodedQuery}`,
    };
    return urls[store] || "";
  }
}

// --------------------------------------------
// OPTION 5: OXYLABS E-COMMERCE SCRAPER API
// --------------------------------------------

/*
PRICING:
✅ Free trial (limited)
💰 Paid plans starting at $49/month

FEATURES:
- Pre-built scrapers for major e-commerce sites
- Returns structured product data
- Good reliability

Sign up: https://oxylabs.io/
*/

// --------------------------------------------
// OPTION 6: RAPIDAPI MARKETPLACE (MANY FREE APIS)
// --------------------------------------------

/*
RapidAPI has many product search APIs with free tiers:

1. Real-Time Amazon Data API
   ✅ 100 requests/month FREE
   
2. Target API
   ✅ Free tier available
   
3. eBay Product Data API
   ✅ Limited free tier

Browse: https://rapidapi.com/category/E-Commerce
*/

class RapidAPIProductSearch {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async searchAmazon(query) {
    try {
      const response = await axios.get(
        "https://real-time-amazon-data.p.rapidapi.com/search",
        {
          params: { query },
          headers: {
            "X-RapidAPI-Key": this.apiKey,
            "X-RapidAPI-Host": "real-time-amazon-data.p.rapidapi.com",
          },
        }
      );

      return {
        success: true,
        products: response.data.data.products.map((p) => ({
          title: p.product_title,
          price: p.product_price,
          image: p.product_photo,
          link: p.product_url,
          rating: p.product_star_rating,
          store: "Amazon",
        })),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

// ============================================
// RECOMMENDED FREE STACK FOR RUNNETH OVER
// ============================================

/*
BEST FREE APPROACH:

1. Google Custom Search API (100 free queries/day)
   - Use for product discovery
   
2. Puppeteer/Playwright (FREE)
   - Scrape prices from found product pages
   - Run on your own server
   
3. ScraperAPI Free Tier (1,000 calls/month)
   - Use for bypassing anti-bot on difficult sites
   
TOTAL COST: $0/month
DAILY CAPACITY: ~100 searches with full price data

WHEN TO UPGRADE:
- If you need >100 searches/day → Consider SerpAPI ($50/month)
- If scraping becomes unreliable → Use SerpAPI
- If you want less maintenance → Use SerpAPI

HYBRID APPROACH (Recommended):
- Start with free tools
- Use SerpAPI for popular/urgent queries
- Keep costs low while validating product
*/

// ============================================
// EXPRESS ROUTES - FREE IMPLEMENTATION
// ============================================

// const express = require("express");
// const router = express.Router();

// // Using Google CSE + Web Scraping (FREE)
// const freeSearchClient = new FreeGoogleSearchWithPrices(
//   process.env.GOOGLE_CSE_API_KEY,
//   process.env.GOOGLE_CSE_ID
// );

// router.get("/api/products/free-search", async (req, res) => {
//   try {
//     const { q } = req.query;

//     if (!q) {
//       return res.status(400).json({
//         success: false,
//         error: 'Query parameter "q" is required',
//       });
//     }

//     const results = await freeSearchClient.search(q);

//     res.json(results);
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// });

// module.exports = router;

// ============================================
// COST COMPARISON
// ============================================

/*
FREE OPTION:
- Google CSE: 100 queries/day FREE
- Web Scraping: FREE (your server costs)
- Total: $0/month
- Capacity: ~100 searches/day

SERPAPI:
- $50/month for 5,000 searches
- Reliable, maintained, includes prices
- Total: $50/month
- Capacity: ~165 searches/day

RECOMMENDATION:
1. Start FREE (validate product/market)
2. Upgrade to SerpAPI when you have users/revenue
3. Consider hybrid approach (free + paid)
*/
