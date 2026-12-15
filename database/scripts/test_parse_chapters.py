import unittest

from lib.parse_chapters import parse_question_block


class ParseQuestionTest(unittest.TestCase):
    def test_options_after_image(self):
        question = parse_question_block([
            "ID: 115-1_OP_13", "ques: 看圖", "![圖](a.png)", "> 圖說", "延續行",
            "（A）甲", "（B）乙", "（C）丙", "（D）丁", "ans: B",
            "sol: 解說", "![圖](b.png)", "（A）圖說",
        ])
        self.assertEqual(question["stem"], "看圖")
        self.assertEqual([question[f"option_{k}"] for k in "abcd"], list("甲乙丙丁"))
        self.assertEqual(question["explanation_text"], "解說")


if __name__ == "__main__":
    unittest.main()
