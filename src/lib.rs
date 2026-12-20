#![deny(unsafe_op_in_unsafe_fn)]
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
mod checkout;
mod decision;
pub use checkout::Candidate;
pub use decision::{duration, Contract, Unit};
pub type Result<T> = std::result::Result<T, String>;

#[derive(Serialize)]
struct RuleResult {
    label: String,
    applicable: u64,
    failures: u64,
    example: Option<Value>,
    #[serde(skip)]
    best: u64,
    status: &'static str,
}
impl RuleResult {
    fn new(label: &str) -> Self {
        Self {
            label: label.into(),
            applicable: 0,
            failures: 0,
            example: None,
            best: u64::MAX,
            status: "UNKNOWN",
        }
    }
    fn record(&mut self, verdict: Option<bool>, rank: u64, snapshot: impl FnOnce() -> Value) {
        let Some(ok) = verdict else { return };
        self.applicable += 1;
        if !ok {
            self.failures += 1;
            if self.example.is_none() || rank < self.best {
                self.best = rank;
                self.example = Some(snapshot());
            }
        }
        self.status = if self.failures > 0 { "FAIL" } else { "PASS" };
    }
}
fn approved(results: &[RuleResult]) -> bool {
    !results.is_empty() && results.iter().all(|r| r.status == "PASS")
}

#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
enum Request {
    Verify {
        candidate: Candidate,
    },
    Checkout {
        candidate: Candidate,
        q: [u8; 5],
        m: u8,
    },
    Validate {
        contract: Contract,
    },
    Decisions {
        contract: Contract,
        unit: Unit,
        answers: Vec<bool>,
    },
    Duration {
        minimum: u64,
    },
    Metadata,
}
pub fn dispatch(input: &[u8]) -> Result<Value> {
    let req: Request = serde_json::from_slice(input).map_err(|e| e.to_string())?;
    match req {
        Request::Verify { candidate } => candidate.verify(),
        Request::Checkout { candidate, q, m } => candidate.quote(q, m),
        Request::Validate { contract } => {
            contract.validate()?;
            Ok(json!(contract))
        }
        Request::Decisions {
            contract,
            unit,
            answers,
        } => contract.decisions(unit, &answers),
        Request::Duration { minimum } => duration(minimum),
        Request::Metadata => Ok(checkout::metadata()),
    }
}

// Single synchronous caller. The host writes into the reserved input region,
// then copies the output before the next request can resize either buffer.
#[cfg(target_arch = "wasm32")]
mod bridge {
    use std::cell::RefCell;
    thread_local! {
       static INPUT:RefCell<Vec<u8>>=const{RefCell::new(Vec::new())};
       static OUTPUT:RefCell<Vec<u8>>=const{RefCell::new(Vec::new())};
    }
    #[no_mangle]
    pub extern "C" fn reserve(len: usize) -> *mut u8 {
        INPUT.with_borrow_mut(|v| {
            v.resize(len, 0);
            v.as_mut_ptr()
        })
    }
    #[no_mangle]
    pub extern "C" fn execute() -> *const u8 {
        let result = INPUT.with_borrow(|v| super::dispatch(v));
        OUTPUT.with_borrow_mut(|v| {
            *v = serde_json::to_vec(&result).unwrap();
            v.as_ptr()
        })
    }
    #[no_mangle]
    pub extern "C" fn size() -> usize {
        OUTPUT.with_borrow(Vec::len)
    }
}
