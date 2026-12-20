declare const wasmBase64: string;
const E = makeEngine(
  Uint8Array.from(atob(wasmBase64), (ch) => ch.charCodeAt(0)),
);
type Controls = {
  pay: HTMLButtonElement;
  save: HTMLButtonElement;
  edit: HTMLFormElement;
  cap: HTMLInputElement;
  threshold: HTMLInputElement;
  fee: HTMLInputElement;
};
function $<K extends string>(
  id: K,
): K extends keyof Controls ? Controls[K] : HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw Error("Missing element " + id);
  return el as K extends keyof Controls ? Controls[K] : HTMLElement;
}
const money = (x: number) => "€" + (x / 100).toFixed(2);
let c = { ...E.standard },
  b = E.original.slice(),
  q = [1, 0, 0, 0, 0],
  m = 0,
  r: Report | null = null,
  version = 1;
function cart() {
  $("items").innerHTML = E.catalog
    .map(
      ([name, price], i) =>
        `<div class="line"><div class="art" style="--c:${["#ff804d", "#b9acff", "#b3dc56", "#ffb7ce", "#79cbd5"][i]}"></div><div class="name"><b>${name}</b><br>${money(price)}</div><div class="qty"><button aria-label="Remove ${name}" onclick="change(${i},-1)">−</button>${q[i]}<button aria-label="Add ${name}" onclick="change(${i},1)">+</button></div></div>`,
    )
    .join("");
  $("coupons").innerHTML = ["WELCOME30", "VIP30"]
    .map(
      (s, i) =>
        `<label><input type="checkbox" ${m & (1 << i) ? "checked" : ""} onchange="m^=${1 << i};cart()">${s} · 30%</label>`,
    )
    .join("");
  const a = E.checkout(q, m, c, b);
  $("bill").innerHTML = ["Subtotal", "Discount", "Shipping", "Total"]
    .map(
      (s, i) =>
        `<div class="row"><span>${s}</span><b>${money([a.gross, -a.discount, a.shipping, a.total][i])}</b></div>`,
    )
    .join("");
  $("pay").disabled = !a.allowed;
  $("explain").textContent = "";
}
function change(i: number, d: number) {
  q[i] = Math.max(0, Math.min(5, q[i] + d));
  cart();
}
function replay(i: number) {
  const x = r?.results[i]?.example;
  if (!x) return;
  q = x.q.slice();
  m = x.m;
  cart();
  const a = x.out;
  $("explain").textContent = [
    "Total below zero.",
    "Discount is " +
      money(a.discount) +
      ". Maximum allowed: " +
      money(Math.floor((a.gross * c.cap) / 100)) +
      ".",
    "Shipping should be free at " + money(a.net) + ".",
    "Shipping should cost " +
      money(c.fee) +
      " at " +
      money(a.net) +
      " after discounts.",
    "Checkout is enabled with no items.",
  ][i];
  $("explain").scrollIntoView({ block: "center", behavior: "smooth" });
}
function draw(run: boolean) {
  cart();
  $("terms").textContent =
    "Contract v" +
    version +
    "   ·   " +
    c.cap +
    "% cap   /   Free from " +
    money(c.threshold) +
    "   /   Shipping " +
    money(c.fee);
  $("faults").innerHTML = E.faults
    .map(
      (s, i) =>
        `<label><input type="checkbox" ${b[i] ? "checked" : ""} onchange="b[${i}]=this.checked;draw(true)">${s}</label>`,
    )
    .join("");
  r = run ? E.verify(c, b) : null;
  $("save").disabled = !r;
  const passed = r ? r.results.filter((x) => x.status === "PASS").length : 0;
  $("report").innerHTML =
    `<h2 class="${!r ? "" : r.approved ? "PASS" : "FAIL"}">${!r ? "Awaiting verification" : r.approved ? "✓ Demo gate approved" : "× Demo gate blocked"}</h2><p>${r ? passed + "/5 passed across " + r.count.toLocaleString("en-US") + " carts and coupon sets" : "Run all 31,104 combinations locally."}</p><div class="bar"><div style="width:${passed * 20}%"></div></div>` +
    E.labels
      .map((s, i) => {
        const t = r?.results[i];
        return `<div class="line"><div>0${i + 1} &nbsp; ${s}<br><small class="${t?.status}">${t ? t.status + (t.failures ? " · " + t.failures + " failures" : t.applicable ? "" : " · no applicable carts") : "Unchecked"}</small></div>${t?.example ? '<button onclick="replay(' + i + ')">Replay →</button>' : ""}</div>`;
      })
      .join("") +
    "<br>";
}
$("pay").onclick = () =>
  ($("explain").textContent = "Simulated only. No order was placed.");
$("edit").onsubmit = (event) => {
  event.preventDefault();
  c = {
    cap: +$("cap").value,
    threshold: Math.round(+$("threshold").value * 100),
    fee: Math.round(+$("fee").value * 100),
  };
  version++;
  draw(true);
};
$("verify").onclick = () => draw(true);
$("fix").onclick = () => {
  b.fill(false);
  draw(true);
};
$("reset").onclick = () => {
  c = { ...E.standard };
  version = 1;
  $("edit").reset();
  b = E.original.slice();
  q = [1, 0, 0, 0, 0];
  m = 0;
  draw(false);
};
$("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }),
  );
  a.download = "verification.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
draw(false);
