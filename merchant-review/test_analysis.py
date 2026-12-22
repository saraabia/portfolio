import unittest
from copy import deepcopy
from build_data import generate, query, validate

class DataChecks(unittest.TestCase):
    def test_complete_equal_periods(self):
        rows = query(generate())
        self.assertEqual(len(rows), 12)
        self.assertTrue(all(r['days'] == 7 for r in rows))

    def test_duplicates_rejected(self):
        rows = generate()
        with self.assertRaisesRegex(ValueError, 'Duplicate'): validate(rows+[rows[0]])

    def test_missing_day_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Incomplete'): validate(generate()[1:])

    def test_impossible_order_counts_rejected(self):
        rows = generate(); rows[0]['orders'] = rows[0]['sessions']+1
        with self.assertRaisesRegex(ValueError, 'Orders exceed'): validate(rows)

    def test_impossible_refund_cohort_rejected(self):
        rows = generate(); rows[0]['refunded_orders_28d'] = rows[0]['orders']+1
        with self.assertRaisesRegex(ValueError, 'Refunded orders'): validate(rows)

    def test_sql_dollars_and_priority(self):
        current = [r for r in query(generate()) if r['period']=='current']
        self.assertEqual(sum(r['gross_sales_cents'] for r in current), 26044000)
        first = min(current,key=lambda r:r['review_order'])
        self.assertEqual(first['merchant_id'], 'M02')
        self.assertEqual(first['gross_delta_cents'], -1212000)

    def test_sql_zero_order_baseline_is_null(self):
        rows = query(generate())
        base = next(r for r in rows if r['merchant_id']=='M06' and r['period']=='baseline')
        current = next(r for r in rows if r['merchant_id']=='M06' and r['period']=='current')
        self.assertIsNone(base['aov_cents'])
        self.assertEqual(base['conversion_rate'], 0)
        self.assertIsNone(current['gross_change_rate'])

if __name__=='__main__': unittest.main()
