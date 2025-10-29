const axios = require("axios");

/**
 * Google Custom Search API Client
 */
class GoogleCSEClient {
  constructor() {
    this.apiKey = process.env.GOOGLE_CSE_API_KEY;
    this.searchEngineId = process.env.GOOGLE_CSE_ID;
    this.baseUrl = "https://www.googleapis.com/customsearch/v1";
  }

  /**
   * Perform a search query
   * @param {string} query - Search query
   * @param {object} options - Additional search options
   * @returns {Promise} - Search results
   */
  async search(query, options = {}) {
    try {
      const params = {
        key: this.apiKey,
        cx: this.searchEngineId,
        q: query,
        // start: options.start || 1, // Starting index (1-based)
        // num: options.num || 50, // Number of results (max 10 per request)
        // ...options,
      };

      const urlSearchParams = new URLSearchParams(params);
      console.log("urlParams: ", urlSearchParams);

      const response = await axios.get(
        this.baseUrl.concat("?", urlSearchParams.toString())
      );

      return {
        success: true,
        data: this.formatResults(response.data),
        raw: response.data,
      };
    } catch (error) {
      const errorMsg = error.response?.data || error.message;
      console.error("Google CSE API Error:", {
        errorMsg,
        details: errorMsg.error?.errors,
      });
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message,
      };
    }
  }

  /**
   * Search with image results
   */
  async searchImages(query, options = {}) {
    return this.search(query, {
      ...options,
      searchType: "image",
    });
  }

  /**
   * Format search results
   */
  formatResults(data) {
    console.log("raw data: ", data)
    return {
      totalResults: data.searchInformation?.totalResults || 0,
      searchTime: data.searchInformation?.searchTime || 0,
      items:
        data.items?.map((item) => ({
          title: item.title,
          link: item.link,
          snippet: item.snippet,
          displayLink: item.displayLink,
          image: item.image,
          pagemap: item.pagemap,
        })) || [],
    };
  }
}

module.exports = GoogleCSEClient;
