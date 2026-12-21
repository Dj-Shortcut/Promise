import Std

namespace Promise

def discount (gross coupons cap : Nat) :=
  min (gross * 30 * coupons / 100) (gross * cap / 100)

def shipping (gross net threshold fee : Nat) :=
  if net >= threshold ∨ gross = 0 then 0 else fee

def allowed (gross : Nat) : Bool := decide (gross > 0)

-- The repaired pricing model. All money is in integer cents.
theorem checkoutRules (g coupons cap threshold fee : Nat) (hc : cap ≤ 100) :
    let d := discount g coupons cap
    let n := g - d
    let s := shipping g n threshold fee
    (d ≤ g ∧ n + s + d = g + s) ∧
    d * 100 ≤ g * cap ∧
    (n ≥ threshold → s = 0) ∧
    (0 < g → n < threshold → s = fee) ∧
    (g = 0 → allowed g = false) := by
  have bound : discount g coupons cap * 100 ≤ g * cap :=
    Nat.le_trans (Nat.mul_le_mul_right 100 (Nat.min_le_right _ _))
      (Nat.div_mul_le_self _ _)
  have h := Nat.le_trans bound (Nat.mul_le_mul_left g hc)
  have safe : discount g coupons cap ≤ g := by omega
  dsimp only
  refine ⟨⟨safe, by omega⟩, bound, ?_, ?_, ?_⟩
  · intro hn
    simp [shipping, hn]
  · intro hg hn
    simp [shipping, Nat.not_le.mpr hn, Nat.ne_of_gt hg]
  · intro hg
    simp [allowed, hg]

-- Reject removal of the cap with a concrete two-coupon counterexample.
theorem uncappedFails : ¬ (10000 * 30 * 2 / 100 * 100 ≤ 10000 * 50) := by decide
end Promise

#print axioms Promise.checkoutRules
#print axioms Promise.uncappedFails

def main : IO Unit := do
  let input ← IO.getStdin
  repeat
    let line ← input.getLine
    if line.isEmpty then break
    let [g,k,c,t,f] := (line.trimAscii.toString.splitOn " ").filterMap String.toNat?
      | throw (IO.userError "bad vector")
    let d := Promise.discount g k c
    let n := g - d
    let s := Promise.shipping g n t f
    IO.println s!"{g} {d} {n} {s} {n+s} {Promise.allowed g}"
