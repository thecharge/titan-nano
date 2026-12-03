import argparse
import asyncio
import hashlib
import json
import secrets
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / 'comparison'
sys.path.insert(0, str(ROOT))
from check_provenance import CONTEXT, admission, text
from check_work import execute, values


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--network', required=True)
    parser.add_argument('--state', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--expect-vulnerable', action='store_true')
    args = parser.parse_args()
    prefix = 'overlap-' + secrets.token_hex(8)
    graph = "(SELECT revision FROM product.comparison_graphs WHERE product_id='p' AND tenant_id='a')"
    policy = "(SELECT policy_revision FROM product.comparison_graphs WHERE product_id='p' AND tenant_id='a')"
    context = text(json.dumps(CONTEXT)) + '::jsonb'
    setup = ["SELECT product.comparison_graph_create('p','a')",
             f"SELECT product.comparison_policy_change('p','a',{policy},2)"]
    for identity, body, kind in [('a', 'first source bytes', 'source'), ('b', 'second source bytes', 'source'),
                                  ('copy', 'first source bytes', 'source'), ('claim', 'fixture candidate', 'claim')]:
        setup.append(f"SELECT product.comparison_node_put('p','a','{prefix}-{identity}','{kind}',convert_to({text(body)},'UTF8'),{context})")
    for source in ['a', 'b', 'copy']:
        setup.append(f"SELECT product.comparison_edge_put('p','a','{prefix}-{source}','{prefix}-claim')")
    reviews = []
    for source, body, origin in [('a', 'first source bytes', 'shared-origin'), ('b', 'second source bytes', 'shared-origin'),
                                 ('copy', 'first source bytes', 'claimed-independent-origin')]:
        reviews.append(f"SELECT product.comparison_attest('p','a','{prefix}-claim','{prefix}-{source}','{origin}','support',0,{len(body)},sha256(convert_to({text(body)},'UTF8')),sha256(convert_to('fixture-label-not-semantic-proof','UTF8')),{graph},{policy})")
    query = f"SELECT CASE WHEN product.comparison_accept_claim('p','a','{prefix}-claim',{graph},{policy}) THEN 'yes' ELSE 'no' END"
    responses = await execute('python', ROOT, args.state.resolve(), args.network,
                              [*admission(';'.join(setup)), *admission(';'.join(reviews), role='stencil_comparison_verifier'), *admission(query)])
    failed = [row['error'] for row in responses if row['error'] is not None]
    actual = values(responses[-1])
    vulnerable = not failed and actual == ['yes']
    refused = not failed and actual == ['no']
    report = {'kind': 'connected-copy-origin-counterexample', 'prefix': prefix,
              'sources': {path.name: hashlib.sha256(path.read_bytes()).hexdigest() for path in [Path(__file__), ROOT / 'provenance.sql']},
              'independence_components': 1, 'required_origins': 2, 'distinct_origin_labels': 2, 'distinct_document_digests': 2,
              'actual': actual, 'sql_errors': failed, 'counterexample_detected': vulnerable, 'required_refusal_observed': refused,
              'expected_vulnerable': args.expect_vulnerable, 'expected_outcome_observed': vulnerable if args.expect_vulnerable else refused,
              'limits': ['Labels are synthetic. This checks structural copy grouping, not semantic extraction or real origin investigation.',
                         'The first two documents share an origin. The third copies the first document while claiming another origin. All belong to one connected evidence group.']}
    await asyncio.to_thread(args.output.write_text, json.dumps(report, indent=2) + '\n')
    print(json.dumps({'counterexample_detected': vulnerable, 'required_refusal_observed': refused, 'sql_errors': failed}))
    raise SystemExit(0 if report['expected_outcome_observed'] else 1)


if __name__ == '__main__':
    asyncio.run(main())
