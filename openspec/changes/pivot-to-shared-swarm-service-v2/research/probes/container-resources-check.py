import argparse
import asyncio
import copy
import hashlib
import importlib.util
import json
import secrets
from pathlib import Path


SOURCE = Path(__file__).with_name('container-resources.py')
SPEC = importlib.util.spec_from_file_location('container_resources', SOURCE)
RESOURCES = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RESOURCES)
IMAGE = 'docker.io/library/python@sha256:4a68d3169325c47e1bafbb86425220f03fbdff6f079a419e8d39407183288217'


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    checks = []
    counter = {'cpu.stat': 'usage_usec 12\nuser_usec 10\nsystem_usec 2', 'cpu.max': '200000 100000',
               'memory.current': '128', 'memory.peak': '256', 'memory.max': '134217728', 'pids.current': '2'}
    for name, changes, accepted in [
        ('finite-resource-counters', {}, True),
        ('empty-live-container-memory', {'memory.current': '0'}, True),
        ('unbounded-memory-refused', {'memory.max': 'max'}, False),
        ('unbounded-cpu-refused', {'cpu.max': 'max 100000'}, False),
        ('negative-cpu-refused', {'cpu.stat': 'usage_usec -1\nuser_usec 0\nsystem_usec 0'}, False),
        ('peak-below-live-memory-refused', {'memory.peak': '1'}, False),
    ]:
        try:
            RESOURCES.parse_counters({**counter, **changes})
            actual = True
        except (ValueError, KeyError):
            actual = False
        checks.append({'case': name, 'passed': actual == accepted})
    name = 'titan-v2-resource-' + secrets.token_hex(8)
    created = False
    failure = None
    observations = []
    identity = None
    cleanup = None
    try:
        await RESOURCES.command('docker', 'run', '--detach', '--name', name, '--read-only', '--network', 'none',
                                '--cpus', '2', '--memory', '128m', '--pids-limit', '32', '--cap-drop', 'ALL',
                                '--security-opt', 'no-new-privileges', IMAGE, 'python', '-c', 'import time; time.sleep(120)')
        created = True
        identity = await RESOURCES.inspect_container(name)
        snapshots = [await RESOURCES.snapshot([identity])]
        for size in [16, 32]:
            program = f'import hashlib; block=bytearray({size}*1024*1024); block[:]=b"x"*len(block); [hashlib.sha256(block).digest() for _ in range(32)]; print(len(block))'
            output = await RESOURCES.command('docker', 'exec', name, 'python', '-c', program)
            snapshots.append(await RESOURCES.snapshot([identity]))
            result = RESOURCES.summarize(snapshots[-2], snapshots[-1])
            observations.append(result)
            checks.append({'case': f'child-process-{size}-mib-accounted', 'passed': output.strip() == str(size * 1024 * 1024)
                           and result['aggregate_cpu_seconds'] > .01 and result['containers'][0]['lifetime_peak_memory_bytes'] >= size * 1024 * 1024
                           and result['containers'][0]['cpu_limit'] == 2 and result['containers'][0]['memory_limit_bytes'] == 128 * 1024 * 1024})
        damaged = []
        missing = copy.deepcopy(snapshots[-1])
        missing['containers'] = []
        damaged.append(('missing-component-refused', missing))
        duplicate = copy.deepcopy(snapshots[-1])
        duplicate['containers'] *= 2
        damaged.append(('duplicate-component-refused', duplicate))
        reset = copy.deepcopy(snapshots[-1])
        reset['containers'][0]['usage_usec'] = -1
        damaged.append(('reset-counters-refused', reset))
        changed = copy.deepcopy(snapshots[-1])
        changed['containers'][0]['memory.max'] *= 2
        damaged.append(('changed-resource-limits-refused', changed))
        for label, sample in damaged:
            try:
                RESOURCES.summarize(snapshots[0], sample)
                refused = False
            except ValueError:
                refused = True
            checks.append({'case': label, 'passed': refused})
    except Exception as error:
        failure = repr(error)
    finally:
        if created:
            cleanup = await RESOURCES.command('docker', 'rm', '--force', name)
    report = {'kind': 'resource-accounting-contract-and-real-child-process-observation', 'image': IMAGE,
              'sources': {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in [SOURCE, Path(__file__)]},
              'checks': checks, 'container': identity, 'observations': observations, 'cleanup_completed': cleanup is not None,
              'failure': failure, 'passed': failure is None and len(checks) == 12 and all(row['passed'] for row in checks),
              'limits': ['This verifies one Linux cgroup v2 probe. It is not a language benchmark or a complete pipeline measurement.',
                         'The child workload allocates temporary copies. Peak memory is measured, not inferred from the nominal allocation.']}
    await asyncio.to_thread(args.output.write_text, json.dumps(report, indent=2) + '\n')
    print(json.dumps({'passed': report['passed'], 'checks': len(checks), 'failure': failure}))
    raise SystemExit(0 if report['passed'] else 1)


if __name__ == '__main__':
    asyncio.run(main())
