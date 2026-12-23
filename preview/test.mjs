import { JSDOM, VirtualConsole } from "jsdom";
import fs from "node:fs";
import assert from "node:assert/strict";
const vc = new VirtualConsole();
const errors = [];
vc.on("jsdomError", (e) => {
  errors.push(e);
  console.log(e.message.slice(0, 160));
});
const dom = new JSDOM(fs.readFileSync("application/Smart-Stay-Demo.html", "utf8"), {
  url: "file:///Smart-Stay-Demo.html",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.Response = Response;
    w.TextEncoder = TextEncoder;
    w.TextDecoder = TextDecoder;
    w.HTMLElement.prototype.scrollTo =
      w.HTMLElement.prototype.scrollIntoView =
      w.scrollTo =
        () => {};
    w.confirm = () => true;
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  },
});
const d = dom.window.document;
const wait = () => new Promise((r) => setTimeout(r, 160));
const click = async (label, selector = "button") => {
  const el = [...d.querySelectorAll(selector)].find((e) =>
    e.textContent.includes(label),
  );
  assert.ok(
    el && !el.disabled,
    "Missing " +
      label +
      " " +
      d.querySelector("dialog")?.textContent.slice(-280),
  );
  el.click();
  await wait();
};
try {
  await wait();
  await wait();
  console.log(d.body.textContent.slice(0, 140));
  assert.ok(d.querySelectorAll(".card").length);
  assert.ok([...d.images].every((x) => x.src.startsWith("data:image/")));
  await click("Plan my trip");
  await click("Lagos · 3 nights");
  await click("Smart Stay Lagos", ".matchRow");
  await click("Continue to checkout");
  await click("Simulate payment");
  assert.match(d.querySelector("dialog").textContent, /Booking confirmed/);
  await click("View my trips");
  await click("View receipt");
  assert.ok(d.querySelector("#receipt svg"));
  await click("", ".close");
  await click("Admin dashboard");
  await click("Reservations", "dialog button");
  assert.match(d.querySelector("dialog").textContent, /guest@example.invalid/);
  await click("", ".close");
  await click("Cancel reservation", "main button");
  assert.match(d.querySelector("main").textContent, /Cancelled/);
  assert.equal(errors.length, 0);
  console.log(
    "PASS: embedded images, planner to checkout, receipt, admin, cancellation",
  );
} finally {
  dom.window.close();
}
