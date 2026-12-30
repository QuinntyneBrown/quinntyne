import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import site_loop as loop


class Controller(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        home = patch.object(loop, "HOME", Path(directory.name))
        home.start()
        self.addCleanup(home.stop)
        self.slug = loop.sites("HEAD")[0]

    def test_external_graph_and_no_deployment(self):
        for phase in "K A PS PW KQ B CS CW D F KR".split():
            state = dict(phase=phase, owner=loop.WORKSPACE, discovery="id", discoveryData={},
                         issue="open", audits={"site": {}, "workspace": {}})
            payload = loop.render(self.slug, state)
            definition = payload["definition"]
            self.assertTrue(definition["externalOnly"])
            self.assertFalse(definition.get("localOnly"))
            if phase[0] == "C":
                self.assertTrue(definition["cards"][1]["prompt"].startswith(
                    loop.template("C")["cards"][1]["prompt"]))
            else:
                self.assertIn("Never deploy live", definition["cards"][0]["prompt"])
            self.assertNotIn("E ·", definition["title"])
            supplied = {item["name"] for item in payload["values"]}
            for param in definition["parameters"]:
                self.assertTrue(param.get("defaultValue") or param["name"] in supplied)

    def test_lost_response_reconciles_same_run(self):
        state = dict(phase="K")
        api = Mock()
        api.request.side_effect = TimeoutError()
        saved = []
        with self.assertRaises(TimeoutError):
            loop.dispatch(api, self.slug, state, lambda: saved.append(state["run"]))
        self.assertEqual(saved, [state["run"]])
        api.request.side_effect = None
        api.request.return_value = dict(id=state["run"], definition={"externalOnly": True}, status="Running")
        loop.poll(api, self.slug, state, "sha", "origin")
        api.request.assert_called_with("/workflows/" + saved[0])
        self.assertNotIn("pending", state)

    def test_peer_disconnect_and_shared_writer(self):
        peers = []
        api = Mock()
        def request(path, body=None):
            return {"/node": {"nodeId": "origin"}, "/peers": peers,
                    "/workflows?active=true": [], "/workflows": {}}[path]
        api.request.side_effect = request
        states = {s: dict(phase="PW", discovery="id", discoveryData={}) for s in loop.sites("HEAD")}
        loop.tick(api, states, "HEAD", lambda: None)
        self.assertFalse(any("run" in s for s in states.values()))
        peers.append(dict(status="online", name="peer", accepting=True, totalSlots=3, freeSlots=3))
        loop.tick(api, states, "HEAD", lambda: None)
        self.assertEqual(sum("run" in s for s in states.values()), 1)

    def test_repairs_bound_and_resume_only_failed(self):
        state = dict(phase="PS")
        for count in range(3):
            state["phase"] = "PS"
            loop.failure(state, self.slug, {"id": "run"}, "broken", "sha", [{"jobId": "failed"}])
            self.assertEqual(state["phase"], "F" if count < 2 else "parked")
        self.assertEqual(state["resume"]["steps"], [dict(jobId="failed")])

    def test_full_cycle_with_external_artifacts(self):
        sha = loop.git("rev-parse", "HEAD")
        checks = "contentManagement publishing applicationTests isolation npmTest siteParity workspaceParity"
        outputs = {
            "kickoff.json": dict(slug=self.slug, sha=sha, issue=None, gaps=[]),
            "contract.json": {"version": 1}, "coverage.json": {"routes": ["/"]},
            "verification.json": dict(complete=True, sha=sha, cases=1, differentPixels=0, missing=0),
            "verdict.json": dict(sha=sha, slug=self.slug, passed=True, openIssues=[],
                                 checks=dict.fromkeys(checks.split(), True)),
        }
        state = {"phase": "K"}
        with patch.object(loop, "artifacts", return_value=({"report.html", "screenshots.zip"}, outputs.get)):
            for phase in "K A PS PW KQ CS CW D".split():
                self.assertEqual(state["phase"], phase)
                state["phase"] = loop.transition(None, {"id": phase}, self.slug, state, sha)
        self.assertEqual(state["phase"], "done")
        self.assertEqual(state["verified"], sha)
        self.assertEqual(set(state["audits"]), {"CS", "CW"})

    def test_new_main_invalidates_completion(self):
        sha = loop.git("rev-parse", "HEAD")
        api = Mock()
        api.request.side_effect = lambda path: {"/node": {"nodeId": "origin"}, "/peers": []}[path]
        states = {s: dict(phase="done", verified="0" * 40) for s in loop.sites(sha)}
        with patch.object(loop, "current", return_value=False):
            self.assertFalse(loop.tick(api, states, sha, lambda: None))
        self.assertEqual({s["phase"] for s in states.values()}, {"KQ"})

    def test_integrated_tip_and_parity(self):
        sha = loop.git("rev-parse", "HEAD")
        self.assertTrue(loop.current(sha, sha, ["scripts"]))
        self.assertFalse(loop.current("bad", sha, ["scripts"]))
        audit = dict(complete=True, cases=2, differentPixels=0, missing=0)
        loop.check_audit(audit)
        for change in [dict(complete=False), dict(cases=0), dict(differentPixels=1), dict(missing=1)]:
            with self.assertRaises(loop.Gap):
                loop.check_audit({**audit, **change})
        verdict = dict(slug=self.slug, passed=True, openIssues=[], sha=sha,
                       checks=dict(contentManagement=True, publishing=True, applicationTests=True,
                                   isolation=True, npmTest=True, siteParity=True, workspaceParity=True))
        loop.check_verdict(verdict, self.slug, sha)
        with self.assertRaises(loop.Gap):
            loop.check_verdict(verdict, self.slug, "new tip")
        verdict["checks"]["npmTest"] = False
        with self.assertRaises(loop.Gap):
            loop.check_verdict(verdict, self.slug, sha)


if __name__ == "__main__":
    unittest.main()
