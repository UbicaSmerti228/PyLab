"""Integration test for the downloadable PyLab M4 kit (Python 3.11+, Bash and Git)."""

import json
import os
from pathlib import Path
import zipfile
import subprocess
import sys
import tempfile
import unittest


SOURCE = Path(__file__).resolve().parents[1] / "labs" / "m4" / "local"
LOG_SCRIPT = r"""#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ] || [ ! -f "$1" ] || [ ! -r "$1" ]; then
    printf '%s\n' 'Нет доступного журнала' >&2
    exit 2
fi

LC_ALL=C awk '$2 == "ERROR" { counts[$3]++ }
END { for (name in counts) print counts[name], name }' < "$1" |
    LC_ALL=C sort -k1,1nr -k2,2
"""


class LocalKitTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory(prefix="pylab-test-")
        self.addCleanup(work.cleanup)
        self.root = Path(work.name) / "module four"
        with zipfile.ZipFile(SOURCE.parent / "booking.zip") as kit:
            kit.extractall(work.name)
        (Path(work.name) / "pylab-m4").rename(self.root)
        self.assertTrue((self.root / "PILOT.md").is_file())
        self.env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        self.env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull)

    def invoke(self, *args, stdout=None):
        return subprocess.run(
            args, cwd=self.root, env=self.env, stdout=stdout or subprocess.PIPE,
            stderr=subprocess.PIPE, text=True, timeout=30,
        )

    def require_success(self, *args, stdout=None):
        result = self.invoke(*args, stdout=stdout)
        self.assertEqual(result.returncode, 0, (args, result.stderr))
        return result

    def git(self, repo, *args):
        return self.require_success(
            "git", "-c", f"core.hooksPath={os.devnull}", "-C", repo, *args,
        )

    def statuses(self):
        result = self.invoke(sys.executable, "pylab-check")
        report = json.loads(result.stdout)
        self.assertEqual(
            {key: value for key, value in report.items() if key != "cases"},
            dict(schemaVersion=1, moduleId="m4", fixtureVersion=1, environment="local"),
        )
        self.assertEqual([case["id"] for case in report["cases"]], ["logs", "cli", "git", "exam"])
        self.assertTrue(all(case["diagnostic"] for case in report["cases"]))
        flags = [case["passed"] for case in report["cases"]]
        self.assertEqual(result.returncode, 0 if all(flags) else 1)
        return flags

    def solve_logs(self):
        (self.root / "logs/report.sh").write_text(LOG_SCRIPT, encoding="utf-8")
        with (self.root / "logs/summary.txt").open("w", encoding="utf-8") as report:
            self.require_success("bash", "logs/report.sh", "logs/fixtures/service events.log", stdout=report)

    def solve_cli(self):
        self.git("booking", "init", "-b", "main")
        self.git("booking", "config", "user.name", "Integration test")
        self.git("booking", "config", "user.email", "test@example.invalid")
        cli = self.root / "booking/booking.py"
        cli.write_text(
            cli.read_text(encoding="utf-8").replace(
                '    raise ValueError("резервирование ещё не реализовано")',
                '''    if not room.strip() or not 0 <= start < end <= 1440:
        raise ValueError("проверь ввод")
    if any(item["room"] == room and overlaps(start, end, item) for item in bookings):
        raise ValueError("комната занята")
    bookings.append({"room": room, "start": start, "end": end})''',
            ),
            encoding="utf-8",
        )
        self.git("booking", "add", "booking.py", ".gitignore", "requirements.lock")
        self.git("booking", "commit", "-m", "Complete booking")

    def solve_git(self):
        alpha, beta = "work/collab/alpha", "work/collab/beta"
        cli_check = "Проверка CLI: соседние бронирования допустимы."
        git_check = "Проверка Git: оба клона видят релиз."
        for clone, title in ((alpha, cli_check), (beta, git_check)):
            (self.root / clone / "RELEASE.md").write_text(f"# Версия 0.1.0\n\n{title}\n", encoding="utf-8")
            self.git(clone, "add", "RELEASE.md")
            self.git(clone, "commit", "-m", "Add check")
        self.git(alpha, "push", "origin", "main")
        rejected = self.invoke("git", "-C", beta, "push", "origin", "main")
        self.assertNotEqual(rejected.returncode, 0)
        self.git(beta, "fetch", "origin")
        merge = self.invoke("git", "-C", beta, "merge", "origin/main")
        self.assertNotEqual(merge.returncode, 0)
        file = self.root / beta / "RELEASE.md"
        self.assertIn("<<<<<<<", file.read_text(encoding="utf-8"))
        file.write_text(f"# Версия 0.1.0\n\n{cli_check}\n{git_check}\n", encoding="utf-8")
        self.git(beta, "add", "RELEASE.md")
        self.git(beta, "commit", "-m", "Merge release checks")
        self.git(beta, "tag", "v0.1.0")
        self.git(beta, "push", "origin", "main", "v0.1.0")
        self.git(alpha, "pull", "--ff-only", "origin", "main")
        self.git(alpha, "fetch", "--tags", "origin")
        self.git(alpha, "show", "v0.1.0:RELEASE.md")

    def test_completed_and_regressed_work(self):
        self.assertEqual(self.statuses(), [False, False, False, False])
        self.require_success(sys.executable, "make-labs.py")
        retry = self.invoke(sys.executable, "make-labs.py")
        self.assertEqual(retry.returncode, 2)

        candidate = "work/exam/candidate"
        self.git(candidate, "switch", "-c", "fix/adjacent")
        script = self.root / candidate / "booking.py"
        buggy = script.read_text(encoding="utf-8")
        script.write_text(buggy + "\n# Cosmetic change\n", encoding="utf-8")
        self.git(candidate, "add", "booking.py")
        self.git(candidate, "commit", "-m", "Cosmetic change")
        self.git(candidate, "push", "origin", "fix/adjacent")

        self.solve_logs()
        self.solve_cli()
        self.solve_git()
        self.assertEqual(self.statuses(), [True, True, True, False])

        script.write_text(
            buggy.replace(
                'start <= booking["end"] and booking["start"] <= end',
                'start < booking["end"] and booking["start"] < end',
            ),
            encoding="utf-8",
        )
        self.git(candidate, "add", "booking.py")
        self.git(candidate, "commit", "-m", "Allow touching endpoints")
        self.git(candidate, "push", "origin", "fix/adjacent")
        self.git(candidate, "request-pull", "main", "../origin.git", "fix/adjacent")
        self.assertEqual(self.statuses(), [True, True, True, True])

        # Choosing the wrong tag, bypassing input handling, and changing the
        # fixture should fail their own projects and leave the exam intact.
        self.git("work/collab/beta", "push", "origin", ":refs/tags/v0.1.0")
        self.git("work/collab/beta", "tag", "-f", "v0.1.0", "HEAD^")
        self.git("work/collab/beta", "push", "origin", "refs/tags/v0.1.0")
        (self.root / "booking/booking.py").write_text("print('[]')\n", encoding="utf-8")
        self.git("booking", "add", "booking.py")
        self.git("booking", "commit", "-m", "Reject fixed output")
        fixture = self.root / "logs/fixtures/service events.log"
        fixture.write_text(fixture.read_text(encoding="utf-8") + "\n", encoding="utf-8")
        self.assertEqual(self.statuses(), [False, False, False, True])


if __name__ == "__main__":
    unittest.main()
