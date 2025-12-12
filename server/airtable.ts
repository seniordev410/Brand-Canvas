import type { BrandGuide } from "@shared/schema";

interface AirtableClient {
  id: string;
  name: string;
  brandGuide: BrandGuide;
}

interface AirtableRecord {
  id: string;
  fields: any;
}

interface AirtableResponse {
  records: AirtableRecord[];
  offset?: string;
}

export class AirtableService {
  private apiKey: string;
  private baseId: string;
  private tableId: string;

  constructor() {
    this.apiKey = process.env.AIRTABLE_API_KEY || "";
    this.baseId = process.env.AIRTABLE_BASE_ID || "";
    this.tableId = process.env.AIRTABLE_TABLE_ID || "Clients";

    if (!this.apiKey || !this.baseId) {
      console.warn(
        "Airtable credentials not configured. Please set AIRTABLE_API_KEY and AIRTABLE_BASE_ID",
      );
    }
  }

  private parseColors(colorString?: string): string[] {
    if (!colorString) return ["#000000"];
    return colorString
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
  }

  private parseFonts(fontString?: string, secondFontString?: string): string[] {
    const fonts = [fontString, secondFontString].filter(Boolean).join(",");
    if (fonts.length === 0) return ["Inter"];
    return fonts
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);
  }

  private transformRecord(record: AirtableRecord): AirtableClient {
    const fields = record.fields;
    return {
      id: record.id,
      name: fields["Client Name"] || "Unknown Client",
      brandGuide: {
        primaryColors: this.parseColors(fields["Primary Color (HEX)"]),
        secondaryColors: this.parseColors(fields["Secondary Color (HEX)"]),
        fonts: this.parseFonts(
          fields["Font (Primary)"],
          fields["Font (Secondary)"],
        ),
        accentColors: this.parseColors(fields["Accent Color (HEX)"]),
        logoPosition: fields["Logo Position"] || "top-left",
        logoUrl: fields["Logo File"]?.[0]?.url || "",
        logoFileName: fields["Logo File"]?.[0]?.filename || "",
        logoFileType: fields["Logo File"]?.[0]?.type || "",
        secondLogoUrl: fields["Secondary logo"]?.[0]?.url || "",
        secondLogoFileName: fields["Secondary logo"]?.[0]?.filename || "",
        secondLogoFileType: fields["Secondary logo"]?.[0]?.type || "",
      },
    };
  }

  async getClients(): Promise<AirtableClient[]> {
    if (!this.apiKey || !this.baseId) {
      console.error("Airtable not configured");
      return [];
    }

    try {
      const url = `https://api.airtable.com/v0/${this.baseId}/${encodeURIComponent(this.tableId)}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Airtable API error:", response.status, errorText);
        throw new Error(`Airtable API error: ${response.status}`);
      }

      const data: AirtableResponse = await response.json();
      return data.records.map((record) => this.transformRecord(record));
    } catch (error) {
      console.error("Failed to fetch clients from Airtable:", error);
      throw error;
    }
  }

  async getClientById(id: string): Promise<AirtableClient | null> {
    if (!this.apiKey || !this.baseId) {
      console.error("Airtable not configured");
      return null;
    }

    try {
      const url = `https://api.airtable.com/v0/${this.baseId}/${encodeURIComponent(this.tableId)}/${id}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        const errorText = await response.text();
        console.error("Airtable API error:", response.status, errorText);
        throw new Error(`Airtable API error: ${response.status}`);
      }

      const record: AirtableRecord = await response.json();
      return this.transformRecord(record);
    } catch (error) {
      console.error("Failed to fetch client from Airtable:", error);
      throw error;
    }
  }

  isConfigured(): boolean {
    return !!(this.apiKey && this.baseId);
  }
}
