// ============================================
// SOLUTION: Get Direct Store URLs from SerpAPI
// ============================================

/*
PROBLEM:
- product_link is still a Google Shopping URL (not the actual store)
- Need to use Google Product API to get the real store links

SOLUTION:
Use the product_id to fetch detailed product info with actual store links
*/

const axios = require('axios');

class SerpAPIDirectLinks {
  constructor() {
    this.apiKey = process.env.SERP_API_KEY;
    this.baseUrl = 'https://serpapi.com/search.json';
  }

  /**
   * STEP 1: Search for products (initial search)
   */
  async searchProducts(query, options = {}) {
    try {
      const params = {
        engine: 'google_shopping',
        q: query,
        api_key: this.apiKey,
        location: options.location || 'United States',
        hl: 'en',
        gl: 'us',
        num: options.num || 50
      };

      const response = await axios.get(this.baseUrl, { params });

      // Extract basic product info
      const products = (response.data.shopping_results || []).map(item => ({
        productId: item.product_id,
        title: item.title,
        price: item.extracted_price,
        currency: item.currency || 'USD',
        thumbnail: item.thumbnail,
        store: item.source,
        rating: item.rating,
        reviews: item.reviews,
        
        // ❌ This is NOT the direct store link
        googleShoppingLink: item.product_link,
        
        // ✅ Use this API to get actual store link
        serpApiProductApi: item.serpapi_product_api
      }));

      return {
        success: true,
        products: products
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * STEP 2: Get direct store link using product_id
   * THIS IS THE KEY FUNCTION
   */
  async getDirectProductLink(productId) {
    try {
      const params = {
        engine: 'google_product',
        product_id: productId,
        api_key: this.apiKey,
        hl: 'en',
        gl: 'us'
      };

      const response = await axios.get(this.baseUrl, { params });
      const productResults = response.data.product_results;

      if (!productResults) {
        return { success: false, error: 'No product results found' };
      }

      // Get sellers with direct links
      const sellers = (productResults.sellers_results?.online_sellers || []).map(seller => ({
        store: seller.name,
        price: seller.extracted_price,
        
        // ✅ THIS IS THE DIRECT STORE LINK
        directLink: seller.link,
        
        currency: seller.currency,
        delivery: seller.delivery,
        freeDelivery: seller.free_delivery,
        rating: seller.store_rating
      }));

      // Get the primary/cheapest seller link
      const primaryLink = sellers[0]?.directLink || null;

      return {
        success: true,
        title: productResults.title,
        primaryDirectLink: primaryLink, // ✅ Use this!
        allSellers: sellers, // All stores selling this item
        totalSellers: sellers.length
      };

    } catch (error) {
      console.error('Error getting product details:', error.response?.data || error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * COMPLETE SOLUTION: Search + Get Direct Links
   * This does everything in one call
   */
  async searchWithDirectLinks(query, options = {}) {
    try {
      // Step 1: Search for products
      const searchResults = await this.searchProducts(query, options);

      if (!searchResults.success) {
        return searchResults;
      }

      // Step 2: Get direct links for each product
      // Limit to avoid too many API calls
      const productsToEnrich = searchResults.products.slice(0, options.enrichLimit || 20);

      const enrichedProducts = await Promise.all(
        productsToEnrich.map(async (product) => {
          // Get direct link
          const linkData = await this.getDirectProductLink(product.productId);

          if (linkData.success) {
            return {
              ...product,
              // ✅ DIRECT STORE LINK
              directLink: linkData.primaryDirectLink,
              // All stores selling this product
              allSellers: linkData.allSellers,
              totalSellers: linkData.totalSellers
            };
          }

          return product;
        })
      );

      return {
        success: true,
        totalProducts: enrichedProducts.length,
        products: enrichedProducts
      };

    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * OPTIMIZED: Get only the direct link (faster)
   */
  async getQuickDirectLink(productId) {
    try {
      const params = {
        engine: 'google_product',
        product_id: productId,
        api_key: this.apiKey,
        // hl: 'en',
        // gl: 'us'
      };
      

      const response = await axios.get(this.baseUrl, { params });
      
      // Get first seller's direct link
      const firstSeller = response.data.product_results?.sellers_results?.online_sellers?.[0];
      
      return firstSeller?.link || null;

    } catch (error) {
      console.error('Error:', error.message);
      return null;
    }
  }

  /**
   * BATCH PROCESSING: Get direct links for multiple products
   */
  async batchGetDirectLinks(productIds, delayMs = 100) {
    const results = [];

    for (const productId of productIds) {
      try {
        const directLink = await this.getQuickDirectLink(productId);
        results.push({
          productId,
          directLink,
          success: !!directLink
        });

        // Add delay to avoid rate limiting
        await this.delay(delayMs);
      } catch (error) {
        results.push({
          productId,
          directLink: null,
          success: false,
          error: error.message
        });
      }
    }

    return results;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = SerpAPIDirectLinks
// ============================================
// EXAMPLE USAGE
// ============================================

// async function example() {
//   const client = new SerpAPIDirectLinks(process.env.SERPAPI_KEY);

//   // Example 1: Search with direct links
//   console.log('Searching for products...');
//   const results = await client.searchWithDirectLinks('black dress', {
//     num: 10,
//     enrichLimit: 10 // Only enrich first 10 to save API calls
//   });

//   if (results.success) {
//     results.products.forEach(product => {
//       console.log('\n---');
//       console.log('Title:', product.title);
//       console.log('Store:', product.store);
//       console.log('Price:', product.price);
//       console.log('✅ Direct Link:', product.directLink); // USE THIS!
      
//       if (product.allSellers && product.allSellers.length > 1) {
//         console.log('Also available at:');
//         product.allSellers.slice(1).forEach(seller => {
//           console.log(`  - ${seller.store}: $${seller.price} - ${seller.directLink}`);
//         });
//       }
//     });
//   }

//   // Example 2: Get direct link for single product
//   const productId = '14627188685106792857';
//   const linkData = await client.getDirectProductLink(productId);
  
//   console.log('\n--- Single Product ---');
//   console.log('Direct Link:', linkData.primaryDirectLink);
//   console.log('Available at', linkData.totalSellers, 'stores');
// }

// // ============================================
// // EXPRESS API ROUTES
// // ============================================

// const express = require('express');
// const router = express.Router();

// const serpClient = new SerpAPIDirectLinks(process.env.SERPAPI_KEY);

// // Route 1: Search products with direct links
// router.get('/api/products/search', async (req, res) => {
//   try {
//     const { q, num, enrichLimit } = req.query;

//     if (!q) {
//       return res.status(400).json({
//         success: false,
//         error: 'Query parameter "q" is required'
//       });
//     }

//     const results = await serpClient.searchWithDirectLinks(q, {
//       num: parseInt(num) || 20,
//       enrichLimit: parseInt(enrichLimit) || 10
//     });

//     res.json(results);
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       error: error.message
//     });
//   }
// });

// // Route 2: Get direct link for specific product
// router.get('/api/products/:productId/link', async (req, res) => {
//   try {
//     const { productId } = req.params;

//     const linkData = await serpClient.getDirectProductLink(productId);

//     res.json(linkData);
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       error: error.message
//     });
//   }
// });

// // Route 3: Get all sellers for a product (price comparison)
// router.get('/api/products/:productId/sellers', async (req, res) => {
//   try {
//     const { productId } = req.params;

//     const linkData = await serpClient.getDirectProductLink(productId);

//     if (linkData.success) {
//       res.json({
//         success: true,
//         product: linkData.title,
//         sellers: linkData.allSellers,
//         totalSellers: linkData.totalSellers
//       });
//     } else {
//       res.status(404).json(linkData);
//     }
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       error: error.message
//     });
//   }
// });

// module.exports = router;

// // ============================================
// // REACT COMPONENT EXAMPLE
// // ============================================

// import React, { useState, useEffect } from 'react';
// import axios from 'axios';

// function ProductCard({ product }) {
//   const [directLink, setDirectLink] = useState(product.directLink);
//   const [loading, setLoading] = useState(!product.directLink);
//   const [showSellers, setShowSellers] = useState(false);

//   // If no direct link, fetch it
//   useEffect(() => {
//     if (!product.directLink && product.productId) {
//       fetchDirectLink();
//     }
//   }, []);

//   const fetchDirectLink = async () => {
//     try {
//       const response = await axios.get(`/api/products/${product.productId}/link`);
//       if (response.data.success) {
//         setDirectLink(response.data.primaryDirectLink);
//       }
//     } catch (error) {
//       console.error('Error fetching link:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleBuyClick = () => {
//     if (directLink) {
//       window.open(directLink, '_blank', 'noopener,noreferrer');
//     }
//   };

//   return (
//     <div className="border rounded-lg p-4 hover:shadow-lg transition">
//       <img 
//         src={product.thumbnail} 
//         alt={product.title}
//         className="w-full h-48 object-cover rounded mb-3"
//       />
      
//       <h3 className="font-semibold text-lg mb-2 line-clamp-2">
//         {product.title}
//       </h3>
      
//       <div className="flex justify-between items-center mb-3">
//         <span className="text-2xl font-bold text-green-600">
//           ${product.price}
//         </span>
//         <span className="text-sm text-gray-600">
//           {product.store}
//         </span>
//       </div>

//       {product.rating && (
//         <div className="flex items-center gap-2 mb-3">
//           <span className="text-yellow-500">★ {product.rating}</span>
//           {product.reviews && (
//             <span className="text-sm text-gray-500">
//               ({product.reviews})
//             </span>
//           )}
//         </div>
//       )}

//       {/* Buy Button */}
//       <button
//         onClick={handleBuyClick}
//         disabled={loading || !directLink}
//         className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
//       >
//         {loading ? 'Loading...' : directLink ? `Buy on ${product.store}` : 'Link unavailable'}
//       </button>

//       {/* Show other sellers if available */}
//       {product.totalSellers > 1 && (
//         <button
//           onClick={() => setShowSellers(!showSellers)}
//           className="w-full mt-2 border py-2 rounded-lg text-sm hover:bg-gray-50"
//         >
//           Compare prices ({product.totalSellers} sellers)
//         </button>
//       )}

//       {showSellers && product.allSellers && (
//         <div className="mt-3 border-t pt-3">
//           {product.allSellers.map((seller, idx) => (
//             <div key={idx} className="flex justify-between items-center py-2 border-b last:border-b-0">
//               <div>
//                 <div className="font-medium">{seller.store}</div>
//                 <div className="text-sm text-gray-600">${seller.price}</div>
//               </div>
//               <a
//                 href={seller.directLink}
//                 target="_blank"
//                 rel="noopener noreferrer"
//                 className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200 text-sm"
//               >
//                 View
//               </a>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }

// export default ProductCard;

// ============================================
// KEY POINTS
// ============================================

/*
❌ PROBLEM:
- product_link from shopping search is NOT the direct store URL
- It's a Google Shopping link that requires more data

✅ SOLUTION:
- Use product_id to call google_product API
- This returns sellers_results with ACTUAL store links
- sellers_results.online_sellers[].link = DIRECT STORE URL

📊 API CALL COST:
- Shopping search: 1 credit
- Each product detail: 1 credit
- Total: 2 credits per product with direct link

💡 OPTIMIZATION:
- Only fetch direct links for products user wants to view
- Cache direct links to avoid re-fetching
- Batch requests with delays to avoid rate limits

🎯 FOR RUNNETH OVER:
1. Show search results immediately (without direct links)
2. Fetch direct links on-demand when user clicks a product
3. Cache the links for 24 hours
4. This saves API credits!

📝 EXAMPLE FLOW:
User searches → Show 50 products (1 credit)
User clicks product → Fetch direct link (1 credit)
User clicks another → Use cached link (0 credits)

Total: ~1-2 credits per search session instead of 51!
*/