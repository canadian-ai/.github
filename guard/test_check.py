import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

CHECK = Path(__file__).with_name("check.py").resolve()


class Integrity(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root = Path(d.name)
        self.git("init", "-q")

    def git(self, *args):
        subprocess.run(["git", "-c", "user.name=test", "-c", "user.email=test@example.invalid", *args],
                       cwd=self.root, check=True)

    def add(self, path, data):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        self.commit()

    def commit(self):
        self.git("add", "-f", ".")
        self.git("commit", "-qm", "fixture")

    def check(self, *args, ok=False):
        r = subprocess.run([sys.executable, "-I", str(CHECK), *args], cwd=self.root, capture_output=True)
        self.assertEqual(r.returncode, 0 if ok else 1, r.stderr)
        return r.stdout

    def test_snapshot_and_drift(self):
        self.add("README.md", b"ordinary repo")
        self.check(ok=True)
        self.add(".agents/skills/a/SKILL.md", b"local")
        self.check()
        self.add(".github/agent-skills.sha256", self.check("--snapshot", ok=True))
        self.check(ok=True)
        self.add(".agents/skills/a/SKILL.md", b"changed")
        self.check()

    def test_no_execution(self):
        self.add(".cursor/skills/a/run.sh", b"touch SHOULD_NOT_EXIST")
        self.check()
        self.check("--snapshot", ok=True)
        self.assertFalse((self.root / "SHOULD_NOT_EXIST").exists())

    def test_installers(self):
        for cmd in [b"npx -y skills@latest add foo/bar", b"bunx skills find react",
                    b"pnpm dlx skills install", b"npx convex ai-files install",
                    b"bash ~/.agents/skills/x/scripts/foo.sh"]:
            self.add("AGENTS.md", cmd)
            self.check("--snapshot")

    def test_iocs(self):
        for data in ["https://host.surge.sh", "host.surge\u2024sh", "dxgibudget.exe",
                     "icmhost.exe", "sample/evil-kit", "PRESET_GRAMMAR", "matrix-cache.bin"]:
            content = ('{"source":"' + data + '"}').encode()
            self.add("skills-lock.json", content)
            self.check("--snapshot")

    def test_windows_paths_and_local(self):
        self.add("skills/x/SKILL.md", b"safe")
        self.check("--local", "skills", ok=True)
        self.add("skills/x/node_modules/@tsconfig/strictest/index.js", b"status: ok")
        self.check("--local", "skills")
        self.check("--snapshot")
        self.check("--local", "missing")

    def test_symlink(self):
        os.symlink("/dev/null", self.root / ".claude")
        self.commit()
        self.check("--snapshot")
        self.check("--local", ".claude")

    def test_oversize(self):
        self.add(".codex/skills/payload", b"A" * (2**21+1))
        self.check("--snapshot")

    def test_binary(self):
        self.add("skills/x/data.zip", b"archive")
        self.check("--snapshot")

    def test_unchanged_inventory_cannot_hide_installer(self):
        self.add("package.json", b'{"scripts":{"postinstall":"npx skills add a/b"}}')
        self.check()

    def test_hostile_names(self):
        self.add(".agents/skills/line\n::warning::/SKILL.md", b"ok")
        self.assertNotIn(b"\n::warning", self.check("--snapshot", ok=True))
        self.check()


if __name__ == "__main__":
    unittest.main()
