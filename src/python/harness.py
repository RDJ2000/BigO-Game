import json
from runtime import Array, HashMap, HashSet, Stack, Deque, Heap, Counter

RUNTIME_NAMES = {
    "Array": Array,
    "HashMap": HashMap,
    "HashSet": HashSet,
    "Stack": Stack,
    "Deque": Deque,
    "Heap": Heap,
}


def wrap_arg(v):
    if isinstance(v, list):
        return Array(v)
    return v


def deserialize(args):
    return [wrap_arg(a) for a in args]


def normalize(v):
    if isinstance(v, Array):
        return [normalize(x) for x in v.to_list()]
    if isinstance(v, (list, tuple)):
        return [normalize(x) for x in v]
    return v


def run_tests(solve, tests):
    for t in tests:
        Counter.reset()
        args = deserialize(t["args"])
        try:
            got = solve(*args)
        except Exception as e:
            return {
                "passed": False,
                "failing": t,
                "got": None,
                "error": f"{type(e).__name__}: {e}",
            }
        got_n = normalize(got)
        expect_n = normalize(t["expect"])
        if got_n != expect_n:
            return {"passed": False, "failing": t, "got": got_n, "error": None}
    return {"passed": True}


MAX_TRACE_EVENTS = 500


def run_trace(solve, tests):
    """Replays the first test case with tracing on, for the circuit-reveal
    animation. Uses the smallest, most illustrative input rather than the
    scaling sizes, so a player can watch every operation happen."""
    t = tests[0]
    Counter.reset()
    Counter.trace_enabled = True
    try:
        args = deserialize(t["args"])
        solve(*args)
    except Exception:
        return []
    finally:
        Counter.trace_enabled = False
    return Counter.trace[:MAX_TRACE_EVENTS]


def run_scaling(solve, generator_src, sizes):
    points = []
    for n in sizes:
        scope = {"n": n}
        exec(generator_src, scope, scope)
        args = deserialize(scope["args"])
        Counter.reset()
        solve(*args)
        points.append({
            "n": n,
            "ops": Counter.ops,
            "space": Counter.peak_space,
        })
    return points


def execute(source, tests_json, scaling_json):
    tests = json.loads(tests_json)
    scaling = json.loads(scaling_json)

    scope = dict(RUNTIME_NAMES)
    exec(source, scope, scope)
    solve = scope.get("solve")
    if solve is None:
        return json.dumps({
            "tests": {"passed": False, "failing": None, "got": None,
                       "error": "No solve() function defined."},
            "points": [],
        })

    test_result = run_tests(solve, tests)
    if not test_result["passed"]:
        return json.dumps({"tests": test_result, "points": []})

    points = run_scaling(solve, scaling["generator"], scaling["sizes"])
    trace = run_trace(solve, tests)
    return json.dumps({"tests": test_result, "points": points, "trace": trace})
