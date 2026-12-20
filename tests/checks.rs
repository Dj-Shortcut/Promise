use promise_checkout::{duration, Candidate, Contract, Unit};
#[test]
fn rejects_bad_cart_and_invalid_percentage() {
    let c: Candidate = serde_json::from_str(include_str!("../candidate.json")).unwrap();
    assert!(c.quote([6; 5], 0).is_err());
    assert!(c.quote([0; 5], 4).is_err());
    let mut bad: serde_json::Value =
        serde_json::from_str(include_str!("../candidate.json")).unwrap();
    bad["contract"]["cap"] = 101.into();
    assert!(serde_json::from_value::<Candidate>(bad)
        .unwrap()
        .verify()
        .is_err());
}
#[test]
fn clip_boundaries() {
    assert_eq!(duration(3000).unwrap()["results"][0]["failures"], 120);
    assert_eq!(duration(3120).unwrap()["approved"], true);
    assert_eq!(duration(15001).unwrap()["results"][0]["status"], "UNKNOWN");
}
#[test]
fn payment_limits() {
    let c: Contract = serde_json::from_str(include_str!("../contracts/payment.json")).unwrap();
    assert!(c.check(Unit::Ms, |_| true).is_err());
    assert!(c.decisions(Unit::Cent, &[]).is_err());
    assert_eq!(
        c.check(Unit::Cent, |v| (250..=5000).contains(&v)).unwrap()["approved"],
        true
    );
}
