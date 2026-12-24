---
title: What a rolling mean can hide
category: Data Science
image: /blog-windows.webp
status: example
summary: Follow a single spike through two smoothing windows.
---
## The disappearing peak

Consider a sensor that reads zero except for one reading of 30. A trailing mean over three readings peaks at 10. Over ten readings it peaks at just 3. Both displays describe the same event.

## Keep the evidence

Plot the raw series behind the trend. If a brief spike matters, show the maximum in each interval alongside the mean. Label the window in units of time when the sampling interval is constant.