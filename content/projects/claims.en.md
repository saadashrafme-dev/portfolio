## The problem: prevent avoidable medical-claim rejections

In U.S. medical billing, an electronic claim can fail an initial validation check before the insurer adjudicates it. For example, an incomplete required field may cause a claim to be returned for correction. That is different from a denial after the payer evaluates coverage and other policy conditions. The [CMS electronic health care claims resource](https://www.cms.gov/medicare/coding-billing/electronic-billing/electronic-healthcare-claims) explains the electronic submission context.

At CareCloud, billing specialists had to identify potentially problematic claims manually. I built a classification system to **flag claims likely to be rejected before submission**, allowing specialists to focus their review where it matters most. The model was not a replacement for billing rules or professional judgment. Beyond model development, my documented engineering work at CareCloud included gathering requirements from clinic staff, writing technical specifications, automating billing steps using n8n and running user-acceptance tests before releases. Those responsibilities link the model to the daily billing workflow, rather than treating accuracy as the only deliverable.

| Engineering requirement | Solution |
| --- | --- |
| Identify risky claims before submission | Natural language processing (NLP) and supervised classification |
| Learn from historical outcomes | Train on billing records with rejection labels |
| Reduce dependence on one classifier | Combine multiple models in an ensemble |
| Make scores useful to staff | Prioritize a human review queue |
| Avoid unsafe automatic corrections | Keep final billing decisions with authorized specialists |

## Data and the pre-submission information boundary

I trained multiple NLP classifiers using **200,000 billing records**. The target was rejection risk, with $y=1$ for rejection and $y=0$ otherwise. A robust dataset for this task needs a precise definition of when each feature becomes available and when the rejection outcome is recorded.

| Candidate input | Engineering rationale |
| --- | --- |
| Billing description or short text field | Text patterns can signal inconsistencies |
| Completeness of required fields | Missing-field indicators encode structural issues |
| Known codes and categorical attributes | May capture different claim types and review patterns |
| Historical outcome | Used as a supervised label, never as a feature for the same claim |
| Post-submission rejection reason | Exclude from the pre-submission feature set |

These are representative feature-design options, not a released schema of CareCloud's internal dataset. The original source tables, exact features and trained model artifacts are not available for public inspection.

![Conceptual rejection-risk pipeline: historical claims, incoming records, feature extraction, model ensemble, review queue and outcome monitoring.](/case-claims-architecture.svg)

*Engineering reconstruction of the documented workflow. The feature algorithms, voting rule and monitoring blocks illustrate possible implementation choices, not a recovered internal architecture.*

## Turning billing text into numerical features

A text classifier must transform strings into a vector. One interpretable option is term frequency–inverse document frequency (TF-IDF). Common words contribute less than terms that help distinguish documents. For a simplified unnormalized variant with smoothed IDF:

$$
x_{d,t}=\mathrm{tf}(t,d)\left[1+\ln\frac{1+N}{1+\mathrm{df}(t)}\right]
$$

Here $N$ is the number of training documents, $\mathrm{df}(t)$ counts those containing term $t$, and $\mathrm{tf}(t,d)$ is the term count within document $d$.

Suppose a fictional training corpus has 100 documents, the token "incomplete" occurs in 10 of them, and a new claim contains it twice. Its unnormalized feature value is:

$$
2\left[1+\ln\frac{101}{11}\right]\approx6.43
$$

A production vectorizer commonly normalizes the entire document vector, so its final coordinate may differ. Word and character n-grams are useful alternatives when abbreviations, misspellings or multiword phrases matter. The [scikit-learn text feature documentation](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) describes these representations.

## Choosing classification models and combining predictions

The project used multiple NLP classifiers. The exact model types, tuning parameters and ensemble fusion rule are not documented publicly. A reproducible design could compare these alternatives:

| Candidate model | Why evaluate it? |
| --- | --- |
| Logistic regression | Fast and interpretable linear baseline for sparse text |
| Calibrated linear SVM | Handles high-dimensional sparse text and margins |
| Gradient-boosted trees | Captures nonlinear interactions in structured features |
| Transformer encoder | Learns contextual text representations, at greater computational cost |

A logistic classifier computes a linear logit and maps it to a probability via the sigmoid function.

$$
z=w^\top x+b,\qquad p(y=1\mid x)=\frac{1}{1+e^{-z}}
$$

When probabilities are suitable for combination, one possible fusion is weighted soft voting:

$$
s(x)=\sum_{m=1}^{M}\alpha_m p_m(y=1\mid x),\qquad \alpha_m\geq0,\quad\sum_m\alpha_m=1
$$

| Illustrative classifier | Score | Weight | Contribution |
| --- | ---: | ---: | ---: |
| Model A | 0.80 | 0.35 | 0.28 |
| Model B | 0.55 | 0.40 | 0.22 |
| Model C | 0.60 | 0.25 | 0.15 |
| Ensemble | | 1.00 | 0.65 |

At a review threshold of 0.50, the combined score of 0.65 triggers review. This is a worked synthetic example, not the project's actual coefficients or scores. Voting can reduce sensitivity to one model's errors, but only if diversity and validation support the combination. A score of 0.65 is not necessarily a calibrated 65% event probability.

## Model evaluation: what the reported accuracy means

The NLP ensemble achieved **around 90% test accuracy**, as reported in my project documentation. The exact test-set size, measured precision, recall and operating threshold are not publicly documented. Accuracy alone cannot tell a reviewer how often risky claims will be missed.

For the positive class (rejection), the essential quantities are:

$$
\mathrm{Accuracy}=\frac{TP+TN}{TP+TN+FP+FN}
$$

$$
\mathrm{Precision}=\frac{TP}{TP+FP},\qquad \mathrm{Recall}=\frac{TP}{TP+FN}
$$

$$
F_1=\frac{2\,\mathrm{Precision}\,\mathrm{Recall}}{\mathrm{Precision}+\mathrm{Recall}}
$$

Consider a **synthetic** evaluation batch of 1,000 claims with 120 actual rejections. At threshold 0.50:

| Actual outcome / decision | Flag for review | Not flagged |
| --- | ---: | ---: |
| Rejected | 90 (TP) | 30 (FN) |
| Not rejected | 50 (FP) | 830 (TN) |

The hypothetical accuracy is $920/1000=92\%$, precision is $90/140\approx64.3\%$, recall is $90/120=75\%$, and F1 is about 69.2%. A model that never flags anything reaches 88% accuracy in this sample dataset, despite catching none of the rejections. This motivates measuring the positive class rather than celebrating accuracy in isolation.

To illustrate how I would quantify progress, compare a hypothetical single-model baseline and an improved ensemble on the **same synthetic batch**, both at a threshold of 0.50:

| Editable example metric | Baseline: single model | Improved: ensemble | Change |
| --- | ---: | ---: | ---: |
| True positives | 72 | 90 | +18 |
| False positives | 72 | 50 | -22 |
| False negatives | 48 | 30 | -18 |
| True negatives | 808 | 830 | +22 |
| Accuracy | 88.0% | 92.0% | +4.0 pp |
| Precision | 50.0% | 64.3% | +14.3 pp |
| Recall | 60.0% | 75.0% | +15.0 pp |
| F1 | 54.5% | 69.2% | +14.7 pp |

This worked evaluation example demonstrates the specific improvement we want: more actual rejections caught, fewer unnecessary flags, and less review work. Percentage-point changes (pp) are differences between metric percentages.

![Synthetic model evaluation dashboard showing a 1000-record confusion matrix, 92% accuracy, 64.3% precision, 75% recall and 69.2% F1.](/case-claims-evaluation.svg)

*Evaluation dashboard for the worked 1,000-claim comparison above.*

## Choosing a threshold for real review capacity

Many insurers and claim types have different rejection rates. A classifier must support a clear operating policy: too low a threshold can overwhelm the review team; too high a threshold can miss meaningful risks. In this synthetic dataset, changing the threshold could give the following coherent scenarios.

| Threshold | Review queue | Rejections caught | Recall | Precision |
| ---: | ---: | ---: | ---: | ---: |
| 0.30 | 228 | 108 | 90.0% | 47.4% |
| 0.50 | 140 | 90 | 75.0% | 64.3% |
| 0.70 | 86 | 66 | 55.0% | 76.7% |

$$
\text{Review rate}=\frac{TP+FP}{N}
$$

At threshold 0.50, 140 of 1,000 claims enter the hypothetical queue: a 14% review rate. If the team has capacity for 100 reviews, the 0.70 threshold fits this example, while losing 24 caught rejections relative to 0.50. Actual thresholds should be tuned on validation data using real workloads and approved costs. A calibration curve can test whether predicted probabilities reflect observed frequencies.

## From model output to a billing-review dashboard

A specialist needs a defined action, not merely a probability. One suitable interface would sort claims by risk score, show a non-sensitive claim identifier and the reason a record needs attention, and let staff record their review outcome. Any explanation must distinguish known field-validation failures from model-derived signals.

![Original fictional claims operations dashboard with a risk-ranked review queue, sample claim IDs, scores, review status and an example threshold.](/case-claims-dashboard.svg)

*Illustrative review dashboard with sample records, scores and review status.*

![Earlier dashboard concept showing a fictional billing overview.](/claims-overview.webp)

*Dashboard concept: billing overview.*

![Earlier dashboard concept showing fictional claim-level details.](/claims-detail.webp)

*Dashboard concept: claim-level review.*

The reviewer can compare the source record with the claim and decide whether to correct a field, request clarification or proceed. The model's flag changes the **priority**, not the invoice, coverage decision or claim submission status.

## Avoiding leakage and evaluating generalization

A model can seem excellent if it inadvertently sees information from the future. For example, the payer's final rejection codes cannot be used to predict rejection before a claim has been sent.

| Risk | Recommended validation safeguard |
| --- | --- |
| Same claim resubmitted in different partitions | Group versions of a claim before splitting |
| Feature derived from rejection response | Enforce a pre-submission timestamp cutoff |
| Vectorizer trained on test documents | Fit all transforms exclusively on training data |
| Changes in billing rules or claim mix | Evaluate on a later period; monitor drift |
| Threshold chosen on the test set | Tune on validation data; reserve a final holdout |

A chronological or grouped split can better approximate future use than randomly splitting near-duplicate records. Class-specific metrics, calibration and performance across claim categories should be tracked. The [scikit-learn leakage guidance](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage) describes why preprocessing and model fitting must respect the train/test boundary. These are engineering safeguards I would verify before making stronger external performance claims; the original split manifests are not public.

## Latency, scalability and monitoring

A pre-submission service should score a record quickly enough to keep the specialist's workflow responsive. A useful engineering decomposition is:

$$
T_{\mathrm{request}}=T_{\mathrm{input}}+T_{\mathrm{features}}+T_{\mathrm{models}}+T_{\mathrm{fusion}}+T_{\mathrm{response}}
$$

Features can be computed once and reused for all models where appropriate; independent classifiers can sometimes run concurrently. Caching immutable vocabulary and loading models once at service startup avoids repeated work. If parallel models dominate the request, their combined wall-clock contribution can approach the slowest model's latency plus scheduling overhead, rather than the sum of inference times.

Monitor median and 95th-percentile end-to-end response latency, throughput, queue size, score drift and model version. A timeout should fall back to ordinary authorized review rather than silently treating a failed prediction as safe. A hypothetical benchmark makes the optimization concrete. Suppose a baseline recomputes features and runs models inefficiently while a revised version reuses features and avoids unnecessary sequential work:

| Synthetic per-request budget | Before | After |
| --- | ---: | ---: |
| Input | 15 ms | 15 ms |
| Feature extraction | 30 ms | 15 ms |
| Model computation | 55 ms | 35 ms |
| Fusion | 10 ms | 5 ms |
| Response | 10 ms | 10 ms |
| Total | 120 ms | 80 ms |

The example time reduction is $(120-80)/120=33.3\%$, equivalent to a $1.5\times$ speedup. These figures form an example latency budget, not a measured benchmark.

## Results, responsibility and references

| Evidence category | What is known |
| --- | --- |
| Dataset scale | 200,000 billing records |
| Modeling approach | Multiple NLP classifiers combined in an ensemble |
| Model result | Reported test accuracy around 90% |
| Operating outcome | Risk flags help billing specialists prioritize review |
| Not established by public evidence | Exact classifier types, split sizes, precision, recall, latency, financial savings |

Handling medical billing data also requires appropriate access controls, restricted logs, encrypted transfers, careful retention and authorized use. For public demonstrations, I used entirely fictional examples rather than releasing real records; actual deployments require a privacy and security assessment. See [HHS guidance on de-identification](https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html).

The important lesson was that a model can help before a claim goes out, but trustworthy engineering includes the surrounding process: reliably timed inputs, validated models, an interpretable review queue and human control.

**Open research papers on the methods illustrated here** (not evidence that these exact algorithms were used in the original implementation):

- Thorsten Joachims (1998), [Text Categorization with Support Vector Machines](https://www.cs.cornell.edu/people/tj/publications/joachims_98a.pdf). Demonstrates why sparse high-dimensional text features can work well with support vector classifiers.
- Thomas G. Dietterich (2000), [Ensemble Methods in Machine Learning](https://web.engr.oregonstate.edu/~tgd/publications/mcs-ensembles.pdf). Explains classifier diversity and mechanisms by which ensembles may improve on single models.
- Guo et al. (2017), [On Calibration of Modern Neural Networks](https://proceedings.mlr.press/v70/guo17a.html). Shows why confidence calibration is an important separate problem; a model score is not automatically a reliable probability.

Further technical references: [classification evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics), [ensemble methods and voting](https://scikit-learn.org/stable/modules/ensemble.html#voting-classifier), and [probability calibration](https://scikit-learn.org/stable/modules/calibration.html).
