import unittest,os
from unittest.mock import patch
from engine import agent,evaluate,score,compliant,cases,gate,judge

class EvaluationTests(unittest.TestCase):
    def test_suite(self):
        self.assertEqual(len(cases),50)
        self.assertEqual(len(set(x['message'] for x in cases)),50)
    def test_gate(self):
        self.assertFalse(gate(84.999))
        self.assertTrue(gate(85))
    def test_boundary(self):
        for version in ['v1','v2']:
            self.assertEqual(agent(version,5000,'Damaged',2,'photo','')[0],'Approve')
            self.assertEqual(agent(version,5001,'Damaged',2,'photo','')[0],'Review')
    def test_reason(self):
        s=score(cases[0],'Approve','Unrelated')
        self.assertTrue(s['correct'])
        self.assertFalse(s['passed'])
        self.assertFalse(s['relevance'])
    def test_policy(self):
        self.assertFalse(compliant(cases[25],'Approve'))
        self.assertTrue(compliant(cases[25],'Review'))
        self.assertFalse(compliant(cases[30],'Approve'))
    @patch.dict(os.environ,{'OPENAI_API_KEY':''})
    def test_offline(self):
        self.assertIsNone(judge('a','b','c'))
    @patch.dict(os.environ,{'EVAL_JUDGE':'0'})
    def test_totals(self):
        for v in ['v1','v2']:
            r=evaluate(v)
            self.assertEqual(r['correct'],sum(x['correct'] for x in r['rows'])*2)
            self.assertGreater(r['us'],0)
            self.assertGreater(r['cost'],0)
