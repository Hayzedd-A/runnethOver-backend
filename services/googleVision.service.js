/*
FEATURES:
- Image labeling/tagging
- Object detection
- Text detection (OCR)
- Logo detection
- Landmark detection
- Web detection (finds similar images online)
*/

const axios = require("axios");

class GoogleVisionAPI {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = "https://vision.googleapis.com/v1/images:annotate";
  }

  /**
   * Analyze image and get web entities + similar images
   * @param {string} imageUrl - URL of the image or base64 string
   * @param {string} type - 'url' or 'base64'
   */
  async searchByImage(imageUrl, type = "url") {
    try {
      const imageContent =
        type === "url"
          ? { source: { imageUri: imageUrl } }
          : { content: imageUrl }; // base64 encoded image

      const requestBody = {
        requests: [
          {
            image: imageContent,
            features: [
              { type: "WEB_DETECTION", maxResults: 10 },
              { type: "LABEL_DETECTION", maxResults: 10 },
              { type: "OBJECT_LOCALIZATION", maxResults: 10 },
            ],
          },
        ],
      };

      const response = await axios.post(
        `${this.baseUrl}?key=${this.apiKey}`,
        requestBody
      );

      const result = response.data.responses[0];

      return {
        success: true,
        data: {
          // Similar/matching images found on the web
          visuallySimilarImages:
            result.webDetection?.visuallySimilarImages || [],
          // Pages that contain the image
          pagesWithMatchingImages:
            result.webDetection?.pagesWithMatchingImages || [],
          // Detected labels/tags
          labels: result.labelAnnotations?.map((l) => l.description) || [],
          // Web entities (things Google recognizes)
          webEntities: result.webDetection?.webEntities || [],
          // Best guess label for the image
          bestGuessLabels: result.webDetection?.bestGuessLabels || [],
          // Detected objects
          objects: result.localizedObjectAnnotations || [],
        },
      };
    } catch (error) {
      console.error("Vision API Error:", error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message,
      };
    }
  }

  /**
   * Convert image file to base64
   */
  async imageToBase64(imagePath) {
    const fs = require("fs");
    const imageBuffer = fs.readFileSync(imagePath);
    return imageBuffer.toString("base64");
  }
}
