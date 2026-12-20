use super::*;
const CATALOG: [(&str, u32); 5] = [
    ("Midnight Frequencies", 2499),
    ("Artificial Memories", 3499),
    ("Afterhours", 5000),
    ("Warehouse Sessions", 1999),
    ("Sampler", 1000),
];
const LABELS: [&str; 5] = [
    "Non-negative total",
    "Discount cap",
    "Free shipping",
    "Shipping fee",
    "Empty cart blocked",
];
pub fn metadata() -> Value {
    json!({"catalog":CATALOG,"labels":LABELS,"standard":{"cap":50,"threshold":5000,"fee":499},
 "original":[true,true,true,false,false,false],
 "faults":["Stack discounts without cap","Use pre-discount shipping","Exclude exact threshold","Round cap up","Allow empty checkout","Shift threshold by €1"]})
}
#[derive(Clone, Copy, Deserialize, Serialize)]
struct Cents(u32);
#[derive(Deserialize, Serialize)]
struct Percent(u8);
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct Pricing {
    cap: Percent,
    threshold: Cents,
    fee: Cents,
}
#[derive(Deserialize, Serialize)]
pub struct Candidate {
    contract: Pricing,
    bugs: [bool; 6],
}
#[derive(Serialize)]
struct Quote {
    gross: Cents,
    discount: Cents,
    net: Cents,
    shipping: Cents,
    total: Cents,
    allowed: bool,
}
impl Candidate {
    fn validate(&self) -> Result<()> {
        let c = &self.contract;
        if c.cap.0 > 100 || c.threshold.0 > 1000000 || c.fee.0 > 10000 {
            return Err("Unsupported settings".into());
        }
        Ok(())
    }
    // The private calculator receives only bounded carts and validated prices.
    fn calculate(&self, q: [u8; 5], m: u8) -> Quote {
        let gross: u32 = CATALOG
            .iter()
            .zip(q)
            .map(|((_, p), n)| p * u32::from(n))
            .sum();
        let c = &self.contract;
        let [uncapped, pre, exclusive, round, empty, shift] = self.bugs;
        let requested = gross * 30 * m.count_ones() / 100;
        let limit = (gross * u32::from(c.cap.0) + if round { 99 } else { 0 }) / 100;
        let discount = if uncapped {
            requested
        } else {
            requested.min(limit)
        };
        let net = gross - discount;
        let base = if pre { gross } else { net };
        let threshold = c.threshold.0 + if shift { 100 } else { 0 };
        let free = if exclusive {
            base > threshold
        } else {
            base >= threshold
        };
        let shipping = if free || gross == 0 { Cents(0) } else { c.fee };
        Quote {
            gross: Cents(gross),
            discount: Cents(discount),
            net: Cents(net),
            shipping,
            total: Cents(net + shipping.0),
            allowed: empty || gross > 0,
        }
    }
    pub fn quote(&self, q: [u8; 5], m: u8) -> Result<Value> {
        self.validate()?;
        if m > 3 || q.iter().any(|n| *n > 5) {
            return Err("Outside cart domain".into());
        }
        Ok(json!(self.calculate(q, m)))
    }
    pub fn verify(&self) -> Result<Value> {
        self.validate()?;
        let c = &self.contract;
        let targets = [0, 10000, c.threshold.0, 6000, 0];
        let mut results = LABELS.map(RuleResult::new);
        let mut count = 0;
        for mut i in 0..6u32.pow(5) {
            let q = std::array::from_fn(|_| {
                let n = i % 6;
                i /= 6;
                n as u8
            });
            for m in 0..4 {
                count += 1;
                let out = self.calculate(q, m);
                let g = out.gross.0;
                let n = g - out.discount.0;
                let checks = [
                    // Cents are unsigned. Also check the signed balance independently.
                    Some(
                        i64::from(out.total.0)
                            == i64::from(g) - i64::from(out.discount.0) + i64::from(out.shipping.0),
                    ),
                    Some(out.discount.0 * 100 <= g * u32::from(c.cap.0)),
                    (g > 0 && n >= c.threshold.0).then_some(out.shipping.0 == 0),
                    (g > 0 && n < c.threshold.0).then_some(out.shipping.0 == c.fee.0),
                    (g == 0).then_some(!out.allowed),
                ];
                for (j, r) in results.iter_mut().enumerate() {
                    r.record(
                        checks[j],
                        g.abs_diff(targets[j]).into(),
                        || json!({"q":q,"m":m,"out":out}),
                    );
                }
            }
        }
        Ok(
            json!({"contract":c,"bugs":self.bugs,"catalog":CATALOG,"count":count,"approved":approved(&results),"results":results}),
        )
    }
}
