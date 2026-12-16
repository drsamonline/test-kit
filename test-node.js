/* test-kit's own suite: the runner, the smoke test, the PNG decode, the render
 * check and the failed-save check — each against a fixture that is deliberately
 * right or deliberately wrong.
 *
 *   node test-node.js
 *
 * jsdom and chromium are test-only tools here; the kit itself has no dependencies.
 */
"use strict";
var path = require("path"), fs = require("fs"), os = require("os"), zlib = require("zlib");
var T = require(path.join(__dirname, "test-kit.js"));
var t = T.create({ name: "test-kit" });
var FIX = path.join(__dirname, "tests", "fixtures");

/* ---------- runner ---------- */

t.ok("ok() counts a truthy condition", t.ok("inner ok", true));
t.eq("eq() compares deeply", { a: [1, 2] }, { a: [1, 2] });
t.eq("eq() reports a mismatch", t.eq("inner eq", 1, 1), true);
t.throws("throws() catches", function () { throw new Error("boom"); }, "boom");
var picky = T.create({ quiet: true });
picky.throws("inner", function () { throw new Error("nope"); }, "boom");
t.eq("throws() records a wrong message as a failure", picky.summary().fail, 1);
t.near("near() compares floats", 0.1 + 0.2, 0.3, 1e-12);
var silent = T.create({ quiet: true });
silent.ok("a", true); silent.ok("b", false);
t.eq("summary counts passes and failures", silent.summary(), { name: "tests", pass: 1, fail: 1, failures: [{ name: "b", detail: "" }] });

/* ---------- smoke ---------- */

var good = T.smoke({ root: FIX, pages: ["good/index.html"] });
t.ok("smoke passes a page whose references resolve", good.ok, JSON.stringify(good.failures));
t.eq("smoke counts the local references it checked", good.checked, 2);

var broken = T.smoke({ root: FIX, pages: ["broken/index.html"] });
t.ok("smoke fails a page with a missing stylesheet", !broken.ok);
t.ok("smoke names the missing file", broken.failures.some(function (f) { return f.ref === "./nope.css"; }));
t.ok("smoke fails a resource loaded off-origin", broken.failures.some(function (f) { return /off-origin/.test(f.reason); }));

var missing = T.smoke({ root: FIX, pages: ["nowhere/index.html"] });
t.ok("smoke fails a page that is not there", !missing.ok && missing.failures[0].reason === "missing page");

t.eq("refs() reads both attributes", T.refs('<img src="a.png"><a href="b.html">b</a>').map(function (r) { return r.attr + ":" + r.ref; }), ["src:a.png", "href:b.html"]);

/* ---------- PNG decode: a real encoder in the test, so the decoder is proved ---------- */

function crc32(buf) {
  var table = crc32.table;
  if (!table) {
    table = crc32.table = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  var crc = 0xffffffff;
  for (var i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  var len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  var body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  var crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
/* pixel(x,y) -> [r,g,b]; 8-bit RGB, filter 0 on every scanline. */
function png(width, height, pixel) {
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  var raw = Buffer.alloc((width * 3 + 1) * height);
  var at = 0;
  for (var y = 0; y < height; y++) {
    raw[at++] = 0;
    for (var x = 0; x < width; x++) {
      var p = pixel(x, y);
      raw[at++] = p[0]; raw[at++] = p[1]; raw[at++] = p[2];
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))
  ]);
}

var flat = T.png.decode(png(20, 10, function () { return [247, 242, 233]; }));
t.eq("decode reads the header", [flat.width, flat.height, flat.channels], [20, 10, 3]);
t.eq("decode recovers the first pixel", [flat.data[0], flat.data[1], flat.data[2]], [247, 242, 233]);
var flatStats = T.png.stats(flat, 1);
t.eq("a flat image is one colour", flatStats.colours, 1);
t.eq("a flat image has no ink", flatStats.ink, 0);

var stripes = T.png.decode(png(20, 10, function (x) { return x % 2 ? [20, 17, 14] : [247, 242, 233]; }));
var stripeStats = T.png.stats(stripes, 1);
t.eq("a striped image is two colours", stripeStats.colours, 2);
t.eq("a striped image is half ink", stripeStats.ink, 0.5);

t.throws("decode rejects a file that is not a PNG", function () { T.png.decode(Buffer.from("not a png")); }, "not a PNG");

/* ---------- render ---------- */

var drawn = T.render({ root: FIX, page: "drawn/index.html" });
t.ok("render passes a page that draws", drawn.ok, JSON.stringify(drawn));
t.ok("render reports the colours it counted", drawn.colours > 8, drawn.colours);

var blank = T.render({ root: FIX, page: "blank/index.html" });
t.ok("render fails a page that is one flat colour", !blank.ok);
t.ok("render says why", /blank page/.test(blank.reason), blank.reason);

var nowhere = T.render({ root: FIX, page: "nowhere.html" });
t.ok("render fails a page that is not there", !nowhere.ok && nowhere.reason === "no nowhere.html");

/* ---------- failedSave ---------- */

var save = T.failedSave({ root: FIX, page: "save/index.html" });
t.ok("failedSave found the buttons that write", save.saving >= 2, JSON.stringify(save.saving));
t.ok("failedSave fails a handler that reports success after a throw", !save.ok, JSON.stringify(save.failures));
t.ok("failedSave names the bug it found", save.failures.some(function (f) { return /reports success/.test(f.reason); }), JSON.stringify(save.failures));
t.ok("failedSave does not blame the honest handler", !save.failures.some(function (f) { return /honest/.test(f.label); }), JSON.stringify(save.failures));

var noSave = T.failedSave({ root: FIX, page: "good/index.html" });
t.ok("failedSave passes a page with nothing to save", noSave.ok && noSave.checked === 0, noSave.reason);

var absent = T.failedSave({ root: FIX, page: "nowhere/index.html" });
t.ok("failedSave fails a page that is not there", !absent.ok && /^no /.test(absent.reason));

/* the rule itself, without a DOM */
t.eq("verdict accepts a failure word", T.verdict("NOT SAVED — storage is full").ok, true);
t.eq("verdict rejects success with no failure word", T.verdict("Saved").ok, false);
t.ok("verdict says the success word it found", /saved/i.test(T.verdict("Saved").reason), T.verdict("Saved").reason);
t.eq("verdict prefers the failure word when both appear", T.verdict("Could not save; nothing was saved").ok, true);
t.eq("verdict honours custom words", T.verdict("nothing kept", { failWords: ["nothing kept"] }).ok, true);

/* ---------- the module's own shape ---------- */

t.eq("version is 1.0.0", T.version, "1.0.0");
["create", "smoke", "render", "failedSave", "verdict", "refs"].forEach(function (fn) {
  t.ok("exports " + fn + "()", typeof T[fn] === "function");
});

process.exit(t.done());
