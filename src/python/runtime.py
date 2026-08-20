import math
from collections import deque
import heapq


def to_trace_value(v):
    """Makes a value JSON-safe for the trace. Nested tracked structures
    become a {"__ref__": id} pointer instead of being inlined, so the
    memory-reveal UI can render them as a link to another box rather than
    trying to recursively expand arbitrary nesting."""
    if isinstance(v, (Array, HashMap, HashSet, Stack, Deque, Heap)):
        return {"__ref__": v._id}
    if isinstance(v, (tuple, list)):
        return [to_trace_value(x) for x in v]
    return v


class Counter:
    ops = 0
    peak_space = 0
    _live = 0

    # Tracing powers the memory-reveal animation: a chronological log of
    # operation events (which structure, which method, what values), one per
    # method call, independent of the weighted op count used for scoring.
    trace_enabled = False
    trace = []
    _instance_counts = {}

    @classmethod
    def reset(cls):
        cls.ops = 0
        cls.peak_space = 0
        cls._live = 0
        cls.trace = []
        cls._instance_counts = {}

    @classmethod
    def register(cls, class_name):
        n = cls._instance_counts.get(class_name, 0) + 1
        cls._instance_counts[class_name] = n
        return f"{class_name}#{n}"

    @classmethod
    def tick(cls, k=1, struct=None, op=None, **extra):
        cls.ops += k
        if cls.trace_enabled and struct is not None:
            event = {"struct": struct, "op": op}
            for key, val in extra.items():
                event[key] = to_trace_value(val)
            cls.trace.append(event)

    @classmethod
    def log(cls, struct, op, **extra):
        """Records a trace event without counting it as a scored operation —
        for construction-time state (e.g. an Array's initial data) that the
        player didn't cause but the memory-reveal still needs to show."""
        if cls.trace_enabled:
            event = {"struct": struct, "op": op}
            for key, val in extra.items():
                event[key] = to_trace_value(val)
            cls.trace.append(event)

    @classmethod
    def alloc(cls, k=1):
        cls._live += k
        if cls._live > cls.peak_space:
            cls.peak_space = cls._live

    @classmethod
    def free(cls, k=1):
        cls._live -= k


class Array:
    def __init__(self, data=None):
        self._id = Counter.register("Array")
        self._d = list(data or [])
        Counter.alloc(len(self._d))
        if self._d:
            Counter.log(self._id, "init", value=self._d)

    def get(self, i):
        v = self._d[i]
        Counter.tick(struct=self._id, op="get", index=i, value=v)
        return v

    def set(self, i, v):
        Counter.tick(struct=self._id, op="set", index=i, value=v)
        self._d[i] = v

    def append(self, v):
        Counter.tick(struct=self._id, op="append", value=v)
        Counter.alloc()
        self._d.append(v)

    def __len__(self):
        return len(self._d)

    def to_list(self):
        return list(self._d)


class HashMap:
    def __init__(self):
        self._id = Counter.register("HashMap")
        self._d = {}

    def get(self, k, default=None):
        v = self._d.get(k, default)
        Counter.tick(struct=self._id, op="get", key=k, value=v, hit=k in self._d)
        return v

    def set(self, k, v):
        Counter.tick(struct=self._id, op="set", key=k, value=v)
        if k not in self._d:
            Counter.alloc()
        self._d[k] = v

    def has(self, k):
        result = k in self._d
        Counter.tick(struct=self._id, op="has", key=k, hit=result)
        return result

    def remove(self, k):
        Counter.tick(struct=self._id, op="remove", key=k)
        if k in self._d:
            Counter.free()
            del self._d[k]

    def __len__(self):
        return len(self._d)


class HashSet:
    def __init__(self):
        self._id = Counter.register("HashSet")
        self._s = set()

    def add(self, v):
        Counter.tick(struct=self._id, op="add", value=v)
        if v not in self._s:
            Counter.alloc()
        self._s.add(v)

    def has(self, v):
        result = v in self._s
        Counter.tick(struct=self._id, op="has", value=v, hit=result)
        return result

    def remove(self, v):
        Counter.tick(struct=self._id, op="remove", value=v)
        if v in self._s:
            Counter.free()
            self._s.discard(v)

    def __len__(self):
        return len(self._s)


class Stack:
    def __init__(self):
        self._id = Counter.register("Stack")
        self._d = []

    def push(self, v):
        Counter.tick(struct=self._id, op="push", value=v)
        Counter.alloc()
        self._d.append(v)

    def pop(self):
        v = self._d.pop()
        Counter.tick(struct=self._id, op="pop", value=v)
        Counter.free()
        return v

    def peek(self):
        v = self._d[-1]
        Counter.tick(struct=self._id, op="peek", value=v)
        return v

    def empty(self):
        return len(self._d) == 0

    def __len__(self):
        return len(self._d)


class Deque:
    def __init__(self):
        self._id = Counter.register("Deque")
        self._d = deque()

    def push_back(self, v):
        Counter.tick(struct=self._id, op="push_back", value=v)
        Counter.alloc()
        self._d.append(v)

    def push_front(self, v):
        Counter.tick(struct=self._id, op="push_front", value=v)
        Counter.alloc()
        self._d.appendleft(v)

    def pop_back(self):
        v = self._d.pop()
        Counter.tick(struct=self._id, op="pop_back", value=v)
        Counter.free()
        return v

    def pop_front(self):
        v = self._d.popleft()
        Counter.tick(struct=self._id, op="pop_front", value=v)
        Counter.free()
        return v

    def peek_back(self):
        v = self._d[-1]
        Counter.tick(struct=self._id, op="peek_back", value=v)
        return v

    def peek_front(self):
        v = self._d[0]
        Counter.tick(struct=self._id, op="peek_front", value=v)
        return v

    def empty(self):
        return len(self._d) == 0

    def __len__(self):
        return len(self._d)


class Heap:
    def __init__(self):
        self._id = Counter.register("Heap")
        self._h = []

    def _log_cost(self):
        n = max(1, len(self._h))
        return max(1, math.ceil(math.log2(n + 1)))

    def push(self, v):
        cost = self._log_cost()
        Counter.tick(cost, struct=self._id, op="push", value=v)
        Counter.alloc()
        heapq.heappush(self._h, v)

    def pop(self):
        cost = self._log_cost()
        v = heapq.heappop(self._h)
        Counter.tick(cost, struct=self._id, op="pop", value=v)
        Counter.free()
        return v

    def peek(self):
        v = self._h[0]
        Counter.tick(struct=self._id, op="peek", value=v)
        return v

    def empty(self):
        return len(self._h) == 0

    def __len__(self):
        return len(self._h)
