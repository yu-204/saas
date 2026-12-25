import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Collection } from "../components/collection";
import { fixture } from "../lib/database/fixture";
import { toBuyer } from "../lib/security/buyer";
import { contrast } from "../lib/security/theme";

test("Marrakech seed matches PRODUCT section 6 and has distinct local galleries", () => {
  const data = toBuyer(fixture);
  assert.equal(data.destination, "Marrakech, Morocco");
  assert.equal(data.timezone, "Africa/Casablanca");
  assert.deepEqual(
    data.properties.map((p) => p.location),
    ["Guéliz", "Hivernage", "Agdal", "Palmeraie", "Targa", "Route de l'Ourika"],
  );
  const images = new Set();
  for (const p of data.properties) {
    assert.ok(p.bedrooms >= 2 && p.price <= 250000 && p.description);
    assert.equal(p.features.length, 3);
    assert.equal(p.images.length, 3);
    for (const image of p.images) {
      assert.ok(image.alt && existsSync("public" + image.src));
      images.add(image.src);
    }
  }
  assert.equal(images.size, 18);
});
test("one collection component isolates two agency brands and readable foregrounds", () => {
  const second = structuredClone(fixture);
  Object.assign(second.agency, {
    id: "atlas",
    name: "Atlas Living",
    logo_url: "/logos/atlas.svg",
    brand_colour: "#F1D595",
    background_colour: "#20252B",
    heading_font: "lora",
  });
  second.agency_id = second.agency.id;
  for (const p of second.properties) p.agency_id = second.agency.id;
  const agencies = [toBuyer(fixture), toBuyer(second)];
  for (const [i, data] of agencies.entries()) {
    const html = renderToStaticMarkup(createElement(Collection, { data }));
    const { variables: v, logo } = data.theme;
    const other = agencies[1 - i];
    for (const item of [
      data.agency,
      logo,
      v["--accent"],
      v["--page"],
      i ? "Lora Variable" : "DM Sans Variable",
    ])
      assert.ok(item && html.includes(item));
    for (const item of [
      other.agency,
      other.theme.logo,
      other.theme.variables["--accent"],
      other.theme.variables["--page"],
      i ? "DM Sans Variable" : "Lora Variable",
    ])
      assert.ok(item && !html.includes(item));
    assert.ok(contrast(v["--on-accent"], v["--accent"]) >= 4.5);
    assert.ok(contrast(v["--on-page"], v["--page"]) >= 4.5);
    assert.ok(contrast(v["--page-heading"], v["--page"]) >= 4.5);
    assert.ok(contrast(v["--card-heading"], "#ffffff") >= 4.5);
  }
});
test("missing and unsafe branding falls back to the default theme without a logo", () => {
  for (const input of ["", "url(https://example.invalid)", "constructor"]) {
    const data = structuredClone(fixture);
    Object.assign(data.agency, {
      logo_url: input,
      brand_colour: input,
      background_colour: input,
      heading_font: input,
    });
    const buyer = toBuyer(data);
    assert.deepEqual(buyer.theme, { ...toBuyer(fixture).theme, logo: null });
    const html = renderToStaticMarkup(
      createElement(Collection, { data: buyer }),
    );
    assert.ok(html.includes(data.agency.name) && !html.includes("/logos/"));
  }
});

test("the buyer feed distinguishes homes for sale from planned visit dates", () => {
  const data = toBuyer(fixture);
  const html = renderToStaticMarkup(createElement(Collection, { data }));
  assert.match(html, /6 homes for sale/);
  assert.doesNotMatch(html, /within your budget/i);
  assert.ok(html.includes("Planned visit · " + data.dates));
  assert.ok(html.includes("Fictional listings · Illustrative images"));
  assert.doesNotMatch(html, /your trip to/i);
});

test("the feed renders 15 homes and the buyer mapper rejects a sixteenth", () => {
  const source = structuredClone(fixture);
  source.properties = Array.from({ length: 15 }, (_, index) => {
    const home = structuredClone(fixture.properties[0]);
    home.images[0].src = "/homes/test-" + index + ".webp";
    return home;
  });
  const html = renderToStaticMarkup(
    createElement(Collection, { data: toBuyer(source) }),
  );
  assert.equal(html.match(/<article/g)?.length, 15);
  source.properties.push(fixture.properties[1]);
  assert.throws(() => toBuyer(source), /Invalid collection scope/);
});
