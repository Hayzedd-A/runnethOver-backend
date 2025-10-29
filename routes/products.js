const express = require("express");
const multer = require("multer");
const vision = require("@google-cloud/vision");
const axios = require("axios");
const Joi = require("joi");
const auth = require("../middleware/auth");
const Product = require("../models/Product");
const GoogleCSE = require("../services/googleCSE.service");
const GoogleSearchWithCraping = require("../services/googleCSE_peppeter.service");
const FashionProductSearch = require("../services/googleSerpAllStore.service");
const SerpAPIDirectLinks = require("../services/googleSerpWithProductLink.service");
const FashionImageAnalyzer = require("../services/googleVisionFashion");

const router = express.Router();

// Google Vision client
const client = new vision.ImageAnnotatorClient();
const GoogleCSEClient = new GoogleCSE();
const GoogleCSEScrapping = new GoogleSearchWithCraping();
const GoogleSerpStores = new FashionProductSearch();
const serpWithFullLink = new SerpAPIDirectLinks();
const fashionAnalyzer = new FashionImageAnalyzer();

// Multer setup for image upload
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// Validation schema
const searchSchema = Joi.object({
  query: Joi.string().min(1).required(),
  productId: Joi.string().min(1).optional(),
});

// Upload image and search products
router.post("/upload-image", auth, upload.single("image"), async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No image provided" });

    // Extract keywords using Google Vision
    const analysis = await fashionAnalyzer.analyzeFashionImage(req.file.buffer);
    console.log("analysis result: ", analysis)
    if (!analysis.isFashion) {
      return res.status(400).json({
        success: false,
        message:
          "This doesn't appear to be a fashion item. Please upload an image of clothing, shoes, bags, or fashion accessories.",
        reason: analysis.reason,
        confidence: analysis.confidence,
        detectedTerms: analysis.detectedTerms,
      });
    }
    // const labelResult = await client.labelDetection(req.file.buffer);
    // // const result = labelResult[0]
    // const labels = result.labelAnnotations.map((label) => label.description);
    // console.log({labelResult, labels})
    // // Filter fashion-related keywords
    // const fashionKeywords = labels.filter(
    //   (label) =>
    //     label.toLowerCase().includes("clothing") ||
    //     label.toLowerCase().includes("fashion") ||
    //     label.toLowerCase().includes("dress") ||
    //     label.toLowerCase().includes("shirt") ||
    //     label.toLowerCase().includes("shoe") ||
    //     label.toLowerCase().includes("bag") ||
    //     label.toLowerCase().includes("jewelry")
    // );

    // if (fashionKeywords.length === 0) {
    //   // return res.json({ products: [], keywords: labels, labelResult });
    // }

    // const query = labels.slice(0, 4).join(" ")
    // const query = fashionKeywords.slice(0, 3).join(" "); // Use top 3 keywords
    // console.log("query to send: ", query)
    const products = await GoogleSerpStores.searchAllFashionStores(
      analysis.query
    );

    res.json({ products });
  } catch (error) {
    console.error("Image processing error:", error);
    res.status(500).json({ message: "Error processing image" });
  }
});

router.get("/details", async (req, res) => {
  try {
    const productLink = req.query.url;
    if (!productLink) throw new Error("product link is required");
    const details = await GoogleSerpStores.getProductDetails(productLink);
    res.status(200).json({ success: true, product: details });
  } catch (error) {
    console.log("Error getting product details", error.message);
  }
});

// Manual search
router.get("/", async (req, res) => {
  try {
    const { error } = searchSchema.validate(req.query);
    if (error)
      return res.status(400).json({ message: error.details[0].message });

    // const products = await searchCJProducts(req.query.query);
    const products = await serpWithFullLink.getQuickDirectLink(
      req.query.productId
    );
    console.log(products);
    res.json({ products });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Search error" });
  }
});

// Helper function to search CJ products
// async function searchCJProducts(query) {
//   try {
//     const response = await axios.post(
//       "https://ads.api.cj.com/query",
//       {
//         query: `
//         query {
//           products(companyId: "${process.env.CJ_CID}", keywords: "${query}") {
//             resultList {
//               id
//               title
//               description
//               price {
//                 amount
//                 currency
//               }
//               advertiserId
//               catalogId
//               linkCode(pid: ${process.env.CJ_PID}) {
//                 clickUrl
//               }
//             }
//           }
//         }
//       `,
//       },
//       {
//         headers: {
//           Authorization: process.env.CJ_PAT,
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     const products = response.data.data.products.resultList || [];

//     // Filter fashion products and save to DB
//     const fashionProducts = products.filter(
//       (product) =>
//         product.title.toLowerCase().includes("fashion") ||
//         product.title.toLowerCase().includes("clothing") ||
//         product.description?.toLowerCase().includes("fashion") ||
//         product.description?.toLowerCase().includes("clothing")
//     );

//     // Save to database for caching
//     for (const product of fashionProducts) {
//       await Product.findOneAndUpdate(
//         { id: product.id },
//         {
//           ...product,
//           lastUpdated: new Date(),
//         },
//         { upsert: true, new: true }
//       );
//     }

//     return fashionProducts;
//   } catch (error) {
//     console.error("CJ API error:", error.response.data || error.message);
//     return [];
//   }
// }

async function searchCJProducts(query) {
  console.log("fetching from cj products api", query);
  try {
    const response = await axios.post(
      "https://ads.api.cj.com/query",
      {
        query: `
        query {
          products(companyId: "${process.env.CJ_CID}", keywords: "${query}") {
            resultList {
              id
              title
              linkCode(pid: ${process.env.CJ_PID}) {
                clickUrl
              }
            }
          }
        }
      `,
      },
      {
        headers: {
          Authorization: process.env.CJ_PAT,
          "Content-Type": "application/json",
        },
      }
    );

    console.log(JSON.stringify(response.data));

    const products = response.data.data.products.resultList || [];

    // Filter fashion products and save to DB
    const fashionProducts = products.filter(
      (product) =>
        product.title.toLowerCase().includes("fashion") ||
        product.title.toLowerCase().includes("clothing") ||
        product.description?.toLowerCase().includes("fashion") ||
        product.description?.toLowerCase().includes("clothing")
    );

    // Save to database for caching
    for (const product of fashionProducts) {
      await Product.findOneAndUpdate(
        { id: product.id },
        {
          ...product,
          lastUpdated: new Date(),
        },
        { upsert: true, new: true }
      );
    }

    return fashionProducts;
  } catch (error) {
    console.error("CJ API error:", error.response.data || error.message);
    return [];
  }
}

module.exports = router;
