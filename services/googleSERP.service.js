// ============================================
// MULTI-STORE SEARCH STRATEGY WITH SERPAPI
// ============================================

const axios = require('axios');

class MultiStoreProductSearch {
  constructor(serpApiKey) {
    this.apiKey = serpApiKey;
    this.baseUrl = 'https://serpapi.com/search';
  }

  /**
   * STRATEGY 1: Google Shopping (Aggregates Multiple Stores)
   * This is the main approach - Google Shopping already searches across stores
   */
  async searchGoogleShopping(query, options = {}) {
    try {
      const params = {
        engine: 'google_shopping',
        q: query,
        api_key: this.apiKey,
        location: options.location || 'United States',
        hl: options.language || 'en',
        gl: options.country || 'us',
        num: options.num || 100, // Max results
        // Filter options
        tbs: options.priceRange ? `mr:1,price:1,ppr_min:${options.priceRange.min},ppr_max:${options.priceRange.max}` : undefined
      };

      const response = await axios.get(this.baseUrl, { params });

      // Google Shopping results already include products from multiple stores
      const products = response.data.shopping_results?.map(product => ({
        title: product.title,
        link: product.link,
        productLink: product.product_link,
        productId: product.product_id,
        image: product.thumbnail,
        price: product.extracted_price,
        currency: product.currency || 'USD',
        rating: product.rating,
        reviews: product.reviews,
        store: product.source, // Store name (Amazon, eBay, Walmart, etc.)
        delivery: product.delivery,
        snippet: product.snippet
      })) || [];

      return {
        success: true,
        totalResults: products.length,
        products: products,
        stores: [...new Set(products.map(p => p.store))] // List of unique stores
      };
    } catch (error) {
      console.error('Google Shopping Error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * STRATEGY 2: Search Specific Stores Individually
   * Use site-specific searches for more control
   */
  async searchSpecificStores(query, stores, options = {}) {
    const storeConfigs = {
      amazon: { engine: 'google', tbm: 'shop', site: 'amazon.com' },
      ebay: { engine: 'ebay', ebay_domain: 'ebay.com' },
      walmart: { engine: 'walmart', store_id: 'walmart.com' },
      etsy: { engine: 'google', tbm: 'shop', site: 'etsy.com' },
      target: { engine: 'google', tbm: 'shop', site: 'target.com' },
      'best-buy': { engine: 'google', tbm: 'shop', site: 'bestbuy.com' }
    };

    const searchPromises = stores.map(async (store) => {
      const config = storeConfigs[store];
      if (!config) {
        console.warn(`Store ${store} not configured`);
        return { store, success: false, products: [] };
      }

      try {
        let params = {
          api_key: this.apiKey,
          q: query,
          ...config
        };

        // Special handling for eBay
        if (store === 'ebay') {
          params = {
            engine: 'ebay',
            ebay_domain: 'ebay.com',
            _nkw: query,
            api_key: this.apiKey
          };
        }

        // Special handling for Walmart
        if (store === 'walmart') {
          params = {
            engine: 'walmart',
            query: query,
            api_key: this.apiKey
          };
        }

        const response = await axios.get(this.baseUrl, { params });

        let products = [];

        // Parse results based on engine
        if (store === 'ebay') {
          products = response.data.organic_results?.map(item => ({
            title: item.title,
            link: item.link,
            image: item.thumbnail,
            price: item.price?.value,
            currency: item.price?.currency || 'USD',
            store: 'eBay',
            condition: item.condition,
            shipping: item.shipping
          })) || [];
        } else if (store === 'walmart') {
          products = response.data.organic_results?.map(item => ({
            title: item.title,
            link: item.link,
            image: item.thumbnail,
            price: item.primary_offer?.offer_price,
            currency: 'USD',
            store: 'Walmart',
            rating: item.rating
          })) || [];
        } else {
          // Google Shopping for other stores
          products = response.data.shopping_results?.map(item => ({
            title: item.title,
            link: item.link,
            image: item.thumbnail,
            price: item.extracted_price,
            currency: item.currency || 'USD',
            store: store,
            rating: item.rating
          })) || [];
        }

        return {
          store,
          success: true,
          products: products.slice(0, options.perStore || 20)
        };

      } catch (error) {
        console.error(`Error searching ${store}:`, error.message);
        return {
          store,
          success: false,
          error: error.message,
          products: []
        };
      }
    });

    const results = await Promise.allSettled(searchPromises);

    const allProducts = [];
    const storeResults = {};

    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value.success) {
        const { store, products } = result.value;
        storeResults[store] = products.length;
        allProducts.push(...products);
      }
    });

    return {
      success: true,
      totalProducts: allProducts.length,
      products: allProducts,
      storeBreakdown: storeResults,
      searchedStores: stores
    };
  }

  /**
   * STRATEGY 3: Parallel Search - Google Shopping + Specific Stores
   * Combines both approaches for maximum coverage
   */
  async searchAllStores(query, options = {}) {
    const [googleShoppingResults, specificStoreResults] = await Promise.all([
      // Google Shopping (already aggregates multiple stores)
      this.searchGoogleShopping(query, options),
      
      // Individual store searches for better coverage
      options.searchSpecificStores ? 
        this.searchSpecificStores(query, options.specificStores || ['amazon', 'ebay', 'walmart'], options) :
        Promise.resolve({ products: [] })
    ]);

    // Combine and deduplicate results
    const allProducts = [
      ...googleShoppingResults.products || [],
      ...specificStoreResults.products || []
    ];

    // Deduplicate by title (you can improve this logic)
    const uniqueProducts = this.deduplicateProducts(allProducts);

    return {
      success: true,
      totalProducts: uniqueProducts.length,
      products: uniqueProducts,
      sources: {
        googleShopping: googleShoppingResults.products?.length || 0,
        specificStores: specificStoreResults.products?.length || 0
      },
      stores: [...new Set(uniqueProducts.map(p => p.store))]
    };
  }

  /**
   * STRATEGY 4: Fashion-Specific Multi-Store Search
   * Optimized for fashion/clothing searches across fashion retailers
   */
  async searchFashionStores(query, options = {}) {
    const fashionStores = [
      'zara.com',
      'hm.com',
      'asos.com',
      'nordstrom.com',
      'macys.com',
      'bloomingdales.com',
      'net-a-porter.com',
      'farfetch.com',
      'ssense.com',
      'revolve.com'
    ];

    // Use Google Shopping with fashion-specific filters
    const params = {
      engine: 'google_shopping',
      q: query,
      api_key: this.apiKey,
      location: options.location || 'United States',
      num: 100,
      // Add clothing category filters if needed
      tbs: options.filters || ''
    };

    try {
      const response = await axios.get(this.baseUrl, { params });

      let products = response.data.shopping_results || [];

      // If you want to filter to only fashion stores
      if (options.fashionStoresOnly) {
        products = products.filter(product => {
          const source = product.source?.toLowerCase() || '';
          return fashionStores.some(store => source.includes(store.replace('.com', '')));
        });
      }

      // Group by store
      const productsByStore = products.reduce((acc, product) => {
        const store = product.source || 'Unknown';
        if (!acc[store]) {
          acc[store] = [];
        }
        acc[store].push({
          title: product.title,
          link: product.link,
          image: product.thumbnail,
          price: product.extracted_price,
          currency: product.currency || 'USD',
          rating: product.rating,
          store: store
        });
        return acc;
      }, {});

      return {
        success: true,
        totalProducts: products.length,
        totalStores: Object.keys(productsByStore).length,
        productsByStore: productsByStore,
        allProducts: products.map(p => ({
          title: p.title,
          link: p.link,
          image: p.thumbnail,
          price: p.extracted_price,
          currency: p.currency || 'USD',
          rating: p.rating,
          store: p.source
        }))
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Helper: Deduplicate products based on title similarity
   */
  deduplicateProducts(products) {
    const seen = new Map();
    
    return products.filter(product => {
      // Normalize title for comparison
      const normalizedTitle = product.title
        ?.toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 50);

      if (!normalizedTitle || seen.has(normalizedTitle)) {
        return false;
      }

      seen.set(normalizedTitle, true);
      return true;
    });
  }

  /**
   * Helper: Sort and filter results
   */
  sortAndFilter(products, options = {}) {
    let filtered = [...products];

    // Filter by price range
    if (options.minPrice || options.maxPrice) {
      filtered = filtered.filter(p => {
        const price = p.price;
        if (!price) return false;
        if (options.minPrice && price < options.minPrice) return false;
        if (options.maxPrice && price > options.maxPrice) return false;
        return true;
      });
    }

    // Filter by rating
    if (options.minRating) {
      filtered = filtered.filter(p => p.rating >= options.minRating);
    }

    // Filter by specific stores
    if (options.stores && options.stores.length > 0) {
      filtered = filtered.filter(p => 
        options.stores.some(store => 
          p.store?.toLowerCase().includes(store.toLowerCase())
        )
      );
    }

    // Sort results
    if (options.sortBy) {
      filtered.sort((a, b) => {
        switch (options.sortBy) {
          case 'price-asc':
            return (a.price || Infinity) - (b.price || Infinity);
          case 'price-desc':
            return (b.price || 0) - (a.price || 0);
          case 'rating':
            return (b.rating || 0) - (a.rating || 0);
          default:
            return 0;
        }
      });
    }

    return filtered;
  }
}

// ============================================
// EXPRESS API ROUTES
// ============================================

const express = require('express');
const router = express.Router();

const searchClient = new MultiStoreProductSearch(process.env.SERPAPI_KEY);

// Route 1: Simple multi-store search (Google Shopping)
router.get('/api/products/multi-store-search', async (req, res) => {
  try {
    const { q, location, num, minPrice, maxPrice } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    const options = {
      location,
      num: parseInt(num) || 50
    };

    if (minPrice || maxPrice) {
      options.priceRange = {
        min: parseInt(minPrice) || 0,
        max: parseInt(maxPrice) || 999999
      };
    }

    const results = await searchClient.searchGoogleShopping(q, options);

    res.json(results);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route 2: Search specific stores
router.post('/api/products/search-stores', async (req, res) => {
  try {
    const { query, stores, perStore } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    if (!stores || !Array.isArray(stores) || stores.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Stores array is required'
      });
    }

    const results = await searchClient.searchSpecificStores(query, stores, { perStore });

    res.json(results);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route 3: Comprehensive search (all strategies)
router.get('/api/products/search-all', async (req, res) => {
  try {
    const { q, location, includeSpecificStores, stores } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    const options = {
      location,
      searchSpecificStores: includeSpecificStores === 'true',
      specificStores: stores ? stores.split(',') : ['amazon', 'ebay', 'walmart']
    };

    const results = await searchClient.searchAllStores(q, options);

    res.json(results);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Route 4: Fashion-specific multi-store search
router.get('/api/products/fashion-search', async (req, res) => {
  try {
    const { 
      q, 
      location, 
      fashionStoresOnly, 
      minPrice, 
      maxPrice, 
      sortBy 
    } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required'
      });
    }

    const options = {
      location,
      fashionStoresOnly: fashionStoresOnly === 'true'
    };

    const results = await searchClient.searchFashionStores(q, options);

    // Apply filters and sorting
    if (results.success) {
      results.allProducts = searchClient.sortAndFilter(results.allProducts, {
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        sortBy
      });
      results.totalProducts = results.allProducts.length;
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;

// ============================================
// USAGE EXAMPLES
// ============================================

/*
// Example 1: Simple Google Shopping search (searches multiple stores automatically)
GET /api/products/multi-store-search?q=red dress&num=50

Response:
{
  "success": true,
  "totalResults": 50,
  "products": [...],
  "stores": ["Nordstrom", "Macy's", "ASOS", "Zara", "Amazon", ...]
}

// Example 2: Search specific stores
POST /api/products/search-stores
Body: {
  "query": "leather jacket",
  "stores": ["amazon", "ebay", "walmart"],
  "perStore": 20
}

// Example 3: Comprehensive search (all strategies)
GET /api/products/search-all?q=sneakers&includeSpecificStores=true&stores=amazon,ebay

// Example 4: Fashion-specific search
GET /api/products/fashion-search?q=summer dress&fashionStoresOnly=true&minPrice=20&maxPrice=100&sortBy=price-asc

// ============================================
// IMPORTANT NOTES
// ============================================

1. GOOGLE SHOPPING IS YOUR MAIN TOOL:
   - Google Shopping results already include products from MANY stores
   - Amazon, Walmart, eBay, Macy's, Nordstrom, Target, etc.
   - No need to search each store individually in most cases

2. AVAILABLE STORE ENGINES:
   - amazon (via Google Shopping)
   - ebay (dedicated ebay engine)
   - walmart (dedicated walmart engine)
   - home_depot (dedicated engine)
   - apple_app_store
   - google_play
   
3. FOR FASHION STORES:
   - Most fashion retailers appear in Google Shopping results
   - You don't need dedicated APIs for Zara, H&M, ASOS, etc.
   - They all show up in Google Shopping results

4. PRICING:
   - Each search = 1 credit
   - $50/month = 5,000 searches
   - If you search 3 stores individually = 3 credits
   - Better to use Google Shopping (1 credit, many stores)

RECOMMENDATION FOR RUNNETH OVER:
Use searchGoogleShopping() as your primary method.
It already searches across 100+ retailers automatically.
*/