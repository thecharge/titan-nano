import argparse
import asyncio
import hashlib
import json
import time
from pathlib import Path


async def command(*arguments):
    process = await asyncio.create_subprocess_exec(*arguments, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
    stdout, stderr = await asyncio.wait_for(process.communicate(), 20)
    if process.returncode:
        raise RuntimeError(stderr.decode())
    return stdout.decode()


def parse_counters(files):
    cpu = dict(line.split() for line in files['cpu.stat'].splitlines())
    values = {name: int(cpu[name]) for name in ['usage_usec', 'user_usec', 'system_usec']}
    values.update({name: int(files[name]) for name in ['memory.current', 'memory.peak', 'memory.max', 'pids.current']})
    quota, period = map(int, files['cpu.max'].split())
    if any(value < 0 for value in values.values()) or quota <= 0 or period <= 0:
        raise ValueError('Missing finite resource limits or invalid counters')
    if values['memory.peak'] < values['memory.current'] or values['memory.max'] <= 0:
        raise ValueError('Invalid memory accounting')
    return {**values, 'cpu_quota': quota, 'cpu_period': period}


async def inspect_container(name):
    rows = json.loads(await command('docker', 'inspect', name))
    if len(rows) != 1 or rows[0]['State']['Running'] is not True:
        raise ValueError('A named running container is required')
    row = rows[0]
    pid = row['State']['Pid']
    identity = row['Id']
    lines = (await asyncio.to_thread(Path(f'/proc/{pid}/cgroup').read_text)).splitlines()
    paths = [line.removeprefix('0::') for line in lines if line.startswith('0::/')]
    if len(paths) != 1 or identity not in paths[0] or '..' in Path(paths[0]).parts:
        raise ValueError('Container identity does not match its cgroup')
    path = Path('/sys/fs/cgroup') / paths[0].lstrip('/')
    stat = await asyncio.to_thread(path.stat)
    return {'name': name, 'id': identity, 'pid': pid, 'cgroup': str(path), 'inode': stat.st_ino,
            'image': row['Image'], 'started_at': row['State']['StartedAt']}


async def snapshot(containers):
    if not containers or len({item['id'] for item in containers}) != len(containers):
        raise ValueError('Each participating container must appear exactly once')
    started = time.monotonic_ns()
    samples = []
    for container in containers:
        path = Path(container['cgroup'])
        stat = await asyncio.to_thread(path.stat)
        if stat.st_ino != container['inode']:
            raise ValueError('Container accounting identity changed')
        membership = await asyncio.to_thread(Path(f'/proc/{container["pid"]}/cgroup').read_text)
        if container['id'] not in membership:
            raise ValueError('Container process identity changed')
        files = {}
        for name in ['cpu.stat', 'cpu.max', 'memory.current', 'memory.peak', 'memory.max', 'pids.current']:
            files[name] = await asyncio.to_thread((path / name).read_text)
        samples.append({'id': container['id'], **parse_counters(files)})
    return {'started_ns': started, 'finished_ns': time.monotonic_ns(), 'containers': samples}


def summarize(first, last):
    before = {item['id']: item for item in first['containers']}
    after = {item['id']: item for item in last['containers']}
    if not before or len(before) != len(first['containers']) or len(after) != len(last['containers']) or set(before) != set(after):
        raise ValueError('A participating container is missing, duplicated, or changed')
    results = []
    for identity, current in after.items():
        previous = before[identity]
        if any(current[key] != previous[key] for key in ['cpu_quota', 'cpu_period', 'memory.max']):
            raise ValueError('Resource limits changed during measurement')
        deltas = {key: current[key] - previous[key] for key in ['usage_usec', 'user_usec', 'system_usec']}
        if any(value < 0 for value in deltas.values()) or current['memory.peak'] < previous['memory.peak']:
            raise ValueError('Resource counters moved backwards')
        results.append({'id': identity, 'cpu_seconds': deltas['usage_usec'] / 1000000,
                        'user_cpu_seconds': deltas['user_usec'] / 1000000, 'system_cpu_seconds': deltas['system_usec'] / 1000000,
                        'lifetime_peak_memory_bytes': current['memory.peak'], 'final_memory_bytes': current['memory.current'],
                        'cpu_limit': current['cpu_quota'] / current['cpu_period'], 'memory_limit_bytes': current['memory.max']})
    return {'containers': results, 'aggregate_cpu_seconds': sum(row['cpu_seconds'] for row in results),
            'sum_of_lifetime_memory_peaks_bytes': sum(row['lifetime_peak_memory_bytes'] for row in results),
            'elapsed_seconds': (last['finished_ns'] - first['started_ns']) / 1000000000}


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--container', action='append', required=True)
    parser.add_argument('--interval-ms', type=int, default=100)
    parser.add_argument('--duration-seconds', type=int, default=5)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    if not 10 <= args.interval_ms <= 1000 or not 1 <= args.duration_seconds <= 60 or len(args.container) > 32:
        raise ValueError('Measurement bounds are invalid')
    containers = []
    for name in args.container:
        containers.append(await inspect_container(name))
    samples = [await snapshot(containers)]
    deadline = time.monotonic() + args.duration_seconds
    while time.monotonic() < deadline:
        await asyncio.sleep(args.interval_ms / 1000)
        samples.append(await snapshot(containers))
    result = summarize(samples[0], samples[-1])
    report = {'kind': 'linux-cgroup-v2-container-resource-observation', 'source_sha256': hashlib.sha256(await asyncio.to_thread(Path(__file__).read_bytes)).hexdigest(),
              'identities': containers, 'samples': samples, 'summary': result,
              'sampled_aggregate_memory_peak_bytes': max(sum(row['memory.current'] for row in sample['containers']) for sample in samples),
              'limits': ['The caller must enumerate every participating container; this probe cannot establish workload completeness.',
                         'Lifetime peaks include earlier work in reused containers. Their sum is an upper bound, not simultaneous peak memory.',
                         'Aggregate memory samples have read skew and can miss short peaks. CPU totals include descendants in each cgroup.',
                         'Host orchestration and container-engine costs require separate accounting. This does not select a backend.']}
    await asyncio.to_thread(args.output.write_text, json.dumps(report, indent=2) + '\n')
    print(json.dumps({'observed': len(containers), 'cpu_seconds': result['aggregate_cpu_seconds'], 'output': str(args.output)}))


if __name__ == '__main__':
    asyncio.run(main())
