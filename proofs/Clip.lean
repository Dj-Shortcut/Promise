import Std

-- Inclusive interval in "ms"
namespace Promise.Generated

-- clip.processing-minimum
theorem rule0 :
    (∃ x : Nat, 0 ≤ x ∧ x ≤ 15000 ∧ (3120 ≤ x ∧ x ≤ 15000)) ∧
    (∀ x : Nat, 0 ≤ x ∧ x ≤ 15000 ∧ (3120 ≤ x ∧ x ≤ 15000) → x ≥ 3120) := by
  constructor
  · exact ⟨3120, by decide⟩
  · intro x h
    omega

#print axioms rule0

end Promise.Generated
