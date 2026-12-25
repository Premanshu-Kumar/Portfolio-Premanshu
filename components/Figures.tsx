"use client";

import { useState } from "react";

function Astra() {
  const types = ["Eclipsing binary", "RR Lyrae", "Cepheid", "Solar-like", "Stable"];
  const m = [[20, 1, 0, 2, 0], [1, 31, 0, 0, 0], [0, 0, 30, 1, 4], [0, 1, 5, 11, 5], [0, 1, 4, 6, 19]];
  return (
    <figure>
      <div className="scroll-x">
        <table className="matrix">
          <caption>What the model said, for each of the 142 test stars</caption>
          <thead><tr><th scope="col">Really was</th>{types.map((t) => <th scope="col" key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {m.map((row, i) => (
              <tr key={types[i]}>
                <th scope="row">{types[i]}</th>
                {row.map((v, j) => (
                  <td key={j} className={i === j ? "right" : "wrong"} style={{ "--v": v / 31 } as React.CSSProperties}>{v || ""}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>The main confusion is between Cepheid, solar-like and stable stars, which all have slow or faint changes.</figcaption>
    </figure>
  );
}

function Airlytics() {
  const rows: [string, number][] = [["Random forest", 640], ["Decision tree", 768], ["Gradient boosting", 825], ["XGBoost", 842], ["Linear regression", 1514]];
  return (
    <figure>
      <h3>Average error by model, lower is better</h3>
      <dl className="bars">
        {rows.map(([n, v], i) => (
          <div key={n} className={i ? "" : "best"}>
            <dt>{n}</dt>
            <dd><i style={{ width: `${(v / 1514) * 100}%` }} /><span>{v.toLocaleString("en-US")}</span></dd>
          </div>
        ))}
      </dl>
      <figcaption>Measured in fare units on 2,093 flights the models had never seen.</figcaption>
    </figure>
  );
}

function Oncopath() {
  const cells: [number, string, string][] = [[114, "Cancer, caught", ""], [41, "Cancer, missed", "bad"], [30, "False alarm", ""], [125, "Normal, cleared", ""]];
  return (
    <figure>
      <h3>All 310 test slices</h3>
      <dl className="quad">
        {cells.map(([n, l, k]) => <div key={l} className={k}><dt>{l}</dt><dd>{n}</dd></div>)}
      </dl>
      <figcaption>41 cancerous slices the model called normal. This is the error that matters most.</figcaption>
    </figure>
  );
}

function Arbiter() {
  const steps = [
    ["Plan", "Jev, or built-in rules, picks SQL or Python and a chart"],
    ["Write code", "A local model writes the SQL or Python"],
    ["Run", "It runs with no file access, after a safety check and with a time limit"],
    ["Judge", "The result is accepted, retried, sent to the other method or rejected"],
    ["Report", "A summary with a number that isn’t in the result is replaced"],
  ];
  return (
    <figure>
      <h3>What happens to “Which product category earned the most in 2024?”</h3>
      <ol className="chain">{steps.map(([a, b]) => <li key={a}><strong>{a}</strong><span>{b}</span></li>)}</ol>
      <figcaption>A failure at the judging step goes back to “Write code” with the error attached.</figcaption>
    </figure>
  );
}

const rules: [string, "block" | "ask" | "allow"][] = [
  ["Customer opted out", "block"],
  ["Invoice is disputed", "block"],
  ["Payment already retried 3 times", "block"],
  ["Customer already contacted 3 times", "block"],
  ["More than ₹50,000", "ask"],
  ["Critical account, more than ₹25,000", "ask"],
  ["Discount or escalation", "ask"],
  ["More than ₹10,000, using set templates", "allow"],
  ["₹10,000 or less", "allow"],
];
const verdicts = { block: "Blocked", ask: "A person has to approve this", allow: "The agent can go ahead" };

function Revenue() {
  const [action, setAction] = useState("email");
  const [amount, setAmount] = useState(84500);
  const [tries, setTries] = useState(0);
  const [flags, setFlags] = useState({ out: false, disputed: false, critical: false });
  const contact = action === "email" || action === "whatsapp";
  const hits = [
    flags.out, flags.disputed, action === "retry" && tries >= 3, contact && tries >= 3,
    amount > 50000, flags.critical && amount > 25000, action === "discount", amount > 10000, true,
  ];
  const hit = hits.indexOf(true);
  const verdict = rules[hit][1];
  const flag = (k: keyof typeof flags, label: string) => (
    <label className="check"><input type="checkbox" checked={flags[k]} onChange={(e) => setFlags({ ...flags, [k]: e.target.checked })} />{label}</label>
  );
  return (
    <figure>
      <h3>Try the rules the agent has to obey</h3>
      <div className="rules">
        <div className="rules-form">
          <label>What the agent wants to do
            <select value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="email">Send an email</option>
              <option value="whatsapp">Send a WhatsApp</option>
              <option value="retry">Retry the payment</option>
              <option value="discount">Offer a discount</option>
            </select>
          </label>
          <label>Amount owed: ₹{amount.toLocaleString("en-IN")}
            <input type="range" min={500} max={100000} step={500} value={amount} onChange={(e) => setAmount(+e.target.value)} />
          </label>
          <label>{contact ? "Messages" : "Attempts"} so far: {tries}
            <input type="range" min={0} max={3} value={tries} onChange={(e) => setTries(+e.target.value)} />
          </label>
          {flag("out", "Customer opted out")}{flag("disputed", "Invoice disputed")}{flag("critical", "Critical account")}
        </div>
        <div>
          <p className={`verdict ${verdict}`} aria-live="polite">{verdicts[verdict]}</p>
          <ol className="rule-list">
            {rules.map(([r, v], i) => <li key={r} data-hit={i === hit}><span>{r}</span><b>{v}</b></li>)}
          </ol>
        </div>
      </div>
      <figcaption>Rules are checked from the top. The first one that fits decides.</figcaption>
    </figure>
  );
}

function Cognexa() {
  const [len, setLen] = useState(4200);
  const count = Math.max(1, Math.ceil((len - 200) / 800));
  return (
    <figure>
      <h3>How a document is cut into passages</h3>
      <label className="solo">Document length: {len.toLocaleString("en-US")} characters
        <input type="range" min={600} max={8000} step={100} value={len} onChange={(e) => setLen(+e.target.value)} />
      </label>
      <div className="passages" role="img" aria-label={`${count} overlapping passages`}>
        {Array.from({ length: count }, (_, i) => {
          const start = i * 800;
          return <i key={i} style={{ left: `${(start / len) * 100}%`, width: `${(Math.min(1000, len - start) / len) * 100}%`, top: i % 2 ? "50%" : 0 }} />;
        })}
      </div>
      <figcaption>{count === 1 ? "One passage" : `${count} passages`} of up to 1,000 characters, each repeating the last 200 of the one before it.</figcaption>
    </figure>
  );
}

const figures: Record<string, () => React.ReactNode> = {
  astra: Astra, airlytics: Airlytics, oncopath: Oncopath, arbiter: Arbiter, "revenue-recovery": Revenue, cognexa: Cognexa,
};
export default function Figure({ slug }: { slug: string }) {
  const F = figures[slug];
  return <F />;
}
