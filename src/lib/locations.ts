import fs from "node:fs";
import path from "node:path";

export interface PdfRegion {
  page: number;
  column: "en" | "am";
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  approx: boolean;
  method: string;
}

export interface PageDimension {
  width: number;
  height: number;
}

interface LocationsFile {
  pages: Record<string, PageDimension>;
  articles: Record<
    string,
    {
      article_number: number;
      title: string;
      regions: PdfRegion[];
    }
  >;
}

let cachedLocations: LocationsFile | null = null;

function loadLocations(): LocationsFile {
  if (cachedLocations) return cachedLocations;
  const p = path.resolve(process.cwd(), "data/processed/article_locations.json");
  cachedLocations = JSON.parse(fs.readFileSync(p, "utf-8")) as LocationsFile;
  return cachedLocations;
}

export function getArticleLocations(articleNumber: number): {
  regions: PdfRegion[];
  pages: Record<string, PageDimension>;
  totalPages: number;
} {
  const data = loadLocations();
  const rec = data.articles[String(articleNumber)];
  return {
    regions: rec?.regions ?? [],
    pages: data.pages,
    totalPages: Object.keys(data.pages).length,
  };
}

export function getArticlePageNumbers(articleNumber: number): number[] {
  const { regions } = getArticleLocations(articleNumber);
  return Array.from(new Set(regions.map((r) => r.page))).sort((a, b) => a - b);
}
