# foesline.py <parts…>: from `foesfit.cjs i/4 lines`: how much more (or less) an order has to stand so that the casts of foes.js are as hard as what they take the place of.
# A line through all runs of a stage and its neighbours of the same cast (three on either side, the nearer the heavier): how far they got, by the logarithm of `tough`; old and new share the slope.
import sys, math
R = {}
for f in sys.argv[1:]:
    for l in open(f):
        p = l.split()
        if len(p) == 8: R.setdefault(int(p[0]), []).append((int(p[1]), float(p[2]), float(p[3]), int(p[4])))
def fit(n, reach=3, col=2):
    rows = []
    for m in range(n - reach, n + reach + 1):
        if m not in R or (m - 1) // 10 != (n - 1) // 10: continue
        w = 1 - abs(m - n) / (reach + 1)
        for r in R[m]: rows.append((w, r[0], r[1], r[2]))
    # score = a_old + d*new + b*x, weighted least squares
    import itertools
    A = [[0.0] * 3 for _ in range(3)]; B = [0.0] * 3
    for w, new, x, s in rows:
        v = (1, new, x)
        for i, j in itertools.product(range(3), repeat=2): A[i][j] += w * v[i] * v[j]
        for i in range(3): B[i] += w * v[i] * s
    for i in range(3):
        p = A[i][i]
        for j in range(i + 1, 3):
            q = A[j][i] / p; A[j] = [a - q * b for a, b in zip(A[j], A[i])]; B[j] -= q * B[i]
    X = [0.0] * 3
    for i in (2, 1, 0): X[i] = (B[i] - sum(A[i][j] * X[j] for j in range(i + 1, 3))) / A[i][i]
    a, d, b = X; res = sum(w * (s - a - d * new - b * x) ** 2 for w, new, x, s in rows) / sum(w for w, *_ in rows); eff = sum(w for w, *_ in rows) / 4
    return math.exp(max(-1.6, min(1.6, d / -b))), math.sqrt(res / eff) / -b, b
if __name__ == '__main__':
    out = []
    for n in range(1, 101):
        if n not in R: out.append(1); continue
        by, err, b = fit(n); out.append(float(f'{by:.3g}'))
        old = [r for r in R[n] if not r[0]]; new = [r for r in R[n] if r[0]]
        print(n, 'x%.2f' % by, '+-%.2f' % err, 'slope %.2f' % b, 'won %d %d of %d' % (sum(r[3] for r in old), sum(r[3] for r in new), len(old)), file=sys.stderr)
    print(out)
