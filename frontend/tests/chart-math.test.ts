// © 2026 Shaik Mudwar Masood — COMMONGROUND
// Run: npm test   (= node --test --experimental-strip-types "tests/**/*.test.ts")
import test from "node:test";
import assert from "node:assert/strict";
import { areaGeometry, barPercents, cleanSeries, safeSvgId } from "../src/lib/chart-math.ts";

const allFinite = (s: string) => !/NaN|Infinity|undefined/.test(s);

test("empty / invalid input → empty state, no geometry", () => {
  for (const bad of [[], undefined, null, "x", {}, [NaN], [Infinity, -Infinity], [null, "a"]]) {
    const g = areaGeometry(bad, 400, 140);
    assert.equal(g.state, "empty"); assert.equal(g.line, ""); assert.equal(g.area, "");
  }
});

test("single value draws a finite flat segment (no divide by zero)", () => {
  const g = areaGeometry([5], 400, 140);
  assert.equal(g.points.length, 2);
  assert.ok(allFinite(g.line) && allFinite(g.area));
  assert.equal(g.points[0].y, g.points[1].y);
});

test("all-zero data is 'flat'; constant positive data still draws against the zero baseline; both finite", () => {
  const z = areaGeometry([0, 0, 0], 400, 140);
  assert.equal(z.state, "flat"); assert.ok(allFinite(z.line) && allFinite(z.area));
  const c = areaGeometry([3, 3, 3], 400, 140);
  assert.equal(c.state, "ok"); assert.ok(allFinite(c.line) && allFinite(c.area));
});

test("normal data: monotone x, y inside the viewBox", () => {
  const g = areaGeometry([12, 18, 22, 30, 41], 400, 140);
  assert.equal(g.state, "ok");
  for (let i = 1; i < g.points.length; i++) assert.ok(g.points[i].x > g.points[i - 1].x);
  for (const p of g.points) assert.ok(p.y >= 0 && p.y <= 140 && p.x >= 0 && p.x <= 400);
  assert.ok(g.points[4].y < g.points[0].y); // larger value is higher up (smaller y)
});

test("negative values are supported and stay in range", () => {
  const g = areaGeometry([-5, 0, 10, -2], 400, 140);
  assert.equal(g.state, "ok"); assert.ok(allFinite(g.line));
  for (const p of g.points) assert.ok(p.y >= 0 && p.y <= 140);
});

test("junk mixed into data is dropped, rest still drawn", () => {
  const g = areaGeometry([1, NaN, 2, Infinity, 3], 400, 140);
  assert.deepEqual(cleanSeries([1, NaN, 2, Infinity, 3]), [1, 2, 3]);
  assert.equal(g.points.length, 3); assert.ok(allFinite(g.line));
});

test("bad dimensions fall back to defaults", () => {
  const g = areaGeometry([1, 2, 3], 0, NaN);
  assert.ok(allFinite(g.line) && g.state === "ok");
});

test("svg ids are url()-safe and bars are bounded", () => {
  assert.equal(safeSvgId(":r1a:"), "g-r1a");
  assert.deepEqual(barPercents([0, 0]), [0, 0]);
  assert.deepEqual(barPercents([5, 10, NaN, -3]), [50, 100, 0, 0]);
  assert.deepEqual(barPercents(undefined), []);
});
