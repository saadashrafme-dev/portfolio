---
title: Keep tomorrow out of the training set
category: Machine Learning
image: /blog-split.webp
status: example
summary: Why a date boundary changes how you evaluate a forecast.
---
## Start with the decision

Imagine predicting Monday demand on Sunday evening. A weekly total calculated on Friday contains information unavailable at prediction time. Randomly splitting rows can obscure this mistake.

## Replay the timeline

Choose a cutoff. Fit transformations on earlier data and test on the next week. Advance the cutoff and repeat. For every feature, record when its value first became available. A late report can introduce leakage even when its event timestamp precedes the cutoff.