"""Plan rules (modules/billing/plans.py), without a database.

Run from the project root:  .venv/bin/python -m unittest discover -s tests
"""
import unittest
from datetime import timedelta
from types import SimpleNamespace

from modules.billing import plans


def store(plan="free", comp=False, trial_days=None):
    ends = None if trial_days is None else plans.now() + timedelta(days=trial_days)
    return SimpleNamespace(plan=plan, plan_comp=comp, trial_ends_at=ends)


class EffectivePlan(unittest.TestCase):
    def test_new_store_is_free_with_a_pro_trial(self):
        s = SimpleNamespace(plan="pro", plan_comp=True, trial_ends_at=None, plan_updated_at=None)
        plans.start_trial(s)
        self.assertEqual(plans.effective(s), ("pro", "trial"))
        self.assertEqual(s.plan, "free")
        self.assertFalse(s.plan_comp)
        days = (s.trial_ends_at - plans.now()).days
        self.assertIn(days, (plans.TRIAL_DAYS - 1, plans.TRIAL_DAYS))

    def test_trial_over_falls_back_to_the_stored_plan(self):
        self.assertEqual(plans.effective(store("free", trial_days=-1)), ("free", "free"))
        self.assertEqual(plans.effective(store("basic", trial_days=-1)), ("basic", "paid"))

    def test_a_given_plan_wins_over_trial_and_billing(self):
        self.assertEqual(plans.effective(store("pro", comp=True, trial_days=5)), ("pro", "comp"))
        self.assertEqual(plans.effective(store("custom", comp=True)), ("custom", "comp"))

    def test_paid_plan_without_trial(self):
        self.assertEqual(plans.effective(store("pro")), ("pro", "paid"))


class Entitlements(unittest.TestCase):
    def test_features_match_the_published_plans(self):
        self.assertEqual(plans.FEATURES["free"], set())
        self.assertEqual(plans.FEATURES["basic"], {"branding"})
        self.assertTrue({"mobile_orders", "menu", "loyalty", "analytics", "branding"} <= plans.FEATURES["pro"])
        self.assertIn("branches", plans.FEATURES["custom"])
        # each plan includes everything below it
        self.assertTrue(plans.FEATURES["basic"] <= plans.FEATURES["pro"] <= plans.FEATURES["custom"])

    def test_limits_match_the_published_plans(self):
        self.assertEqual(plans.LIMITS["free"], {"monthly_orders": 100, "staff": 1})
        self.assertEqual(plans.LIMITS["basic"]["staff"], 3)
        self.assertIsNone(plans.LIMITS["basic"]["monthly_orders"])
        self.assertIsNone(plans.LIMITS["pro"]["staff"])

    def test_every_feature_names_the_cheapest_plan_that_has_it(self):
        for feature, need in plans.NEEDS.items():
            self.assertIn(feature, plans.FEATURES[need])
            cheaper = plans.PLANS[: plans.PLANS.index(need)]
            for p in cheaper:
                self.assertNotIn(feature, plans.FEATURES[p], f"{feature} is already in {p}")


if __name__ == "__main__":
    unittest.main()
