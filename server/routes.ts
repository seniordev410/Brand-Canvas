import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import type { BrandGuide } from "@shared/schema";

import { ObjectStorageService, getBase64FromImageUrl } from "./objectStorage";
import { AirtableService } from "./airtable";
import { GoogleGenAI, MediaResolution } from "@google/genai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// Initialize Airtable service
const airtableService = new AirtableService();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
const generatedDir = path.join(process.cwd(), "generated");
if (!fs.existsSync(generatedDir)) {
  fs.mkdirSync(generatedDir, { recursive: true });
}
// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PNG, JPG, and WEBP are allowed."));
    }
  },
});

// Object Storage service instance
const objectStorageService = new ObjectStorageService();

function buildPrompt(
  headline: string,
  subheadline: string,
  notes: string,
  brandGuide: BrandGuide,
  ratio: string,
  isLogoExist: boolean = false,
  isLogo2Exist: boolean = false,
) {
  let prompt = `Create a professional social media graphic with the following specifications:

MAIN TEXT: "${headline}"`;

  if (subheadline) {
    prompt += `\nSECONDARY TEXT: "${subheadline}"`;
  }

  prompt += `

BRAND STYLE GUIDE:
- Primary Colors: ${brandGuide.primaryColors.join(", ")}
- Secondary Colors: ${brandGuide.secondaryColors.join(", ")}
- Accent Colors: ${brandGuide.accentColors.join(", ")}
- Typography: ${brandGuide.fonts.join(", ")} font family style
- Image Ratio: ${ratio}`;
  if (isLogoExist) {
    prompt += `\n- Primary Logo: Please use first one of the attached images as the logo`;
  }
  if (isLogo2Exist) {
    prompt += `\n- Secondary logo: Please use second one of the attached images as the second logo`;
  }
  if (isLogoExist || isLogo2Exist) {
    prompt += `\n- Logo Position: ${brandGuide.logoPosition}`;
  }

  if (notes) {
    prompt += `\n\nADDITIONAL DESIGN NOTES: ${notes}`;
  }

  prompt += `\n\nEnsure the design is eye-catching, professional, and adheres strictly to the brand guide. The text should be clearly readable and well-positioned.\n\n CONSTRAINT: Use the attached reference images as a guide for the overall composition and style, but ensure the final design is unique and not a direct copy.`;

  return prompt;
}
export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Get all clients from Airtable
  app.get("/api/clients", async (req, res) => {
    try {
      if (!airtableService.isConfigured()) {
        return res.status(503).json({
          error:
            "Airtable not configured. Please set AIRTABLE_API_KEY and AIRTABLE_BASE_ID",
        });
      }
      const allClients = await airtableService.getClients();
      res.json(allClients);
    } catch (error: any) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ error: "Failed to fetch clients" });
    }
  });

  // Get single client by ID from Airtable
  app.get("/api/clients/:id", async (req, res) => {
    try {
      if (!airtableService.isConfigured()) {
        return res.status(503).json({ error: "Airtable not configured" });
      }
      const client = await airtableService.getClientById(req.params.id);
      if (!client) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.json(client);
    } catch (error: any) {
      console.error("Error fetching client:", error);
      res.status(500).json({ error: "Failed to fetch client" });
    }
  });

  // Generate images endpoint - accepts primary image and optional second image
  const generateUpload = upload.fields([
    { name: "image", maxCount: 1 },
    { name: "image2", maxCount: 1 },
  ]);

  app.post("/api/generate", generateUpload, async (req, res) => {
    try {
      // Validate required fields
      const { clientId, headline, ratios } = req.body;
      const subheadline = req.body.subheadline || "";
      const designNotes = req.body.designNotes || "";

      if (!clientId) {
        return res.status(400).json({ error: "Client ID is required" });
      }

      if (!headline || !headline.trim()) {
        return res.status(400).json({ error: "Headline is required" });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const primaryImage = files?.image?.[0];
      const secondaryImage = files?.image2?.[0];

      if (!primaryImage) {
        return res.status(400).json({ error: "Image is required" });
      }

      let parsedRatios: string[];
      try {
        parsedRatios = JSON.parse(ratios);
      } catch (e) {
        return res.status(400).json({ error: "Invalid ratios format" });
      }

      if (!Array.isArray(parsedRatios) || parsedRatios.length === 0) {
        return res
          .status(400)
          .json({ error: "At least one aspect ratio is required" });
      }

      // Get client brand guide from Airtable
      const client = await airtableService.getClientById(clientId);
      if (!client) {
        return res.status(404).json({ error: "Client not found" });
      }

      const fileBuffer = fs.readFileSync(primaryImage.path);
      const base64Image = fileBuffer.toString("base64");

      // Handle optional second image
      let base64Image2: string | null = null;
      let secondaryMimeType: string | null = null;
      if (secondaryImage) {
        const fileBuffer2 = fs.readFileSync(secondaryImage.path);
        base64Image2 = fileBuffer2.toString("base64");
        secondaryMimeType = secondaryImage.mimetype;
      }
      const logoPrompt: any[] = [];
      if (client.brandGuide.logoUrl) {
        const logoImgBase64 = await getBase64FromImageUrl(
          client.brandGuide.logoUrl,
        );
        logoPrompt.push({
          inlineData: {
            mimeType: logoImgBase64.mimeType,
            data: logoImgBase64.base64,
          },
        });
      }
      if (client.brandGuide.secondLogoUrl) {
        const secondLogoImgBase64 = await getBase64FromImageUrl(
          client.brandGuide.secondLogoUrl,
        );
        logoPrompt.push({
          inlineData: {
            mimeType: secondLogoImgBase64.mimeType,
            data: secondLogoImgBase64.base64,
          },
        });
      }

      const genImgUrls: any[] = [];
      // remove uploaded images
      try {
        fs.unlinkSync(primaryImage.path);
        if (secondaryImage) {
          fs.unlinkSync(secondaryImage.path);
        }
      } catch (err) {
        console.log("file not found");
      }
      for (const ratio of parsedRatios) {
        const prompt: any[] = [
          {
            text: buildPrompt(
              headline,
              subheadline,
              designNotes,
              client.brandGuide,
              ratio,
              logoPrompt.length > 0,
              logoPrompt.length > 1,
            ),
          },
        ];
        if (logoPrompt.length > 0) {
          prompt.push(...logoPrompt);
        }

        prompt.push({
          inlineData: {
            mimeType: primaryImage.mimetype,
            data: base64Image,
          },
        });
        // Add optional second image to prompt if provided
        if (base64Image2 && secondaryMimeType) {
          prompt.push({
            inlineData: {
              mimeType: secondaryMimeType,
              data: base64Image2,
            },
          });
        }
        console.log("prompt", prompt);
        try {
          const response: any = await ai.models.generateContent({
            model: "gemini-3-pro-image-preview",
            contents: prompt,
            // config: {
            //   mediaResolution: MediaResolution.MEDIA_RESOLUTION_HIGH,
            // },
          });
          if (
            response &&
            response.candidates &&
            response.candidates.length > 0
          ) {
            for (const part of response.candidates[0].content.parts) {
              if (part.text) {
                console.log(part.text);
              } else if (part.inlineData) {
                const imageData = part.inlineData.data;
                if (imageData) {
                  const buffer = Buffer.from(imageData, "base64");
                  const generatedImageUrl =
                    await objectStorageService.uploadFromBuffer(
                      buffer,
                      primaryImage.originalname,
                      primaryImage.mimetype,
                    );
                  genImgUrls.push({ resultImageUrl: generatedImageUrl, ratio });
                }
              }
            }
          }
        } catch (error: any) {
          console.log("error", error);
          res.status(500).json({ error: error.message });
        }
      }

      console.log("genImgUrls", genImgUrls);
      res.json({
        success: true,
        message: "Images generated successfully",
        genImgUrls: genImgUrls,
      });
    } catch (error: any) {
      console.error("Generation error:", error);
    }
  });

  // Generate multiple images endpoint
  app.post(
    "/api/generate-multiple",
    upload.array("images", 10),
    async (req, res) => {
      try {
        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
          return res.status(400).json({ error: "No images uploaded" });
        }

        const prompt: any[] = [
          {
            text: "1. Generate a Gray Vector Image: \n - Create a gray vector image based on the uploaded images. \n\n2. Capture Multiple Perspectives: \n -Provide views from the front, back, right, and left sides of the object.\n\n3. Remove Human Features:\n - Eliminate any elements related to human anatomy, such as the neck and arms.\n\n4. High-Resolution Output:\n - Produce a very high-resolution image using only black and white colors.\n\n5. Maintain Original Patterns:\n - Ensure that each pattern in the generated images exactly matches the patterns in the original images",
          },
        ];
        for (const file of files) {
          const fileBuffer = fs.readFileSync(file.path);
          const base64Image = fileBuffer.toString("base64");
          prompt.push({
            inlineData: {
              mimeType: file.mimetype,
              data: base64Image,
            },
          });
        }

        const genImgUrls: any[] = [];
        const firstFile = files[0];

        // Clean up uploaded files
        for (const file of files) {
          try {
            fs.unlinkSync(file.path);
          } catch (err) {
            console.log("file not found");
          }
        }

        try {
          const response: any = await ai.models.generateContent({
            model: "gemini-3-pro-image-preview",
            contents: prompt,
          });
          if (
            response &&
            response.candidates &&
            response.candidates.length > 0
          ) {
            for (const part of response.candidates[0].content.parts) {
              if (part.text) {
                console.log(part.text);
              } else if (part.inlineData) {
                const imageData = part.inlineData.data;
                if (imageData) {
                  const buffer = Buffer.from(imageData, "base64");
                  const generatedImageUrl =
                    await objectStorageService.uploadFromBuffer(
                      buffer,
                      firstFile.originalname,
                      firstFile.mimetype,
                    );
                  genImgUrls.push({
                    resultImageUrl: generatedImageUrl,
                    ratio: "1:1",
                  });
                }
              }
            }
          }
        } catch (error: any) {
          console.log("error", error);
          return res.status(500).json({ error: error.message });
        }

        console.log("genImgUrls", genImgUrls);
        return res.json({
          success: true,
          message: "Images generated successfully",
          genImgUrls: genImgUrls,
        });
      } catch (error: any) {
        console.error("Generation error:", error);
        return res.status(500).json({ error: error.message });
      }
    },
  );
  return httpServer;
}
