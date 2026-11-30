// Controls what the public /projects index shows and how it is filtered.

export const SEGMENT_TABS = [
  "All",
  "AI at work",
  "Product & design",
  "Builds & hackathons",
  "Research",
] as const;

export type Segment = (typeof SEGMENT_TABS)[number];

export const PROJECT_SEGMENTS: Readonly<Record<string, Segment>> = {
  "hx-okr-platform": "AI at work",
  "hx-automation-infrastructure": "AI at work",
  "hx-windsurf-enablement": "AI at work",
  "alexander-hr-chatbot": "Product & design",
  "second-bite": "Product & design",
  "siemens-innovation-proposal-sorting": "Product & design",
  "anaphor-analytics-website": "Product & design",
  "bike2box": "Product & design",
  "polaris-ai-transfer-bot": "Product & design",
  "reddit-racism-analyser": "Builds & hackathons",
  "visa-disaster-response": "Builds & hackathons",
  "sentiment-dashboard": "Builds & hackathons",
  "voice-to-speech-extension": "Builds & hackathons",
  "msc-dissertation-ai-dev-roles": "Research",
  "undergraduate-dissertation-milk-company": "Research",
  "research-papers-collection": "Research",
};

// Left out of the index and previous/next links. Their pages still open by direct URL.
export const HIDDEN_PROJECT_SLUGS: ReadonlySet<string> = new Set([
  "3d-portfolio-simulator",
  "90-day-business-improvement-plans",
  "first-portfolio-website",
  "todo-tool",
  "custom-sportswear-ecommerce",
  "instagram-growth-network",
]);
