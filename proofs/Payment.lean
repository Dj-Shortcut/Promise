import Std

-- Inclusive interval in "cent"
namespace Promise.Generated

-- payment.minimum
theorem rule0 :
    (∃ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ (250 ≤ x ∧ x ≤ 5000)) ∧
    (∀ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ (250 ≤ x ∧ x ≤ 5000) → x ≥ 250) := by
  constructor
  · exact ⟨250, by decide⟩
  · intro x h
    omega

#print axioms rule0

-- payment.maximum
theorem rule1 :
    (∃ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ (250 ≤ x ∧ x ≤ 5000)) ∧
    (∀ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ (250 ≤ x ∧ x ≤ 5000) → x ≤ 5000) := by
  constructor
  · exact ⟨250, by decide⟩
  · intro x h
    omega

#print axioms rule1

-- payment.include-minimum
theorem rule2 :
    (∃ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ ¬ (250 ≤ x ∧ x ≤ 5000)) ∧
    (∀ x : Nat, 0 ≤ x ∧ x ≤ 10000 ∧ ¬ (250 ≤ x ∧ x ≤ 5000) → x ≠ 250) := by
  constructor
  · exact ⟨0, by decide⟩
  · intro x h
    omega

#print axioms rule2

end Promise.Generated
