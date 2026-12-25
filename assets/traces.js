// The daily trace: short Python 3 programs that each print one line. `why` explains the answer, `see` links the lesson.
// Everyone gets the same one on the same day (Engage.traceOf). tests/engage.test.js runs each one if Python is installed.
(function (root) {
  const L = { bits: ['01-bits-and-bytes.html', 'Bits and bytes'], prog: ['04-values-and-control-flow.html', 'Values and control flow'], fn: ['05-functions.html', 'Functions'], hof: ['06-higher-order-functions.html', 'Higher-order functions'], rec: ['07-recursion.html', 'Recursion'], data: ['08-data-abstraction.html', 'Data abstraction'], obj: ['09-objects.html', 'Objects'], big: ['11-big-o.html', 'Big-O'], lin: ['12-linear-structures.html', 'Linear structures'], hash: ['13-hash-tables.html', 'Hash tables'], sort: ['14-sorting.html', 'Sorting'], tree: ['15-trees.html', 'Trees and heaps'], graph: ['16-graphs.html', 'Graphs'], dp: ['18-dynamic-programming.html', 'Dynamic programming'] };
  const T = (see, code, answer, why) => ({ see: L[see], code: code.trim(), answer, why });
  const TRACES = [
    T('fn', `
def add(item, bag=[]):
    bag.append(item)
    return bag

add(1)
print(len(add(2)))`, '2', 'The default list is made once, when the function is defined, and both calls share it.'),
    T('data', `
a = [1, 2, 3]
b = a
b.append(4)
print(len(a))`, '4', '<code>b = a</code> copies the arrow, not the list. Both names point to one list.'),
    T('prog', `
total = 0
for n in range(1, 10, 3):
    total += n
print(total)`, '12', '<code>range(1, 10, 3)</code> gives 1, 4, 7. It stops before 10, so the sum is 12.'),
    T('prog', `
word = "stream"
print(word[1:4])`, 'tre', 'A slice starts at index 1 (the second letter) and stops before index 4.'),
    T('bits', `
print(6 & 3, 6 | 3, 6 ^ 3)`, '2 7 5', '6 is 110 and 3 is 011. AND keeps shared bits (010), OR keeps any (111), XOR keeps the ones that differ (101).'),
    T('hof', `
fs = [lambda: i for i in range(3)]
print([f() for f in fs])`, '[2, 2, 2]', 'Each lambda looks up <code>i</code> when it is called, and by then the loop has finished with <code>i</code> at 2.'),
    T('rec', `
def f(n):
    return 1 if n < 2 else f(n - 1) + f(n - 2)

print(f(5))`, '8', 'f(0) = f(1) = 1, then 2, 3, 5, 8: the Fibonacci numbers, starting one step along.'),
    T('prog', `
x = 5
while x > 1:
    x = x // 2 if x % 2 == 0 else 3 * x + 1
    if x == 8:
        break
print(x)`, '8', '5 → 16 → 8, and the loop breaks there.'),
    T('hash', `
d = {}
for ch in "banana":
    d[ch] = d.get(ch, 0) + 1
print(d["a"] - d["n"])`, '1', 'The dictionary counts letters: three a\'s, two n\'s.'),
    T('bits', `
print(0.1 + 0.2 == 0.3)`, 'False', 'None of the three is exact in binary, and the sum rounds to a slightly different number than 0.3 does.'),
    T('lin', `
stack = []
for ch in "abc":
    stack.append(ch)
print(stack.pop() + stack.pop())`, 'cb', 'A stack gives back the last thing in first: c, then b.'),
    T('data', `
row = [0] * 2
grid = [row] * 2
grid[0][0] = 7
print(grid[1][0])`, '7', 'Both rows of the grid are the same list, so a change through one shows through the other.'),
    T('fn', `
x = 1
def f():
    x = 2
f()
print(x)`, '1', 'The assignment inside <code>f</code> makes a new local <code>x</code>. The global one never changes.'),
    T('prog', `
print(-7 // 2, -7 % 2)`, '-4 1', 'Python rounds floor division down, to −4, and the remainder makes up the difference: −4 × 2 + 1 = −7.'),
    T('hof', `
nums = [3, 1, 2]
print(sorted(nums, key=lambda n: -n)[0])`, '3', 'Sorting by the negative puts the largest number first.'),
    T('obj', `
class Dog:
    tricks = []

a, b = Dog(), Dog()
a.tricks.append("sit")
print(len(b.tricks))`, '1', '<code>tricks</code> belongs to the class, so every dog shares one list.'),
    T('big', `
steps = 0
for i in range(5):
    for j in range(i):
        steps += 1
print(steps)`, '10', 'The inner loop runs 0, 1, 2, 3, 4 times. That is n(n − 1)/2, the usual shape of O(n²).'),
    T('prog', `
s = "abc"
s.upper()
print(s)`, 'abc', 'Strings never change in place. <code>upper()</code> returned a new string, and nothing kept it.'),
    T('rec', `
def g(s):
    return "" if not s else g(s[1:]) + s[0]

print(g("loop"))`, 'pool', 'Each call puts the first letter after the rest, reversed. The whole word comes back backward.'),
    T('hash', `
print(len({1, 1.0, True}))`, '1', 'All three are equal and have the same hash, so a set keeps only one of them.'),
    T('prog', `
n = 0
for c in "a1b22":
    if c.isdigit():
        n = n * 10 + int(c)
print(n)`, '122', 'Each digit shifts the number left one place and joins at the end: 1, 12, 122.'),
    T('bits', `
print(int("1011", 2) + 0x10)`, '27', '1011 in binary is 11, and 0x10 is 16.'),
    T('fn', `
def outer():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc

c = outer()
c()
print(c() + outer()())`, '3', '<code>c</code> remembers its own <code>n</code>, now 2. A fresh <code>outer()</code> starts again and returns 1.'),
    T('data', `
a = (1, [2, 3])
a[1].append(4)
print(len(a), len(a[1]))`, '2 3', 'The tuple can\'t swap its items, but the list inside it can still grow.'),
    T('sort', `
words = ["fig", "apple", "kiwi", "date"]
words.sort(key=len)
print(words[1])`, 'kiwi', 'By length: fig (3), then kiwi and date (4 each). The sort is stable, so kiwi stays ahead of date.'),
    T('lin', `
from collections import deque
q = deque([1, 2, 3])
q.append(q.popleft())
print(list(q))`, '[2, 3, 1]', 'The front item leaves and rejoins at the back, which is one turn of a round-robin queue.'),
    T('prog', `
x = 10
if x > 5:
    x = 3
if x < 5:
    x = 8
print(x)`, '8', 'These are two separate ifs. The first sets 3, so the second one also runs.'),
    T('hof', `
print(sum(n * n for n in range(5) if n % 2))`, '10', 'The odd numbers below 5 are 1 and 3, and 1 + 9 = 10.'),
    T('rec', `
def count(n):
    if n == 0:
        return 0
    return n % 2 + count(n // 2)

print(count(13))`, '3', 'It counts the 1 bits. 13 is 1101 in binary, which has three.'),
    T('obj', `
class A:
    def hi(self): return "A"
    def go(self): return self.hi()

class B(A):
    def hi(self): return "B"

print(B().go())`, 'B', '<code>go</code> comes from A, but <code>self</code> is a B, so <code>self.hi()</code> finds B\'s version.'),
    T('hash', `
d = {"a": 1, "b": 2}
d["a"] = 3
d["c"] = d.pop("b")
print(list(d.items())[-1])`, "('c', 2)", 'Updating a key keeps its place, and a new key goes at the end, holding the value popped from b.'),
    T('tree', `
import heapq
h = [5, 2, 8, 1]
heapq.heapify(h)
heapq.heappop(h)
print(h[0])`, '2', 'A min-heap keeps the smallest at the front. After 1 leaves, 2 is next.'),
    T('big', `
n, steps = 100, 0
while n > 1:
    n //= 2
    steps += 1
print(steps)`, '6', '100, 50, 25, 12, 6, 3, 1: six halvings. That is what O(log n) feels like.'),
    T('prog', `
nums = [1, 2, 3, 4]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)
print(nums)`, '[1, 3]', 'It works here by luck. Removing while looping skips the next item, and with [2, 4] the 4 would survive.'),
    T('fn', `
def f(x, *rest):
    return x + len(rest)

print(f(10, 20, 30))`, '12', '<code>x</code> takes 10. The star collects 20 and 30 into a tuple of length 2.'),
    T('data', `
a = [3, 1, 2]
b = sorted(a)
print(a[0], b[0])`, '3 1', '<code>sorted</code> returns a new list and leaves the old one alone.'),
    T('data', `
nums = [3, 1, 2]
nums = nums.sort()
print(nums)`, 'None', '<code>list.sort()</code> sorts in place and returns None, which then replaces the list.'),
    T('bits', `
print(1 << 10, 1023 >> 5)`, '1024 31', 'Shifting left ten places multiplies by 2¹⁰. Ten 1s shifted right by five leave five 1s: 31.'),
    T('hof', `
def twice(f):
    return lambda x: f(f(x))

print(twice(twice(lambda x: x + 3))(1))`, '13', '<code>twice(twice(f))</code> applies f four times: 1 + 4 × 3 = 13.'),
    T('graph', `
g = {"A": "BC", "B": "D", "C": "D", "D": ""}
seen, queue = ["A"], ["A"]
while queue:
    for n in g[queue.pop(0)]:
        if n not in seen:
            seen.append(n)
            queue.append(n)
print("".join(seen))`, 'ABCD', 'Breadth-first search visits everything one step away (B, C) before anything two steps away (D).'),
    T('prog', `
a, b = 1, 2
a, b = b, a + b
a, b = b, a + b
print(a, b)`, '3 5', 'The right side is worked out before either name changes: (1, 2), then (2, 3), then (3, 5).'),
    T('prog', `
print("5" * 3)`, '555', 'Multiplying a string repeats it. It is text, not the number 5.'),
    T('hash', `
s = set("hello")
print(len(s), "l" in s)`, '4 True', 'A set drops the repeated l: h, e, l, o.'),
    T('fn', `
def f():
    try:
        return "try"
    finally:
        print("finally", end=" ")

print(f())`, 'finally try', '<code>finally</code> runs on the way out, before the caller gets the value and prints it.'),
    T('rec', `
def h(n):
    return 0 if n == 0 else 2 * h(n - 1) + 1

print(h(5))`, '31', 'These are the moves for the Towers of Hanoi: 1, 3, 7, 15, 31, or 2ⁿ − 1.'),
    T('dp', `
ways = [1, 1]
for i in range(2, 7):
    ways.append(ways[i - 1] + ways[i - 2])
print(ways[6])`, '13', 'Each step reuses the two answers before it: 1, 1, 2, 3, 5, 8, 13.'),
    T('prog', `
print(bool("False"), bool(""))`, 'True False', 'Any string that isn\'t empty counts as true, whatever it says.'),
    T('obj', `
class P:
    def __init__(self, x): self.x = x
    def __eq__(self, o): return self.x == o.x

print(P(1) == P(1), P(1) is P(1))`, 'True False', '<code>==</code> calls <code>__eq__</code> and compares values. <code>is</code> asks whether they are one object, and they are two.'),
    T('data', `
a = [1, 2, 3, 4, 5]
print(a[-2:], a[::-1][0])`, '[4, 5] 5', 'A negative index counts from the end, and <code>[::-1]</code> is the list reversed.'),
    T('hof', `
pairs = list(zip([1, 2, 3], "ab"))
print(len(pairs), pairs[-1][0])`, '2 2', '<code>zip</code> stops at the shorter input, so the 3 is never used.'),
    T('big', `
count = 0
i = 1
while i < 50:
    for j in range(10):
        count += 1
    i *= 3
print(count)`, '40', '<code>i</code> is 1, 3, 9, 27, so the outer loop runs 4 times, with 10 inner steps each.'),
    T('sort', `
a = [4, 3, 2, 1]
swaps = 0
for i in range(4):
    for j in range(3 - i):
        if a[j] > a[j + 1]:
            a[j], a[j + 1] = a[j + 1], a[j]
            swaps += 1
print(swaps)`, '6', 'Bubble sort does one swap for each pair that is out of order. Here all 6 pairs are.'),
    T('prog', `
x = "7"
y = 3
print(x * y, int(x) * y)`, '777 21', 'The first repeats the text "7" three times. The second converts it to a number first.'),
    T('data', `
import copy
a = [[1], [2]]
b = copy.copy(a)
b[0].append(9)
b.append([3])
print(a)`, '[[1, 9], [2]]', 'A shallow copy makes a new outer list but shares the inner ones. The 9 shows through, and the new row doesn\'t.'),
    T('prog', `
for i in range(5):
    if i == 3:
        break
else:
    i = 99
print(i)`, '3', 'A loop\'s <code>else</code> runs only if the loop was never broken. This one broke at 3.'),
    T('bits', `
x = 200
y = (x + 100) % 256
print(y)`, '44', 'That is what an 8-bit counter does: 300 doesn\'t fit, so it wraps around to 300 − 256.'),
  ];
  if (typeof module !== 'undefined') module.exports = TRACES;
  else root.TRACES = TRACES;
})(this);
