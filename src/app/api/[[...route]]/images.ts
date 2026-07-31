import { Hono } from "hono";
import { verifyAuth } from "@hono/auth-js";

import { unsplash } from "@/lib/unsplash";

const DEFAULT_COUNT = 50;
const DEFAULT_COLLECTION_IDS = ["317099"];

const FALLBACK_STOCK_IMAGES = [
  {
    id: "stock-1",
    alt_description: "Modern Abstract Technology",
    urls: {
      regular: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
  {
    id: "stock-2",
    alt_description: "SaaS Dashboard Minimalist",
    urls: {
      regular: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
  {
    id: "stock-3",
    alt_description: "Clean Geometric UI Design",
    urls: {
      regular: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
  {
    id: "stock-4",
    alt_description: "Creative Team Collaboration",
    urls: {
      regular: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
  {
    id: "stock-5",
    alt_description: "Dark Mode Neon Interface",
    urls: {
      regular: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
  {
    id: "stock-6",
    alt_description: "Minimal Workspace Laptop",
    urls: {
      regular: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop&q=80",
      small: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&auto=format&fit=crop&q=80",
    },
    links: { html: "https://unsplash.com" },
    user: { name: "Unsplash Community" },
  },
];

const app = new Hono()
  .get("/", verifyAuth(), async (c) => {
    try {
      const images = await unsplash.photos.getRandom({
        collectionIds: DEFAULT_COLLECTION_IDS,
        count: DEFAULT_COUNT,
      });

      if (images.errors) {
        return c.json({ data: FALLBACK_STOCK_IMAGES });
      }

      let response = images.response;

      if (!Array.isArray(response)) {
        response = [response];
      }

      return c.json({ data: response });
    } catch (error) {
      console.warn("Unsplash fetch failed, using fallback stock images:", error);
      return c.json({ data: FALLBACK_STOCK_IMAGES });
    }
  });

export default app;
