// ============================================
// SMART FASHION IMAGE DETECTION & QUERY GENERATION
// ============================================

const vision = require("@google-cloud/vision");

class FashionImageAnalyzer {
  constructor() {
    // Fashion category mappings
    this.fashionCategories = {
      // Clothing types
      clothing: {
        tops: [
          "shirt",
          "blouse",
          "top",
          "tshirt",
          "t-shirt",
          "tank",
          "camisole",
          "sweater",
          "cardigan",
          "hoodie",
          "sweatshirt",
          "blazer",
          "jacket",
          "coat",
          "overcoat",
        ],
        bottoms: ["pants", "jeans", "trousers", "shorts", "skirt", "leggings"],
        dresses: ["dress", "gown", "frock", "sundress", "maxi", "midi"],
        outerwear: [
          "jacket",
          "coat",
          "blazer",
          "cardigan",
          "overcoat",
          "parka",
          "windbreaker",
          "bomber",
        ],
        activewear: [
          "sportswear",
          "athletic",
          "workout",
          "yoga",
          "gym",
          "running",
        ],
        formal: ["suit", "tuxedo", "formal wear", "evening wear"],
      },

      // Accessories
      accessories: {
        bags: [
          "bag",
          "handbag",
          "purse",
          "clutch",
          "backpack",
          "tote",
          "satchel",
          "messenger",
        ],
        shoes: [
          "shoe",
          "boot",
          "sneaker",
          "sandal",
          "heel",
          "pump",
          "loafer",
          "slipper",
          "footwear",
        ],
        jewelry: [
          "jewelry",
          "jewellery",
          "necklace",
          "bracelet",
          "earring",
          "ring",
          "watch",
        ],
        other: [
          "belt",
          "scarf",
          "hat",
          "cap",
          "glove",
          "sunglasses",
          "tie",
          "bowtie",
        ],
      },

      // Materials & Textures
      materials: [
        "leather",
        "denim",
        "silk",
        "cotton",
        "wool",
        "woolen",
        "linen",
        "velvet",
        "satin",
        "chiffon",
        "lace",
        "cashmere",
        "suede",
        "canvas",
      ],

      // Design elements
      designElements: [
        "sleeve",
        "collar",
        "button",
        "zipper",
        "pocket",
        "pattern",
        "stripe",
        "floral",
        "print",
        "embroidery",
        "pleated",
        "ruffled",
      ],

      // Styles
      styles: [
        "casual",
        "formal",
        "vintage",
        "bohemian",
        "minimalist",
        "elegant",
        "sporty",
        "chic",
        "preppy",
        "edgy",
      ],

      // Colors (common fashion colors)
      colors: [
        "black",
        "white",
        "red",
        "blue",
        "green",
        "yellow",
        "pink",
        "purple",
        "brown",
        "gray",
        "grey",
        "beige",
        "navy",
        "maroon",
        "olive",
      ],
    };

    // Fashion-related general terms
    this.fashionTerms = [
      "clothing",
      "fashion",
      "apparel",
      "wear",
      "outfit",
      "garment",
      "textile",
      "fabric",
      "design",
      "style",
      "attire",
    ];

    // Non-fashion terms to exclude
    this.excludeTerms = [
      "person",
      "people",
      "human",
      "face",
      "hand",
      "arm",
      "leg",
      "body",
      "skin",
      "hair",
      "smile",
      "standing",
      "sitting",
      "background",
      "wall",
      "floor",
      "room",
      "indoor",
      "outdoor",
      "photograph",
      "photo",
      "image",
      "picture",
    ];
  }

  /**
   * Main function: Detect if image is fashion-related and generate query
   */
  async analyzeFashionImage(imageBuffer) {
    try {
      const client = new vision.ImageAnnotatorClient();

      // Get multiple types of annotations
      const [result] = await client.annotateImage({
        image: { content: imageBuffer.toString("base64") },
        features: [
          { type: "LABEL_DETECTION", maxResults: 20 },
          { type: "OBJECT_LOCALIZATION", maxResults: 10 },
          { type: "IMAGE_PROPERTIES" },
          { type: "WEB_DETECTION" },
        ],
      });

      // Extract labels
      const labels =
        result.labelAnnotations?.map((l) => l.description.toLowerCase()) || [];

      // Extract detected objects
      const objects =
        result.localizedObjectAnnotations?.map((o) => o.name.toLowerCase()) ||
        [];

      // Extract web entities (what Google thinks the image is)
      const webEntities =
        result.webDetection?.webEntities
          ?.map((e) => e.description?.toLowerCase())
          .filter(Boolean) || [];

      // Get dominant colors
      const colors = this.extractDominantColors(
        result.imagePropertiesAnnotation
      );

      // Combine all detected terms
      const allTerms = [...new Set([...labels, ...objects, ...webEntities])];

      console.log("Detected terms:", allTerms);
      console.log("Detected colors:", colors);

      // Step 1: Check if image is fashion-related
      const fashionAnalysis = this.isFashionImage(allTerms);

      if (!fashionAnalysis.isFashion) {
        return {
          isFashion: false,
          confidence: fashionAnalysis.confidence,
          reason: fashionAnalysis.reason,
          query: null,
          detectedTerms: allTerms,
        };
      }

      // Step 2: Generate comprehensive search query
      const query = this.generateSmartQuery(allTerms, colors);

      return {
        isFashion: true,
        confidence: fashionAnalysis.confidence,
        query: query.primary,
        alternativeQueries: query.alternatives,
        detectedCategory: fashionAnalysis.category,
        detectedItem: fashionAnalysis.item,
        detectedColors: colors,
        detectedMaterials: fashionAnalysis.materials,
        detectedStyle: fashionAnalysis.style,
        allDetectedTerms: allTerms,
        searchSuggestions: query.suggestions,
      };
    } catch (error) {
      console.error("Vision API error:", error);
      throw error;
    }
  }

  /**
   * Determine if image is fashion-related
   */
  isFashionImage(terms) {
    const cleanTerms = terms.filter(
      (term) => !this.excludeTerms.includes(term)
    );

    // Count fashion-related terms
    let fashionScore = 0;
    let detectedCategory = null;
    let detectedItem = null;
    let materials = [];
    let style = null;

    // Check clothing categories
    for (const [category, items] of Object.entries(
      this.fashionCategories.clothing
    )) {
      for (const item of items) {
        if (cleanTerms.some((term) => term.includes(item))) {
          fashionScore += 3;
          if (!detectedCategory) detectedCategory = category;
          if (!detectedItem) detectedItem = item;
        }
      }
    }

    // Check accessories
    for (const [category, items] of Object.entries(
      this.fashionCategories.accessories
    )) {
      for (const item of items) {
        if (cleanTerms.some((term) => term.includes(item))) {
          fashionScore += 3;
          if (!detectedCategory) detectedCategory = category;
          if (!detectedItem) detectedItem = item;
        }
      }
    }

    // Check materials
    for (const material of this.fashionCategories.materials) {
      if (cleanTerms.some((term) => term.includes(material))) {
        fashionScore += 1;
        materials.push(material);
      }
    }

    // Check design elements
    for (const element of this.fashionCategories.designElements) {
      if (cleanTerms.some((term) => term.includes(element))) {
        fashionScore += 0.5;
      }
    }

    // Check styles
    for (const styleItem of this.fashionCategories.styles) {
      if (cleanTerms.some((term) => term.includes(styleItem))) {
        fashionScore += 1;
        if (!style) style = styleItem;
      }
    }

    // Check general fashion terms
    for (const term of this.fashionTerms) {
      if (cleanTerms.includes(term)) {
        fashionScore += 2;
      }
    }

    // Determine if fashion
    const isFashion = fashionScore >= 3;
    const confidence = Math.min(fashionScore / 10, 1); // Normalize to 0-1

    return {
      isFashion,
      confidence,
      category: detectedCategory,
      item: detectedItem,
      materials,
      style,
      reason: isFashion
        ? `Detected ${
            detectedItem || "fashion item"
          } with ${fashionScore.toFixed(1)} confidence score`
        : "Image does not appear to be fashion-related",
    };
  }

  /**
   * Generate smart search query
   */
  generateSmartQuery(terms, colors) {
    const cleanTerms = terms.filter(
      (term) => !this.excludeTerms.includes(term)
    );

    // Categorize detected terms
    const categorized = {
      items: [],
      materials: [],
      colors: [],
      styles: [],
      designElements: [],
    };

    // Categorize each term
    for (const term of cleanTerms) {
      // Check if it's a clothing item
      let isItem = false;
      for (const [category, items] of Object.entries(
        this.fashionCategories.clothing
      )) {
        if (items.some((item) => term.includes(item))) {
          categorized.items.push(term);
          isItem = true;
          break;
        }
      }

      if (!isItem) {
        for (const [category, items] of Object.entries(
          this.fashionCategories.accessories
        )) {
          if (items.some((item) => term.includes(item))) {
            categorized.items.push(term);
            isItem = true;
            break;
          }
        }
      }

      // Check materials
      if (this.fashionCategories.materials.some((m) => term.includes(m))) {
        categorized.materials.push(term);
      }

      // Check colors
      if (this.fashionCategories.colors.some((c) => term.includes(c))) {
        categorized.colors.push(term);
      }

      // Check styles
      if (this.fashionCategories.styles.some((s) => term.includes(s))) {
        categorized.styles.push(term);
      }

      // Check design elements
      if (this.fashionCategories.designElements.some((e) => term.includes(e))) {
        categorized.designElements.push(term);
      }
    }

    // Add detected colors from image
    categorized.colors.push(...colors);
    categorized.colors = [...new Set(categorized.colors)]; // Remove duplicates

    // Build primary query (most specific)
    const queryParts = [];

    // Priority 1: Colors (helps narrow down)
    if (categorized.colors.length > 0) {
      queryParts.push(categorized.colors[0]);
    }

    // Priority 2: Materials (specific)
    if (categorized.materials.length > 0) {
      queryParts.push(categorized.materials[0]);
    }

    // Priority 3: Main item (essential)
    if (categorized.items.length > 0) {
      queryParts.push(categorized.items[0]);
    } else {
      // Fallback to general terms
      queryParts.push(cleanTerms[0]);
    }

    // Priority 4: Style (optional)
    if (categorized.styles.length > 0 && queryParts.length < 4) {
      queryParts.push(categorized.styles[0]);
    }

    const primaryQuery = queryParts.slice(0, 4).join(" ");

    // Generate alternative queries
    const alternatives = [];

    // Alt 1: Without color
    if (categorized.materials.length > 0 && categorized.items.length > 0) {
      alternatives.push(`${categorized.materials[0]} ${categorized.items[0]}`);
    }

    // Alt 2: Just item + style
    if (categorized.items.length > 0 && categorized.styles.length > 0) {
      alternatives.push(`${categorized.styles[0]} ${categorized.items[0]}`);
    }

    // Alt 3: Just item
    if (categorized.items.length > 0) {
      alternatives.push(categorized.items[0]);
    }

    // Generate search suggestions
    const suggestions = this.generateSearchSuggestions(categorized);

    return {
      primary: primaryQuery,
      alternatives: alternatives.filter(Boolean),
      suggestions,
      categorized,
    };
  }

  /**
   * Extract dominant colors from image
   */
  extractDominantColors(imageProperties) {
    if (!imageProperties?.dominantColors?.colors) return [];

    const colorNames = [];

    for (const color of imageProperties.dominantColors.colors.slice(0, 3)) {
      const rgb = color.color;
      const colorName = this.rgbToColorName(rgb.red, rgb.green, rgb.blue);
      if (colorName) colorNames.push(colorName);
    }

    return [...new Set(colorNames)];
  }

  /**
   * Convert RGB to approximate color name
   */
  rgbToColorName(r, g, b) {
    // Simple color mapping
    const colors = [
      { name: "black", r: 0, g: 0, b: 0 },
      { name: "white", r: 255, g: 255, b: 255 },
      { name: "red", r: 255, g: 0, b: 0 },
      { name: "blue", r: 0, g: 0, b: 255 },
      { name: "green", r: 0, g: 128, b: 0 },
      { name: "yellow", r: 255, g: 255, b: 0 },
      { name: "pink", r: 255, g: 192, b: 203 },
      { name: "purple", r: 128, g: 0, b: 128 },
      { name: "brown", r: 139, g: 69, b: 19 },
      { name: "gray", r: 128, g: 128, b: 128 },
      { name: "beige", r: 245, g: 245, b: 220 },
      { name: "navy", r: 0, g: 0, b: 128 },
    ];

    // Find closest color
    let minDistance = Infinity;
    let closestColor = null;

    for (const color of colors) {
      const distance = Math.sqrt(
        Math.pow(r - color.r, 2) +
          Math.pow(g - color.g, 2) +
          Math.pow(b - color.b, 2)
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestColor = color.name;
      }
    }

    return closestColor;
  }

  /**
   * Generate helpful search suggestions
   */
  generateSearchSuggestions(categorized) {
    const suggestions = [];

    if (categorized.items.length > 0) {
      const item = categorized.items[0];

      suggestions.push(`${item} for women`);
      suggestions.push(`${item} for men`);
      suggestions.push(`designer ${item}`);
      suggestions.push(`casual ${item}`);

      if (categorized.colors.length > 0) {
        suggestions.push(`${categorized.colors[0]} ${item}`);
      }
    }

    return suggestions.slice(0, 5);
  }
}

// ============================================
// UPDATED ROUTE
// ============================================

// const express = require("express");
// const router = express.Router();
// const multer = require("multer");
// const upload = multer({ storage: multer.memoryStorage() });

// const fashionAnalyzer = new FashionImageAnalyzer();

// router.post("/upload-image", auth, upload.single("image"), async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ message: "No image provided" });
//     }

//     console.log("Analyzing uploaded image...");

//     // Analyze image
//     const analysis = await fashionAnalyzer.analyzeFashionImage(req.file.buffer);

//     console.log("Analysis result:", analysis);

//     // Check if it's a fashion image
//     if (!analysis.isFashion) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "This doesn't appear to be a fashion item. Please upload an image of clothing, shoes, bags, or fashion accessories.",
//         reason: analysis.reason,
//         confidence: analysis.confidence,
//         detectedTerms: analysis.detectedTerms,
//       });
//     }

//     // Search for products using the generated query
//     console.log("Searching with query:", analysis.query);

//     const products = await GoogleSerpStores.searchAllFashionStores(
//       analysis.query
//     );

//     res.json({
//       success: true,
//       products: products,
//       analysis: {
//         query: analysis.query,
//         alternativeQueries: analysis.alternativeQueries,
//         detectedItem: analysis.detectedItem,
//         detectedCategory: analysis.detectedCategory,
//         detectedColors: analysis.detectedColors,
//         detectedMaterials: analysis.detectedMaterials,
//         detectedStyle: analysis.detectedStyle,
//         confidence: analysis.confidence,
//         searchSuggestions: analysis.searchSuggestions,
//       },
//     });
//   } catch (error) {
//     console.error("Image processing error:", error);
//     res.status(500).json({
//       success: false,
//       message: "Error processing image",
//       error: error.message,
//     });
//   }
// });

module.exports = FashionImageAnalyzer;

// ============================================
// EXAMPLE USAGE & TEST
// ============================================

/*
EXAMPLE RESPONSE:

{
  "success": true,
  "products": [...],
  "analysis": {
    "query": "blue woolen blazer",
    "alternativeQueries": [
      "woolen blazer",
      "casual blazer",
      "blazer"
    ],
    "detectedItem": "blazer",
    "detectedCategory": "outerwear",
    "detectedColors": ["blue"],
    "detectedMaterials": ["woolen"],
    "detectedStyle": "casual",
    "confidence": 0.85,
    "searchSuggestions": [
      "blazer for women",
      "blazer for men",
      "designer blazer",
      "casual blazer",
      "blue blazer"
    ]
  }
}

EXAMPLE INPUT (from your sample):
Labels: ['Sleeve', 'Collar', 'Button', 'Textile', 'Blazer', 'Fashion design', 'Pocket', 'Cardigan', 'Overcoat', 'Woolen']

OUTPUT:
- isFashion: true
- confidence: 0.85
- query: "woolen blazer" (or with color if detected)
- detectedCategory: "outerwear"
- detectedItem: "blazer"

NON-FASHION IMAGE:
Labels: ['Dog', 'Animal', 'Pet', 'Grass', 'Outdoor']

OUTPUT:
- isFashion: false
- confidence: 0.0
- reason: "Image does not appear to be fashion-related"
*/
