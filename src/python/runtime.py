import math
from collections import deque
import heapq


class Counter:
    ops = 0
    peak_space = 0
    _live = 0

    # Tracing powers the circuit-reveal animation: a chronological log of
    # {struct, op} events, one per method call, independent of the weighted
    # op count used for complexity scoring.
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
    def tick(cls, k=1, struct=None, op=None):
        cls.ops += k
        if cls.trace_enabled and struct is not None:
            cls.trace.append({"struct": struct, "op": op})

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

    def get(self, i):
        Counter.tick(struct=self._id, op="get")
        return self._d[i]

    def set(self, i, v):
        Counter.tick(struct=self._id, op="set")
        self._d[i] = v

    def append(self, v):
        Counter.tick(struct=self._id, op="append")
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
        Counter.tick(struct=self._id, op="get")
        return self._d.get(k, default)

    def set(self, k, v):
        Counter.tick(struct=self._id, op="set")
        if k not in self._d:
            Counter.alloc()
        self._d[k] = v

    def has(self, k):
        Counter.tick(struct=self._id, op="has")
        return k in self._d

    def remove(self, k):
        Counter.tick(struct=self._id, op="remove")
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
        Counter.tick(struct=self._id, op="add")
        if v not in self._s:
            Counter.alloc()
        self._s.add(v)

    def has(self, v):
        Counter.tick(struct=self._id, op="has")
        return v in self._s

    def remove(self, v):
        Counter.tick(struct=self._id, op="remove")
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
        Counter.tick(struct=self._id, op="push")
        Counter.alloc()
        self._d.append(v)

    def pop(self):
        Counter.tick(struct=self._id, op="pop")
        Counter.free()
        return self._d.pop()

    def peek(self):
        Counter.tick(struct=self._id, op="peek")
        return self._d[-1]

    def empty(self):
        return len(self._d) == 0

    def __len__(self):
        return len(self._d)


class Deque:
    def __init__(self):
        self._id = Counter.register("Deque")
        self._d = deque()

    def push_back(self, v):
        Counter.tick(struct=self._id, op="push_back")
        Counter.alloc()
        self._d.append(v)

    def push_front(self, v):
        Counter.tick(struct=self._id, op="push_front")
        Counter.alloc()
        self._d.appendleft(v)

    def pop_back(self):
        Counter.tick(struct=self._id, op="pop_back")
        Counter.free()
        return self._d.pop()

    def pop_front(self):
        Counter.tick(struct=self._id, op="pop_front")
        Counter.free()
        return self._d.popleft()

    def peek_back(self):
        Counter.tick(struct=self._id, op="peek_back")
        return self._d[-1]

    def peek_front(self):
        Counter.tick(struct=self._id, op="peek_front")
        return self._d[0]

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
        Counter.tick(self._log_cost(), struct=self._id, op="push")
        Counter.alloc()
        heapq.heappush(self._h, v)

    def pop(self):
        cost = self._log_cost()
        Counter.tick(cost, struct=self._id, op="pop")
        Counter.free()
        return heapq.heappop(self._h)

    def peek(self):
        Counter.tick(struct=self._id, op="peek")
        return self._h[0]

    def empty(self):
        return len(self._h) == 0

    def __len__(self):
        return len(self._h)
