import { test } from "node:test";
import assert from "node:assert/strict";
import { umamiScript } from "./analytics";

const ID = "94db1cb1-74f4-4a40-ad6c-962362670409";

test("adds nothing until a website id is set", () => {
  for (const value of [undefined, "", "  "]) assert.equal(umamiScript(value), null);
});

test("ignores anything that is not a website id", () => {
  for (const value of ["abc", `${ID}"><script>`, "https://example.test"]) {
    assert.equal(umamiScript(value), null, value);
  }
});

test("loads Umami Cloud and counts the live domain only", () => {
  assert.deepEqual(umamiScript(` ${ID} `), {
    src: "https://cloud.umami.is/script.js",
    "data-website-id": ID,
    "data-domains": "naoiselaw.com,www.naoiselaw.com",
  });
});
