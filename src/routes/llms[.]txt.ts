import { createFileRoute } from "@tanstack/react-router";
import { llmsText } from "@/lib/llms";

const BASE_URL = "https://lockcopy.com";

export const Route = createFileRoute("/llms.txt")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () =>
        new Response(llmsText(BASE_URL), {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
