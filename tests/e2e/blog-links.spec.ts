import { expect, test } from "@playwright/test";

import { blogSlugs, readSource } from "./content";

const BOOKING_LINK = `href="https://calendly.com/naoiselaw123/30min"`;
const BUTTON_LABEL = "Book a 30-minute call";

// Offers and claims about past client work that have no source (D23, D25).
const REMOVED_WORDING =
  /cal\.com\/naoise|Book Free Consultation|free consultation|get expert help|efficiency audit|I help (companies|enterprises)|with clients|a client's costs|consultation_link/i;

for (const slug of blogSlugs) {
  test(`/blog/${slug} ends with one booking button`, async ({ request }) => {
    const html = (await (await request.get(`/blog/${slug}`)).text()).replace(
      /<script\b[\s\S]*?<\/script>/g,
      "",
    );

    expect(html.split(BOOKING_LINK)).toHaveLength(2);
    expect(html.indexOf(BOOKING_LINK)).toBeGreaterThan(html.lastIndexOf("</article>"));
    expect(html.slice(html.indexOf(BOOKING_LINK))).toContain(BUTTON_LABEL);
  });

  test(`content/${slug}.mdx has no in-post offer or client claim`, () => {
    expect(readSource(`content/${slug}.mdx`)).not.toMatch(REMOVED_WORDING);
  });
}
