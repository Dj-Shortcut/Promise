use promise_checkout::{duration, Candidate, Contract, Unit};
use serde_json::{json, Value};
use std::{env, fs, process::ExitCode};
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

const HELP: &str = "promise [candidate.json] [--html]
promise demo [--html]
promise duration [minimum-ms] [--html]
promise diff BASELINE CANDIDATE
promise lean CONTRACT UNIT LOW HIGH
promise replay duration MINIMUM
promise replay checkout RULE CAP THRESHOLD FEE MASK

0 pass, unchanged or generated source, 1 violation or review needed, 2 invalid invocation, 3 uncovered rule.
Run Lean separately to check generated source.";

fn checkout(mut report: Value) -> Value {
    let c = &report["contract"];
    let cap = c["cap"].as_u64().unwrap();
    let threshold = &c["threshold"];
    let fee = &c["fee"];
    let mask = report["bugs"]
        .as_array()
        .unwrap()
        .iter()
        .enumerate()
        .fold(0u8, |bits, (i, x)| bits | (u8::from(x == true) << i));
    let args = format!("{cap} {threshold} {fee} {mask}");
    let fee = fee.to_string();
    for (i, r) in report["results"]
        .as_array_mut()
        .unwrap()
        .iter_mut()
        .enumerate()
    {
        if r["status"] != "FAIL" {
            continue;
        }
        let a = &r["example"]["out"];
        let (expected, observed) = match i {
            0 => ("Balanced total in cents".into(), a["total"].clone()),
            1 => (
                format!(
                    "Discount at most {} cents",
                    a["gross"].as_u64().unwrap() * cap / 100
                ),
                a["discount"].clone(),
            ),
            2 => ("Shipping 0 cents".into(), a["shipping"].clone()),
            3 => (format!("Shipping {fee} cents"), a["shipping"].clone()),
            _ => ("Checkout blocked".into(), a["allowed"].clone()),
        };
        r["evidence"] = json!({"expected":expected,"observed":observed,"unit":if i==4{"boolean"}else{"cent"},
          "input":"q lists quantities in catalog order. m is the coupon mask (1 WELCOME30, 2 VIP30, 3 both).",
          "replay":format!("promise replay checkout {} {args}",i+1)});
    }
    report
}
fn clips(min: u64) -> Result<Value> {
    let mut report = duration(min)?;
    let rule = &mut report["results"][0];
    if rule["status"] == "FAIL" {
        let x = &rule["example"];
        rule["evidence"] = json!({"expected":format!("Only select clips of at least {} ms",x["processingMin"]),
            "observed":format!("Selected {} ms, short by {} ms",x["ms"],x["shortBy"]),
            "unit":"ms","replay":format!("promise replay duration {min}")});
    }
    Ok(report)
}
fn replay(id: usize, cap: u8, threshold: u32, fee: u32, mask: u8) -> Result<Value> {
    if !(1..=5).contains(&id) || mask >= 64 {
        return Err("Invalid rule or mask".into());
    }
    let bugs = std::array::from_fn::<_, 6, _>(|i| mask & (1 << i) != 0);
    let case: Candidate = serde_json::from_value(
        json!({"contract":{"cap":cap,"threshold":threshold,"fee":fee},"bugs":bugs}),
    )?;
    let mut report = checkout(case.verify()?);
    if report["results"][id - 1]["status"] != "FAIL" {
        return Err("Failure did not reproduce".into());
    }
    report["results"] = json!([report["results"][id - 1]]);
    Ok(report)
}
fn run() -> Result<u8> {
    let args: Vec<_> = env::args().skip(1).collect();
    let mut words: Vec<_> = args.iter().map(String::as_str).collect();
    let html = words.last() == Some(&"--html");
    if html {
        words.pop();
    }
    let report = match words.as_slice() {
        ["--help"] => {
            println!("{HELP}");
            return Ok(0);
        }
        ["diff", baseline, candidate] if !html => {
            let old: Contract = serde_json::from_slice(&fs::read(baseline)?)?;
            let new: Contract = serde_json::from_slice(&fs::read(candidate)?)?;
            let diff = old.diff(&new)?;
            println!("{}", serde_json::to_string_pretty(&diff)?);
            return Ok(u8::from(diff["reviewRequired"] == true));
        }
        ["lean", file, unit, low, high] if !html => {
            let c: Contract = serde_json::from_slice(&fs::read(file)?)?;
            let u: Unit = serde_json::from_value(json!(unit))?;
            print!("{}", c.lean(u, low.parse()?, high.parse()?)?);
            return Ok(0);
        }
        ["duration"] => clips(3000)?,
        ["duration", min] => clips(min.parse()?)?,
        ["replay", "duration", min] => {
            let r = clips(min.parse()?)?;
            if r["results"][0]["status"] != "FAIL" {
                return Err("Failure did not reproduce".into());
            }
            r
        }
        ["replay", "checkout", id, cap, t, f, m] => replay(
            id.parse()?,
            cap.parse()?,
            t.parse()?,
            f.parse()?,
            m.parse()?,
        )?,
        ["demo"] => {
            checkout(serde_json::from_str::<Candidate>(include_str!("../broken.json"))?.verify()?)
        }
        [] | [_] => checkout(
            serde_json::from_slice::<Candidate>(&fs::read(
                words.first().unwrap_or(&"candidate.json"),
            )?)?
            .verify()?,
        ),
        _ => return Err(HELP.into()),
    };
    let json = serde_json::to_string_pretty(&report)?;
    let ok = report["approved"] == true;
    if html {
        println!(
            "<!doctype html><meta charset=utf-8><title>Promise</title><h1>{}</h1><pre>{}</pre>",
            if ok { "Approved" } else { "Blocked" },
            json.replace('&', "&amp;").replace('<', "&lt;")
        );
    } else {
        println!("{json}")
    }
    Ok(if ok {
        0
    } else if report["results"]
        .as_array()
        .unwrap()
        .iter()
        .any(|r| r["status"] == "FAIL")
    {
        1
    } else {
        3
    })
}
fn main() -> ExitCode {
    match run() {
        Ok(n) => n.into(),
        Err(e) => {
            eprintln!("{e}");
            2.into()
        }
    }
}
