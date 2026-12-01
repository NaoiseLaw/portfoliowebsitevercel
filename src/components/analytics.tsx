import Script from "next/script";
import { umamiScript } from "@/lib/analytics";

export default function Analytics() {
  // Written out in full so Next.js can fill it in at build time.
  const script = umamiScript(process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID);
  return script ? <Script {...script} strategy="afterInteractive" /> : null;
}
