"""Создаёт независимые учебные Git-репозитории в work/."""

import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parent
RELEASE_BASE = "# Версия 0.1.0\n\nПроверки перед выпуском: пока не указаны.\n"


def git(cwd, *args):
    env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
    env.update(
        GIT_CONFIG_NOSYSTEM="1",
        GIT_CONFIG_GLOBAL=os.devnull,
        GIT_TERMINAL_PROMPT="0",
        GIT_AUTHOR_NAME="PyLab Student",
        GIT_AUTHOR_EMAIL="student@example.invalid",
        GIT_COMMITTER_NAME="PyLab Student",
        GIT_COMMITTER_EMAIL="student@example.invalid",
    )
    subprocess.run(
        ["git", "-c", f"core.hooksPath={os.devnull}", "-c", "protocol.allow=never",
         "-c", "protocol.file.allow=always", *args],
        cwd=cwd,
        env=env,
        check=True,
        stdout=subprocess.DEVNULL,
        timeout=30,
    )


def configure(repo):
    git(repo, "config", "user.name", "PyLab Student")
    git(repo, "config", "user.email", "student@example.invalid")


def seed(root, source, clones):
    root.mkdir()
    git(root, "init", "--bare", "-b", "main", "origin.git")
    with tempfile.TemporaryDirectory(prefix="pylab-m4-") as tmp:
        seed_repo = Path(tmp)
        git(seed_repo, "init", "-b", "main")
        configure(seed_repo)
        for file in source.iterdir():
            shutil.copyfile(file, seed_repo / file.name)
        git(seed_repo, "add", ".")
        git(seed_repo, "commit", "-m", "Учебная исходная версия")
        git(seed_repo, "remote", "add", "origin", str(root / "origin.git"))
        git(seed_repo, "push", "--quiet", "origin", "main")
    for name in clones:
        git(root, "clone", "--quiet", "origin.git", name)
        clone = root / name
        git(clone, "remote", "set-url", "origin", "../origin.git")
        configure(clone)


def main():
    work = ROOT / "work"
    if work.is_symlink() or (work.exists() and not work.is_dir()):
        print("Путь work должен быть каталогом внутри комплекта.", file=sys.stderr)
        return 2
    work.mkdir(exist_ok=True)
    if any((work / lab).exists() or (work / lab).is_symlink() for lab in ("collab", "exam")):
        print("Каталоги work/collab или work/exam уже существуют. Для нового старта распакуй отдельную копию комплекта.", file=sys.stderr)
        return 2

    try:
        with tempfile.TemporaryDirectory(prefix="m4-fixtures-", dir=work) as tmp:
            staging = Path(tmp)
            src = staging / "source"
            src.mkdir()
            (src / "RELEASE.md").write_text(RELEASE_BASE, encoding="utf-8")
            seed(staging / "collab", src, ("alpha", "beta"))

            (src / "RELEASE.md").unlink()
            shutil.copyfile(ROOT / "fixtures" / "exam-booking.py", src / "booking.py")
            shutil.copyfile(ROOT / "booking" / ".gitignore", src / ".gitignore")
            shutil.copyfile(ROOT / "booking" / "requirements.lock", src / "requirements.lock")
            seed(staging / "exam", src, ("candidate",))

            (staging / "collab").rename(work / "collab")
            (staging / "exam").rename(work / "exam")
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        print(f"Не удалось подготовить лаборатории: {exc}", file=sys.stderr)
        return 2
    print("Готово: work/collab/alpha, work/collab/beta и work/exam/candidate.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
