import { createFileRoute } from "@tanstack/react-router";














export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TempInbox — Disposable email, instantly" },
      {
        name: "description",
        content:
          "Generate a real temporary email address and read incoming messages right in your browser.",
      },
      { property: "og:title", content: "TempInbox — Disposable email, instantly" },
      {
        property: "og:description",
        content:
          "Generate a real temporary email address and read incoming messages right in your browser.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});