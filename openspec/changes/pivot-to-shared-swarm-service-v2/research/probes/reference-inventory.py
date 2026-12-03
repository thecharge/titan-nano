import argparse
import asyncio
import csv
import hashlib
import io
import json
import re
import os
import stat
from pathlib import Path


async def command(root, *args):
    process = await asyncio.create_subprocess_exec(
        "git", "--no-optional-locks", "-C", str(root), *args,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
    )
    output, error = await process.communicate()
    if process.returncode:
        raise ValueError(f"Git inspection failed: {error.decode().strip()}")
    return output


async def read(path):
    return await asyncio.to_thread(path.read_bytes)


def digest(value):
    return hashlib.sha256(value).hexdigest()


def section_rows(text):
    return [
        {"line": index, "text": line.strip()}
        for index, line in enumerate(text.splitlines(), 1)
        if line.startswith("|") and not re.fullmatch(r"[| :\-]+", line)
    ]


def specification(path, text):
    requirement = None
    result = []
    for index, line in enumerate(text.splitlines(), 1):
        if line.startswith("### Requirement: "):
            requirement = line.removeprefix("### Requirement: ")
            result.append({"kind": "requirement", "name": requirement, "line": index})
        if line.startswith("#### Scenario: "):
            if requirement is None:
                raise ValueError(f"Scenario without a requirement: {path}:{index}")
            result.append({
                "kind": "scenario", "name": line.removeprefix("#### Scenario: "),
                "requirement": requirement, "line": index,
            })
    lines = text.splitlines()
    for index, item in enumerate(result):
        end = result[index + 1]["line"] - 1 if index + 1 < len(result) else len(lines)
        item["body"] = "\n".join(lines[item["line"]:end]).strip()
    return result


def task_rows(text):
    return {
        match[2]: {"done": match[1] == "x", "description": match[3]}
        for match in re.findall(r"^(- \[([ x])\]) (\d+\.\d+) (.+)$", text, re.M)
    }


async def source_file(root, name):
    path = root / name
    metadata = await asyncio.to_thread(path.lstat)
    symbolic = stat.S_ISLNK(metadata.st_mode)
    content = os.fsencode(await asyncio.to_thread(os.readlink, path)) if symbolic else await read(path)
    return {"path": name, "sha256": digest(content), "bytes": len(content), "kind": "symlink" if symbolic else "file"}


async def snapshot(root):
    names = (await command(root, "ls-files", "-z")).decode().split("\0")
    files = []
    for name in sorted(filter(None, names)):
        files.append(await source_file(root, name))
    return {
        "head": (await command(root, "rev-parse", "HEAD")).decode().strip(),
        "status_sha256": digest(await command(root, "status", "--porcelain=v1", "-z")),
        "diff_sha256": digest(await command(root, "diff", "--binary", "HEAD")),
        "staged_diff_sha256": digest(await command(root, "diff", "--cached", "--binary")),
        "files_sha256": digest(json.dumps(files, sort_keys=True).encode()),
        "files": files,
    }


def owner_for_package(path):
    name = Path(path).parent.name
    return {
        "api": ["2.2", "2.6", "11.1"],
        "console": ["13.2", "13.7", "23.1"],
        "docs": ["12.3", "12.7"],
        "identity": ["5.7", "11.2"],
        "infra": ["1.2", "11.4", "14.8", "24.5"],
        "policy": ["2.2", "5.4", "11.1"],
        "portal": ["5.1", "13.7", "23.2"],
        "aip": ["2.1", "2.5", "18.2"],
        "assets": ["11.3", "12.5"],
        "auth": ["5.7", "11.2"],
        "auth-better-auth": ["5.7", "11.2"],
        "cache": ["5.2", "17.3"],
        "capability": ["2.1", "2.2"],
        "config": ["1.6", "23.1", "23.4"],
        "constants": ["18.2"],
        "db": ["1.3", "1.4", "11.1"],
        "errors": ["2.1", "2.5"],
        "events": ["6.1", "6.3", "17.2"],
        "flags": ["23.1", "23.3"],
        "http-adapter": ["2.3", "12.2"],
        "logger": ["22.1", "22.2"],
        "masking": ["2.2", "5.2", "12.5"],
        "mcp-adapter": ["2.3", "4.12", "17.1"],
        "messages": ["12.9", "18.2"],
        "openapi": ["2.5", "20.1"],
        "pipeline": ["2.2", "5.2", "22.1"],
        "ratelimit": ["6.5", "17.3"],
        "sdk": ["20.1", "20.2", "20.3"],
        "security": ["5.5", "11.2", "12.5"],
        "skill-protocol": ["4.10", "4.11", "4.12"],
        "skills": ["4.6", "4.10", "4.11"],
        "store": ["1.4", "6.5", "17.3"],
        "streams": ["17.1", "17.2", "17.3"],
        "telemetry": ["22.1", "22.2", "22.3", "22.4"],
        "types": ["2.1", "18.2"],
        "util": ["17.3", "18.2"],
        "testing": ["18.2", "18.3"],
        "custom-capability": ["26.2", "26.11"],
        "factories": ["18.2"],
        "framework": ["18.2"],
        "recorder": ["12.3", "12.4", "12.6"],
        "scenarios": ["12.8", "18.3", "18.5"],
        "scripts": ["18.2", "14.8"],
    }.get(name, [])


async def packages(root, files):
    result = []
    for file in files:
        name = file["path"]
        if not name.endswith("/package.json"):
            continue
        data = json.loads(await read(root / name))
        prefix = str(Path(name).parent) + "/"
        members = [item for item in files if item["path"].startswith(prefix)]
        result.append({
            "path": name, "name": data["name"],
            "owners": owner_for_package(name), "status": "pending",
            "dependencies": data.get("dependencies", {}),
            "development_dependencies": data.get("devDependencies", {}),
            "scripts": data.get("scripts", {}),
            "files": [item["path"] for item in members],
            "acceptance": "Preserve every source behavior; prove its mapped Titan scenarios and failure cases.",
            "evidence": [],
        })
    return result


async def source_specs(root, files):
    result = []
    for file in files:
        name = file["path"]
        if name.startswith("openspec/") and "/specs/" in name and name.endswith("/spec.md"):
            owners = owners_for_spec(Path(name).parent.name)
            result.append({
                "path": name, "sha256": file["sha256"],
                "items": specification(name, (await read(root / name)).decode()),
                "status": "pending", "owners": owners or ["18.1"], "evidence": [],
                "implementation_mapping": "proposed" if owners else "missing",
                "source_kind": "main" if name.startswith("openspec/specs/") else "archived" if "/archive/" in name else "active",
            })
    return result


def owners_for_spec(name):
    return {
        "aip-conformance": ["2.1", "2.5", "18.2"],
        "api-versioning": ["2.1", "2.3", "14.2"],
        "authentication": ["5.6", "5.7", "11.2"],
        "capability-core": ["2.1", "2.2", "2.6"],
        "client-documentation": ["12.1", "12.3", "12.7"],
        "console-app": ["13.2", "13.3", "13.7"],
        "delivery-standards": ["18.2", "18.3", "18.4"],
        "dev-standards": ["18.2"],
        "dev-workflow-skills": ["4.11", "12.9", "18.2"],
        "docs-site": ["12.3", "12.7"],
        "feature-flags": ["23.1", "23.3", "23.4"],
        "generated-sdk": ["20.1", "20.2"],
        "http-adapter": ["2.3", "12.2", "17.1"],
        "masking-layer": ["2.2", "5.2", "12.5"],
        "mcp-adapter": ["2.3", "2.6", "4.12"],
        "observability": ["22.1", "22.2", "22.3", "22.4"],
        "openapi-generation": ["2.5", "20.1"],
        "persistence-poc": ["1.3", "1.4", "1.5", "11.1"],
        "policy-engine": ["2.2", "5.4", "11.1"],
        "real-mcp-client-verification": ["2.3", "4.12", "12.1"],
        "sdk-drift-gate": ["2.5", "20.1", "20.2"],
        "security-middleware": ["5.5", "11.2", "12.5"],
        "skill-protocol": ["4.10", "4.11", "4.12"],
        "sqlite-recovery": ["1.3", "1.4", "1.5", "14.1", "14.2"],
        "stencil-delivery": ["1.2", "11.4", "14.8", "18.3"],
        "stencil-production-acceptance": ["11.2", "11.3", "11.4", "14.8"],
        "streaming-responses": ["17.1", "17.2", "17.3"],
        "test-driven-docs": ["12.3", "12.4", "12.6", "12.8"],
        "testing-and-kb": ["12.4", "18.2", "18.3"],
        "typed-constants": ["2.1", "18.2"],
        "billing-entitlements": ["18.8"],
        "customer-onboarding": ["18.7"],
        "data-lifecycle-dr": ["18.9"],
        "documentation-regression": ["12.3", "12.4", "12.6", "12.9"],
        "edge-policy-enforcement": ["2.2", "5.7", "11.1", "11.2"],
        "ingress-dns-control": ["12.1", "12.2", "18.10"],
        "kubernetes-fabric": ["18.10"],
        "local-environment-experience": ["1.2", "14.3", "14.5", "14.6", "14.7"],
        "marketing-and-customer-portal": ["18.7", "18.11", "23.2", "23.3"],
        "operational-resilience": ["6.1", "11.4", "11.5", "18.9", "18.10"],
        "product-service-catalog": ["18.6", "18.7"],
        "repository-agent-tooling": ["4.11", "7.3", "18.2"],
        "stencil-readiness": ["18.3", "18.4", "18.10"],
        "tenant-isolation": ["5.1", "5.2", "11.1", "18.7"],
        "tenant-object-storage": ["11.3", "18.9"],
        "ui-localization": ["18.11"],
        "verification-enforcement": ["12.6", "18.2"],
        "incremental-verification": ["18.2"],
        "delivery-repair": ["18.2", "18.3", "18.4"],
    }.get(name, [])


def trace_row(kind, source, name, condition, owners, tasks, requirement=None):
    identity = [kind, source, requirement, name]
    key = digest(json.dumps(identity, separators=(",", ":")).encode())
    return {
        "id": key, "kind": kind, "source": source, "name": name,
        "requirement": requirement, "acceptance_condition": condition,
        "implementation_contracts": [{"task": owner, "contract": tasks[owner]["description"]} for owner in owners],
        "planned_test": f"reference.{key}", "test_state": "pending",
        "implementation_state": "pending", "evidence": [],
        "documentation_task": "12.3",
    }


def traceability(value):
    rows = []
    tasks = value["tasks"]
    for package in value["reference_packages"]:
        rows.append(trace_row("package", package["path"], package["name"], package["acceptance"], package["owners"], tasks))
    for spec in value["reference_specs"]:
        for item in spec["items"]:
            rows.append(trace_row(item["kind"], spec["path"], item["name"], item["body"], spec["owners"], tasks, item.get("requirement")))
    for capability in value["reference_capabilities"]:
        rows.append(trace_row("operation", capability["source"], capability["id"], capability["acceptance"], capability["owners"], tasks))
    for rule in value["reference_rules"]:
        rows.append(trace_row("engineering-rule", "packages/constants/src/tooling.ts", rule["id"], rule["acceptance"], rule["owners"], tasks))
    for rule in value["titan_rule_text"][1:]:
        rows.append(trace_row("titan-rule", "DEV_RULES.md", rule["text"].split("|")[1].strip(), rule["text"], ["18.2"], tasks))
    for item in value["spec_items"]:
        owners = [row["task"] for row in value["acceptance"] if row["capability"] == item["capability"] and row["requirement"] == item.get("requirement", item["name"])]
        rows.append(trace_row("calibrated-" + item["kind"], item["capability"], item["name"], item["body"], sorted(set(owners)), tasks, item.get("requirement")))
    return rows


async def capability_ids(root, files):
    result = []
    for file in files:
        name = file["path"]
        if not name.startswith("packages/constants/src/") or not name.endswith(".ts"):
            continue
        text = (await read(root / name)).decode()
        for enum in re.finditer(r"export enum (\w*CapabilityId)\s*\{([^}]+)\}", text):
            for entry in re.finditer(r'(\w+)\s*=\s*"([^"]+)"', enum[2]):
                result.append({
                    "id": entry[2], "symbol": f"{enum[1]}.{entry[1]}",
                    "source": name, "status": "pending", "owners": ["2.6", "18.3"],
                    "acceptance": "Exercise the operation and its denied paths through the shared registry.",
                    "evidence": [],
                })
    return result


async def build(args):
    change = Path(__file__).resolve().parents[2]
    tasks = task_rows((await read(change / "tasks.md")).decode())
    rows = list(csv.DictReader(io.StringIO((await read(change / "research/acceptance-map.tsv")).decode()), delimiter="\t"))
    scenarios = []
    for path in sorted((change / "specs").glob("*/spec.md")):
        for item in specification(str(path), (await read(path)).decode()):
            scenarios.append({"capability": path.parent.name, **item})
    reference = await snapshot(args.reference)
    titan = await snapshot(args.titan)
    rule_source = (await read(args.reference / "packages/constants/src/tooling.ts")).decode()
    enum = re.search(r"export enum DevRule\s*\{([^}]+)\}", rule_source)
    if enum is None:
        raise ValueError("Missing reference development rule registry")
    rules = [{
        "symbol": match[1], "id": match[2], "owners": ["18.2"],
        "status": "pending", "evidence": [],
        "acceptance": "A blocking job and a failing negative fixture enforce this rule.",
    } for match in re.finditer(r'(\w+)\s*=\s*"([^"]+)"', enum[1])]
    result = {
        "schema_version": 1,
        "scanner_sha256": digest(await read(Path(__file__))),
        "delivery_rules_sha256": digest(await read(change.parents[2] / "DEV_RULES.md")),
        "qualification": "pending",
        "scope": "Complete reference tree and existing Titan v2 change; TypeScript selected for the whole owned stack.",
        "required_replacements": {
            "storage": "PostgreSQL replaces SQLite in runtime, caches, locks, and coordination; preserve required behavior and recovery checks.",
            "orchestration": "Docker Compose is mandatory; preserve retained hosted fabric contracts and qualification profiles.",
            "identity": "Optional isolated local login; distributed Dex or checked JWT with current grants.",
            "runtime": "TypeScript owns the complete application and delivery stack; historical research is not a production dependency.",
            "providers": "Documented mock servers and installed SDK clients; no live account prerequisite or external connection.",
            "delivery": "No GitHub Actions or paid inference; generated delivered documentation and private local SDK acceptance.",
        },
        "reference": reference,
        "titan": titan,
        "reference_packages": await packages(args.reference, reference["files"]),
        "reference_specs": await source_specs(args.reference, reference["files"]),
        "reference_capabilities": await capability_ids(args.reference, reference["files"]),
        "reference_rules": rules,
        "reference_rule_text": section_rows((await read(args.reference / "DEV_RULES.md")).decode()),
        "titan_rule_text": section_rows((await read(args.titan / "DEV_RULES.md")).decode()),
        "tasks": tasks, "spec_items": scenarios, "acceptance": rows,
    }
    result["mapping_gaps"] = [item["path"] for item in result["reference_specs"] if item["implementation_mapping"] == "missing"]
    result["traceability"] = traceability(result)
    validate(result)
    return result


def validate(value):
    tasks = value["tasks"]
    expected = [(s["capability"], s["requirement"], s["name"]) for s in value["spec_items"] if s["kind"] == "scenario"]
    mapped = [(s["capability"], s["requirement"], s["scenario"]) for s in value["acceptance"]]
    if len(set(expected)) != len(expected) or sorted(expected) != sorted(mapped):
        raise ValueError("Missing, duplicate, or foreign scenario mapping")
    if any(row["task"] not in tasks for row in value["acceptance"]):
        raise ValueError("Unknown scenario task owner")
    for group in ("reference_packages", "reference_specs", "reference_capabilities", "reference_rules"):
        if not value[group]:
            raise ValueError(f"Empty reference group: {group}")
        for item in value[group]:
            if not item["owners"] or any(owner not in tasks for owner in item["owners"]):
                raise ValueError(f"Missing or unknown owner: {group}")
            if item["status"] != "pending" or item["evidence"]:
                raise ValueError("A source inventory cannot qualify an implementation")
    package_files = {p["path"] for p in value["reference"]["files"] if p["path"].endswith("/package.json")}
    if package_files != {p["path"] for p in value["reference_packages"]}:
        raise ValueError("Reference package missing from inventory")
    spec_files = {p["path"] for p in value["reference"]["files"] if p["path"].startswith("openspec/") and "/specs/" in p["path"] and p["path"].endswith("/spec.md")}
    if spec_files != {p["path"] for p in value["reference_specs"]}:
        raise ValueError("Reference specification missing from inventory")
    rows = value["traceability"]
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Duplicate traceability identity")
    for row in rows:
        if not row["implementation_contracts"] or not row["acceptance_condition"] or not row["planned_test"]:
            raise ValueError("Incomplete implementation or test mapping")
        if row["test_state"] != "pending" or row["implementation_state"] != "pending" or row["evidence"]:
            raise ValueError("Inventory mappings cannot establish implementation evidence")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reference", required=True, type=Path)
    parser.add_argument("--titan", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--require-mapped", action="store_true")
    args = parser.parse_args()
    value = await build(args)
    output = (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()
    if args.check:
        if await read(args.output) != output:
            raise ValueError("Inventory differs from current sources or ownership rules")
    else:
        await asyncio.to_thread(args.output.write_bytes, output)
    print(json.dumps({
        "output_sha256": digest(output), "reference_files": len(value["reference"]["files"]),
        "reference_packages": len(value["reference_packages"]),
        "reference_capabilities": len(value["reference_capabilities"]),
        "reference_rules": len(value["reference_rules"]),
        "reference_specs": len(value["reference_specs"]),
        "mapping_gaps": len(value["mapping_gaps"]),
        "titan_files": len(value["titan"]["files"]),
        "tasks": len(value["tasks"]), "scenarios": len(value["acceptance"]),
        "traceability_rows": len(value["traceability"]),
        "qualification": value["qualification"],
    }, sort_keys=True))
    if args.require_mapped and value["mapping_gaps"]:
        raise ValueError("Reference layers lack an implementation mapping; completeness has not passed")


if __name__ == "__main__":
    asyncio.run(main())
