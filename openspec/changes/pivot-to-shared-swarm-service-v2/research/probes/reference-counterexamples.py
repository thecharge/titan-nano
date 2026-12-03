import argparse
import asyncio
import copy
import hashlib
import json
import shutil
import sys
import tempfile
from pathlib import Path


def mutations(value):
    removed_package = copy.deepcopy(value)
    removed_package["reference_packages"].pop()
    removed_rule = copy.deepcopy(value)
    removed_rule["reference_rules"].pop()
    removed_scenario = copy.deepcopy(value)
    removed_scenario["acceptance"].pop()
    invented_pass = copy.deepcopy(value)
    invented_pass["qualification"] = "passed"
    missing_owner = copy.deepcopy(value)
    missing_owner["reference_packages"][0]["owners"] = []
    wrong_source = copy.deepcopy(value)
    wrong_source["reference"]["files"][0]["sha256"] = "0" * 64
    missing_trace = copy.deepcopy(value)
    missing_trace["traceability"].pop()
    missing_test = copy.deepcopy(value)
    missing_test["traceability"][0]["planned_test"] = ""
    missing_contract = copy.deepcopy(value)
    missing_contract["traceability"][0]["implementation_contracts"] = []
    invented_implementation = copy.deepcopy(value)
    invented_implementation["traceability"][0]["implementation_state"] = "passed"
    return [
        ("complete_snapshot_replays", value, True),
        ("independent_copy_replays", copy.deepcopy(value), True),
        ("removed_package", removed_package, False),
        ("removed_rule", removed_rule, False),
        ("removed_scenario", removed_scenario, False),
        ("invented_qualification", invented_pass, False),
        ("missing_owner", missing_owner, False),
        ("wrong_source_digest", wrong_source, False),
        ("missing_traceability_row", missing_trace, False),
        ("missing_test_mapping", missing_test, False),
        ("missing_implementation_contract", missing_contract, False),
        ("invented_implementation_result", invented_implementation, False),
    ]


async def check_case(args, directory, case):
    name, value, allowed = case
    target = directory / f"{name}.json"
    content = (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()
    await asyncio.to_thread(target.write_bytes, content)
    scanner = Path(__file__).with_name("reference-inventory.py")
    process = await asyncio.create_subprocess_exec(
        sys.executable, "-I", str(scanner), "--reference", str(args.reference),
        "--titan", str(args.titan), "--output", str(target), "--check", "--require-mapped",
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
    )
    output, error = await process.communicate()
    passed = process.returncode == 0
    return {
        "case": name, "expected_acceptance": allowed, "actual_acceptance": passed,
        "exit_code": process.returncode, "expectation_met": allowed == passed,
        "input_sha256": hashlib.sha256(content).hexdigest(),
        "stdout_sha256": hashlib.sha256(output).hexdigest(),
        "stderr_sha256": hashlib.sha256(error).hexdigest(),
        "diagnostic": error.decode().splitlines()[-1] if error else None,
    }


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", required=True, type=Path)
    parser.add_argument("--titan", required=True, type=Path)
    parser.add_argument("--inventory", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    raw = await asyncio.to_thread(args.inventory.read_bytes)
    results = []
    directory = await asyncio.to_thread(tempfile.mkdtemp, prefix="titan-v2-inventory-")
    try:
        for case in mutations(json.loads(raw)):
            results.append(await check_case(args, Path(directory), case))
    finally:
        await asyncio.to_thread(shutil.rmtree, directory)
    report = {
        "scope": "Source inventory replay and corruption checks; no runtime qualification.",
        "probe_sha256": hashlib.sha256(await asyncio.to_thread(Path(__file__).read_bytes)).hexdigest(),
        "inventory_sha256": hashlib.sha256(raw).hexdigest(),
        "cases": results, "expectations_met": all(row["expectation_met"] for row in results),
    }
    await asyncio.to_thread(args.output.write_text, json.dumps(report, indent=2, sort_keys=True) + "\n")
    print(json.dumps({"cases": len(results), "expectations_met": report["expectations_met"]}))
    if not report["expectations_met"]:
        raise ValueError("An inventory counterexample did not produce the expected refusal")


if __name__ == "__main__":
    asyncio.run(main())
