import DOMPurify from "dompurify";
import { useEffect, useMemo, useState } from "react";

export function MessageBody({
  html,
  text,
}: {
  html?: string | undefined;
  text?: string | undefined;
}) {
  const [allowImages, setAllowImages] = useState(false);
  const [doc, setDoc] = useState<string | null>(null);
  const hasRemote = useMemo(() => !!html && /<img[^>]+src=["']?https?:/i.test(html), [html]);

  useEffect(() => {
    if (!html) {
      setDoc(null);
      return;
    }
    const clean = DOMPurify.sanitize(html, {
      FORBID_TAGS: ["style", "form", "input", "button"],
      WHOLE_DOCUMENT: false,
    });
    const csp = allowImages
      ? "default-src 'none'; img-src https: data:; style-src 'unsafe-inline';"
      : "default-src 'none'; img-src data:; style-src 'unsafe-inline';";
    setDoc(
      `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{font-family:system-ui,sans-serif;font-size:14px;line-height:1.55;color:#1a1d2b;background:#fff;margin:16px;word-wrap:break-word}img{max-width:100%;height:auto}a{color:#4f46e5}</style></head><body>${clean}</body></html>`,
    );
  }, [html, allowImages]);

  if (doc) {
    return (
      <div className="flex h-full min-w-0 flex-col gap-2">
        {hasRemote && !allowImages && (
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
            Remote images are blocked to protect your privacy.
            <button
              className="font-medium text-primary hover:underline"
              onClick={() => setAllowImages(true)}
            >
              Show images
            </button>
          </div>
        )}
        <iframe
          title="Email content"
          sandbox="allow-popups allow-popups-to-escape-sandbox"
          srcDoc={doc}
          className="min-h-105 w-full min-w-0 flex-1 rounded-lg border border-border bg-mail-paper"
        />
      </div>
    );
  }
  return (
    <pre className="whitespace-pre-wrap wrap-break-word font-sans text-sm leading-relaxed text-foreground/90">
      {text || "(This email has no content.)"}
    </pre>
  );
}
