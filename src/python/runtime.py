import math
from collections import deque
import heapq


class Counter:
    ops = 0
    peak_space = 0
    _live = 0

    @classmethod
    def reset(cls):
        cls.ops = 0
        cls.peak_space = 0
        cls._live = 0

    @classmethod
    def tick(cls, k=1):
        cls.ops += k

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
        self._d = list(data or [])
        Counter.alloc(len(self._d))

    def get(self, i):
        Counter.tick()
        return self._d[i]

    def set(self, i, v):
        Counter.tick()
        self._d[i] = v

    def append(self, v):
        Counter.tick()
        Counter.alloc()
        self._d.append(v)

    def __len__(self):
        return len(self._d)

    def to_list(self):
        return list(self._d)


class HashMap:
    def __init__(self):
        self._d = {}

    def get(self, k, default=None):
        Counter.tick()
        return self._d.get(k, default)

    def set(self, k, v):
        Counter.tick()
        if k not in self._d:
            Counter.alloc()
        self._d[k] = v

    def has(self, k):
        Counter.tick()
        return k in self._d

    def remove(self, k):
        Counter.tick()
        if k in self._d:
            Counter.free()
            del self._d[k]

    def __len__(self):
        return len(self._d)


class HashSet:
    def __init__(self):
        self._s = set()

    def add(self, v):
        Counter.tick()
        if v not in self._s:
            Counter.alloc()
        self._s.add(v)

    def has(self, v):
        Counter.tick()
        return v in self._s

    def remove(self, v):
        Counter.tick()
        if v in self._s:
            Counter.free()
            self._s.discard(v)

    def __len__(self):
        return len(self._s)


class Stack:
    def __init__(self):
        self._d = []

    def push(self, v):
        Counter.tick()
        Counter.alloc()
        self._d.append(v)

    def pop(self):
        Counter.tick()
        Counter.free()
        return self._d.pop()

    def peek(self):
        Counter.tick()
        return self._d[-1]

    def empty(self):
        return len(self._d) == 0

    def __len__(self):
        return len(self._d)


class Deque:
    def __init__(self):
        self._d = deque()

    def push_back(self, v):
        Counter.tick()
        Counter.alloc()
        self._d.append(v)

    def push_front(self, v):
        Counter.tick()
        Counter.alloc()
        self._d.appendleft(v)

    def pop_back(self):
        Counter.tick()
        Counter.free()
        return self._d.pop()

    def pop_front(self):
        Counter.tick()
        Counter.free()
        return self._d.popleft()

    def peek_back(self):
        Counter.tick()
        return self._d[-1]

    def peek_front(self):
        Counter.tick()
        return self._d[0]

    def empty(self):
        return len(self._d) == 0

    def __len__(self):
        return len(self._d)


class Heap:
    def __init__(self):
        self._h = []

    def _log_cost(self):
        n = max(1, len(self._h))
        return max(1, math.ceil(math.log2(n + 1)))

    def push(self, v):
        Counter.tick(self._log_cost())
        Counter.alloc()
        heapq.heappush(self._h, v)

    def pop(self):
        cost = self._log_cost()
        Counter.tick(cost)
        Counter.free()
        return heapq.heappop(self._h)

    def peek(self):
        Counter.tick()
        return self._h[0]

    def empty(self):
        return len(self._h) == 0

    def __len__(self):
        return len(self._h)
