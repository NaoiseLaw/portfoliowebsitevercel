import coreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  ...coreWebVitals,
  // public/ holds hand-written pages that are served as they are.
  { ignores: [".next/**", "public/**", "next-env.d.ts"] },
];

export default config;
