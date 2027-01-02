import sys,unittest,json,pathlib,tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from src import engine as E

class TestRelay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):cls.deals=E.load_json('data/public_deals.json')
    def test_clean_sources(self):self.assertEqual(E.validation_errors(self.deals),[])
    def test_four_public_assets(self):self.assertEqual(len(self.deals),4)
    def test_no_fake_upfront_zero(self):self.assertIsNone(self.deals[1]['upfront_musd'])
    def test_miv_arithmetic(self):self.assertEqual(self.deals[0]['upfront_musd']+self.deals[0]['max_milestone_musd'],397.5)
    def test_ceiling_is_not_cash(self):self.assertEqual(E.calc_exposure(self.deals)['disclosed_upfront_musd'],30)
    def test_potential_total(self):self.assertEqual(E.calc_exposure(self.deals)['sum_disclosed_ceilings_musd'],1502.5)
    def test_unknown_ceiling(self):self.assertEqual(E.calc_exposure(self.deals)['transactions_with_no_ceiling'],1)
    def test_source_required(self):
        d=[dict(self.deals[0],source='')];self.assertTrue(E.validation_errors(d))
    def test_duplicate_detect(self):self.assertTrue(E.validation_errors([self.deals[0],self.deals[0]]))
    def test_no_stage_skip(self):self.assertFalse(E.simulate_transition('sourcing','contracting',set())['allowed'])
    def test_no_stage_backwards(self):self.assertFalse(E.simulate_transition('contracting','sourcing',set())['allowed'])
    def test_gated_diligence(self):self.assertFalse(E.simulate_transition('sourcing','diligence',{'owner','source'})['allowed'])
    def test_gated_diligence_success(self):self.assertTrue(E.simulate_transition('sourcing','diligence',{'owner','source','rights_scope'})['allowed'])
    def test_gated_contracting(self):self.assertFalse(E.simulate_transition('negotiation','contracting',{'owner'})['allowed'])
    def test_gated_contracting_success(self):self.assertTrue(E.simulate_transition('negotiation','contracting',E.REQUIRED['contracting'])['allowed'])
    def test_dedup_distinct_rights(self):
        inp=[{'asset':'ABC','rights':'US','evidence':1},{'asset':'ABC','rights':'US','evidence':3},{'asset':'ABC','rights':'EU','evidence':1}]
        self.assertEqual(len(E.deduplicate(inp)),2)
    def test_event_chain(self):self.assertTrue(E.verify_events(E.chain_events([{'a':1},{'b':2}])))
    def test_tamper(self):
        x=E.chain_events([{'a':1},{'b':2}]);x[0]['event']['a']=7;self.assertFalse(E.verify_events(x))
    def test_db_separation(self):
        d=E.init_db();m=E.metrics(d);self.assertEqual(m['public_assets'],4);self.assertEqual(m['sandbox_cases'],6)
    def test_public_class_constraint(self):
        d=E.init_db();self.assertEqual(d.execute('SELECT count(DISTINCT source_class) FROM public_assets').fetchone()[0],1)
    def test_handoff_packet(self):
        pkt=E.handoff_packet(E.load_json('data/operating_cases.json')[0],['owner']);self.assertFalse(pkt['ready']);self.assertEqual(pkt['next_stage'],'diligence')

if __name__=='__main__':unittest.main()
