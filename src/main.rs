use promise_checkout::{duration, Candidate};
use std::{env, fs, process::ExitCode};
fn run() -> Result<u8, Box<dyn std::error::Error>> {
    let mut args = env::args().skip(1);
    let file = args.next().unwrap_or_else(|| "candidate.json".into());
    let report = match file.as_str() {
        "duration" => duration(args.next().unwrap_or_else(|| "3000".into()).parse()?)?,
        "--help" => {
            println!("promise [candidate.json] [--html]\npromise duration [minimum-ms] [--html]");
            return Ok(0);
        }
        _ => serde_json::from_slice::<Candidate>(&fs::read(file)?)?.verify()?,
    };
    let json = serde_json::to_string_pretty(&report)?;
    let ok = report["approved"] == true;
    match args.collect::<Vec<_>>().as_slice() {
        [] => println!("{json}"),
        [flag] if flag == "--html" => println!(
            "<!doctype html><meta charset=utf-8><title>Promise</title><h1>{}</h1><pre>{}</pre>",
            if ok { "Approved" } else { "Blocked" },
            json.replace('&', "&amp;").replace('<', "&lt;")
        ),
        _ => return Err("Unsupported arguments".into()),
    }
    Ok(if ok { 0 } else { 1 })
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
