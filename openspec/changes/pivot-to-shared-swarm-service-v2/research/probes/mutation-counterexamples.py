import json

import z3


def verdict(*constraints):
    solver = z3.Solver()
    solver.set(timeout=1000)
    solver.add(*constraints)
    return str(solver.check())


days = z3.Int("days")
observations = {
    "z3_version": z3.get_version_string(),
    "valid_boundary_and_weaker_mutant": verdict(days <= 30, days <= 31),
    "wrong_boundary_and_own_negation": verdict(days <= 300, days > 300),
    "inconsistent_base_and_arbitrary_mutant": verdict(days < 0, days > 0, days == 99),
    "underconstrained_candidate_and_source_violation": verdict(days > 0, days > 30),
    "correct_boundary_and_source_violation": verdict(days <= 30, days > 30),
}
assert observations["valid_boundary_and_weaker_mutant"] == "sat"
assert observations["wrong_boundary_and_own_negation"] == "unsat"
assert observations["inconsistent_base_and_arbitrary_mutant"] == "unsat"
assert observations["underconstrained_candidate_and_source_violation"] == "sat"
assert observations["correct_boundary_and_source_violation"] == "unsat"

solver = z3.Solver()
solver.add(days <= 30)
duplicated = "(declare-const days Int)\n" + solver.to_smt2()
try:
    z3.parse_smt2_string(duplicated)
except z3.Z3Exception:
    observations["prepended_duplicate_declaration"] = "parser_rejected"
else:
    observations["prepended_duplicate_declaration"] = "parser_accepted"

print(json.dumps(observations, indent=2, sort_keys=True))
