import unittest
from python_backend.insightboard import analyze, ask

class IntelligenceEngineTests(unittest.TestCase):
    def setUp(self):
        self.rows = [
            {"revenue": 10, "visits": 2, "region": "North"},
            {"revenue": 20, "visits": 4, "region": "South"},
            {"revenue": 30, "visits": 6, "region": "South"},
            {"revenue": 30, "visits": 6, "region": "South"},
        ]

    def test_quality_and_numeric_explainability(self):
        result = analyze(self.rows)
        self.assertEqual(result["quality"]["duplicateRows"], 1)
        self.assertEqual(result["quality"]["dimensions"]["rowUniqueness"]["score"], 75.0)
        self.assertEqual(result["quality"]["dimensions"]["completeness"]["score"], 100.0)
        self.assertEqual(result["quality"]["dimensions"]["numericValidity"]["score"], 100.0)
        self.assertEqual(result["profile"]["fields"][0]["uniquenessPercent"], 75.0)
        self.assertEqual(result["numericStats"][0]["mean"], 22.5)
        self.assertEqual(result["numericStats"][0]["explanation"]["sourceColumns"], ["revenue"])

    def test_relationship_and_decision_tree(self):
        result = analyze(self.rows)
        self.assertTrue(result["relationships"])
        self.assertEqual(result["relationships"][0]["correlation"], 1.0)
        self.assertTrue(result["decisionTree"]["available"])

    def test_natural_language_answer(self):
        result = ask(self.rows, "What is the average revenue?")
        self.assertIn("mean of revenue is 22.5", result["answer"])
        self.assertEqual(result["sourceColumns"], ["revenue"])
        self.assertIn("calculation", result)

if __name__ == "__main__":
    unittest.main()
