use super::*;
use std::collections::HashSet;
const SAFE: u64 = 9007199254740991;
#[derive(Clone, Copy, PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Unit {
    Ms,
    Cent,
    Count,
}
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Domain {
    unit: Unit,
    min: u64,
    max: u64,
}
#[derive(PartialEq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
enum Decision {
    Accepted,
    Rejected,
}
#[derive(Deserialize, Serialize)]
enum Op {
    #[serde(rename = ">=")]
    Ge,
    #[serde(rename = ">")]
    Gt,
    #[serde(rename = "<=")]
    Le,
    #[serde(rename = "<")]
    Lt,
    #[serde(rename = "==")]
    Eq,
    #[serde(rename = "!=")]
    Ne,
}
impl Op {
    fn test(&self, x: u64, y: u64) -> bool {
        match self {
            Self::Ge => x >= y,
            Self::Gt => x > y,
            Self::Le => x <= y,
            Self::Lt => x < y,
            Self::Eq => x == y,
            Self::Ne => x != y,
        }
    }
}
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Rule {
    id: String,
    when: Decision,
    op: Op,
    value: u64,
}
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Contract {
    version: u32,
    domain: Domain,
    rules: Vec<Rule>,
}
impl Contract {
    pub fn validate(&self) -> Result<()> {
        if self.version != 1 {
            return Err("Unsupported contract version".into());
        }
        let d = &self.domain;
        if d.min > d.max
            || d.max > SAFE
            || d.max - d.min >= 1000000
            || self.rules.is_empty()
            || self.rules.len() > 64
            || (d.max - d.min + 1) * self.rules.len() as u64 > 2000000
        {
            return Err("Invalid domain or rule count".into());
        }
        let mut ids = HashSet::new();
        for r in &self.rules {
            if r.value > SAFE
                || r.id.len() > 64
                || !r.id.starts_with(|c: char| c.is_ascii_lowercase())
                || !r
                    .id
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b"._-".contains(&b))
                || !ids.insert(&r.id)
            {
                return Err("Invalid or duplicate rule".into());
            }
        }
        Ok(())
    }
    // Each bit denotes one locally permitted outcome. A zero mask is a contradiction.
    fn permitted(&self, x: u64) -> u8 {
        let mut mask = 3;
        for rule in &self.rules {
            if !rule.op.test(x, rule.value) {
                mask &= match rule.when {
                    Decision::Accepted => 2,
                    Decision::Rejected => 1,
                };
            }
        }
        mask
    }

    pub fn diff(&self, next: &Self) -> Result<Value> {
        self.validate()?;
        next.validate()?;
        let d = &self.domain;
        if d.unit != next.domain.unit || d.min != next.domain.min || d.max != next.domain.max {
            return Err("Domain or unit changed. Review the scope separately".into());
        }
        let describe = |mask| match mask {
            1 => "must_accept",
            2 => "must_reject",
            _ => "either",
        };
        let mut ranges = Vec::new();
        let mut changed = 0;
        let mut start = d.min;
        let mut last = (0, 0);
        let mut flush = |(before, after), first, end| {
            if before != after {
                changed += end - first;
                ranges.push(json!({"first":first,"last":end-1,
                    "before":describe(before),"after":describe(after)}));
            }
        };
        let mut possible = (0, 0);
        for x in d.min..=d.max {
            let pair = (self.permitted(x), next.permitted(x));
            if pair.0 == 0 || pair.1 == 0 {
                let side = if pair.0 == 0 { "baseline" } else { "candidate" };
                return Err(format!("No decision permitted in {side} at {x}"));
            }
            possible.0 |= pair.0;
            possible.1 |= pair.1;
            if pair != last {
                flush(last, start, x);
                start = x;
                last = pair;
            }
        }
        flush(last, start, d.max + 1);
        // The verifier also requires each referenced branch to be exercised.
        let coverage = |contract: &Self, outcomes: u8, side: &str| -> Result<Value> {
            let accepted = contract.rules.iter().any(|r| r.when == Decision::Accepted);
            let rejected = contract.rules.iter().any(|r| r.when == Decision::Rejected);
            if (accepted && outcomes & 1 == 0)
                || (rejected && outcomes & 2 == 0)
                || (accepted && rejected && d.min == d.max)
            {
                return Err(format!("Impossible branch coverage in {side}"));
            }
            Ok(json!({"accepted":accepted,"rejected":rejected}))
        };
        let before = coverage(self, possible.0, "baseline")?;
        let after = coverage(next, possible.1, "candidate")?;
        Ok(json!({"domain":d,"changedInputs":changed,"ranges":ranges,
            "requiredCoverage":{"before":before,"after":after},
            "reviewRequired":changed != 0 || before != after}))
    }

    pub fn decisions(&self, unit: Unit, answers: &[bool]) -> Result<Value> {
        self.validate()?;
        if answers.len() as u64 != self.domain.max - self.domain.min + 1 {
            return Err("Incomplete decision vector".into());
        }
        self.check(unit, |x| answers[(x - self.domain.min) as usize])
    }
    pub fn check(&self, unit: Unit, accept: impl Fn(u64) -> bool) -> Result<Value> {
        self.validate()?;
        let d = &self.domain;
        if unit != d.unit {
            return Err("Adapter unit mismatch".into());
        }
        let mut results: Vec<_> = self.rules.iter().map(|r| RuleResult::new(&r.id)).collect();
        for x in d.min..=d.max {
            let decision = if accept(x) {
                Decision::Accepted
            } else {
                Decision::Rejected
            };
            for (rule, r) in self.rules.iter().zip(&mut results) {
                let verdict = (decision == rule.when).then(|| rule.op.test(x, rule.value));
                r.record(verdict,0,||json!({"input":x,"unit":unit,"decision":decision,"op":rule.op,"value":rule.value}));
            }
        }
        Ok(
            json!({"contract":self,"method":"finite","count":d.max-d.min+1,"approved":approved(&results),"results":results}),
        )
    }
}
struct Milliseconds(u64);
pub fn duration(minimum: u64) -> Result<Value> {
    if minimum > SAFE {
        return Err("Invalid milliseconds".into());
    }
    let min = Milliseconds(minimum);
    let c: Contract =
        serde_json::from_str(include_str!("../contracts/clip.json")).map_err(|e| e.to_string())?;
    let mut report = c.check(Unit::Ms, |ms| ms >= min.0)?;
    let limit = c.rules[0].value;
    let r = &mut report["results"][0];
    r["label"] = json!("Every selected clip meets the processing minimum");
    if let Some(ms) = r["example"]["input"].as_u64() {
        r["example"] =
            json!({"ms":ms,"selectionMin":minimum,"processingMin":limit,"shortBy":limit-ms});
    }
    Ok(
        json!({"domain":{"unit":"ms","step":1,"min":c.domain.min,"max":c.domain.max},"selectionMin":minimum,"processingMin":limit,"count":report["count"],"results":report["results"],"approved":report["approved"]}),
    )
}

// Generate obligations for a closed, inclusive interval adapter only.
// User strings never become identifiers, tactics or executable terms.
impl Contract {
    pub fn lean(&self, unit: Unit, low: u64, high: u64) -> Result<String> {
        self.validate()?;
        if low > high || high > SAFE || unit != self.domain.unit {
            return Err("Invalid interval or mismatched unit".into());
        }
        let Domain { min, max, .. } = self.domain;
        let mut source = format!(
            "import Std\n\n-- Inclusive interval in {}\nnamespace Promise.Generated\n\n",
            json!(unit)
        );
        for (i, r) in self.rules.iter().enumerate() {
            let op = match r.op {
                Op::Ge => "≥",
                Op::Gt => ">",
                Op::Le => "≤",
                Op::Lt => "<",
                Op::Eq => "=",
                Op::Ne => "≠",
            };
            let accepted = format!("({low} ≤ x ∧ x ≤ {high})");
            let condition = match r.when {
                Decision::Accepted => accepted,
                Decision::Rejected => format!("¬ {accepted}"),
            };
            let premise = format!("{min} ≤ x ∧ x ≤ {max} ∧ {condition}");
            // An unexercised branch must never pass by vacuous implication.
            source.push_str(&format!("-- {}\ntheorem rule{i} :\n    (∃ x : Nat, {premise}) ∧\n    (∀ x : Nat, {premise} → x {op} {}) := by\n  constructor\n  · ",r.id,r.value));
            let witness = match r.when {
                Decision::Accepted => min.max(low),
                Decision::Rejected if min >= low && min <= high => max,
                Decision::Rejected => min,
            };
            source.push_str(&format!("exact ⟨{witness}, by decide⟩\n  · intro x h\n    omega\n\n#print axioms rule{i}\n\n"));
        }
        source.push_str("end Promise.Generated\n");
        Ok(source)
    }
}
