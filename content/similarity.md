---
title: When direction matters more than distance
category: Machine Learning
status: example
featured: true
image: /blog-similarity.webp
summary: A two-vector example explains what cosine similarity keeps and what it discards.
---
## Compare two vectors

Take two documents with word counts $(1,2)$ and $(3,6)$. The second has three times as many words, but the proportions match exactly. If proportions are the signal, we can compare directions using cosine similarity.

$$
s(a,b)=\frac{a\cdot b}{\|a\|\|b\|}
$$

## Try it in Python

```python
from math import hypot

def cosine(a, b):
    scale = hypot(*a) * hypot(*b)
    if not scale:
        raise ValueError("Undefined for a zero vector")
    return sum(x*y for x,y in zip(a,b,strict=True)) / scale

print(cosine([1, 2], [3, 6]))
```

## Interpret the score

| Second vector | Similarity to (1, 2) |
| --- | --- |
| (3, 6) | 1 |
| (2, -1) | 0 |

Repeated text can inflate counts without changing direction. If document length matters, keep it as a separate feature.

## References

[Python math functions](https://docs.python.org/3/library/math.html#math.hypot)