## The problem: missed commitments after calls

A recorded support conversation may contain a promise that nobody turns into a tracked task. At CareCloud, I built Cirrus AI to help staff move from reviewing entire recordings to examining searchable transcripts, quality scores and assigned follow-ups. A callback mentioned at the end of a conversation should not disappear inside an audio file.

Across my CareCloud work, I gathered requirements directly from clinic staff, documented technical specifications and ran user acceptance tests before release. Cirrus addressed an operational problem rather than simply generating text from audio. The documented project connects recorded calls, automatic speech recognition (ASR), call quality scoring and task assignment. It reduced manual review work for staff. The architecture, dashboard concepts and worked calculations below show how that workflow operates.

| Problem | Solution |
| --- | --- |
| Listening to complete recordings takes time | Searchable transcript alongside audio |
| Reviewers must find problematic moments | Quality scores and evidence-based prioritization |
| Follow-up commitments can be lost | Extract actionable tasks and assign responsibility |
| A score without context can be misleading | Inspect the transcript and replay the relevant audio |

## Architecture: from a recording to evidence

The system retrieves recordings from a database through an API and presents the recording, transcript, score and follow-up together. Each item must share a stable call ID. The following diagram illustrates the functional stages; it does not claim that every optional guardrail or model shown was deployed.

![Conceptual Cirrus AI architecture: recording ingestion, ASR, quality scoring, commitment extraction and review dashboard.](/case-cirrus-pipeline.svg)

*Functional reconstruction based on the documented project. The exact deployed ASR model, scoring model, database vendor and infrastructure have not been independently documented.*

| Component | Engineering role |
| --- | --- |
| Automatic speech recognition | Transform audio into words |
| Timestamp alignment | Retain evidence positions in audio |
| Speaker diarization (possible extension) | Distinguish speaker turns, including overlapping speech |
| Natural language analysis | Score conversation quality and detect commitments |
| API and dashboard | Join records, expose findings and allow human review |

A possible implementation uses PostgreSQL to link recording, transcript, score and task records; FastAPI could expose call details, and React with TypeScript could keep the playback position in sync with transcript text. These are implementation options, not verified claims about the original stack. The [Whisper paper](https://arxiv.org/abs/2212.04356) describes a candidate modern Transformer ASR family; [pyannote.audio](https://arxiv.org/abs/1911.01255) describes neural speaker diarization. Neither is asserted as the deployed Cirrus model.

## Speech recognition and word error rate

ASR estimates the most likely text sequence from an acoustic input $X$. A recognizer can be described conceptually as choosing:

$$
\hat{Y}=\arg\max_Y P(Y\mid X)
$$

An autoregressive recognizer may decompose this into next-token probabilities. Models differ in architecture and decoding; the expression does not require that a specific recognizer was used.

Recognition quality is commonly measured against a reference transcript with word error rate (WER):

$$
\mathrm{WER}=\frac{S+D+I}{N}
$$

Here $S$ represents substitutions, $D$ deletions, $I$ insertions and $N$ reference words. In an illustrative 100-word transcript with three substitutions, two deletions and one insertion, WER is $(3+2+1)/100=6\%$. That is a worked example, not a measured Cirrus result.

| Example error | Why it matters |
| --- | --- |
| Wrong speaker | Assigning a promise to the wrong person |
| Omitted negation | Turning "I won't call" into "I will call" |
| Incorrect time | Confusing "today" with "tomorrow" |
| Overlapping speech | Losing part of an important commitment |

A low overall WER is not sufficient. For critical phrases such as time, ownership and negation, the reviewer should see the timestamp and listen to supporting audio. Confidence can help prioritize review but is not proof of correctness.

## Quality assurance: illustrated scoring mathematics

A score should summarize an interpretable rubric rather than become a verdict on an employee. The following four factors and scores are hypothetical to demonstrate a transparent scoring model. Cirrus had call quality scoring, but its exact implemented rubric and weights are not available.

| Factor | Weight | Example rating (0–100) | Contribution |
| --- | ---: | ---: | ---: |
| Clarity | 0.30 | 90 | 27 |
| Empathy | 0.20 | 80 | 16 |
| Resolution handling | 0.35 | 80 | 28 |
| Documentation | 0.15 | 73.33 | 11 |
| Total | 1.00 | | 82 |

$$
Q=\sum_{i=1}^{4}w_iq_i,\qquad \sum_i w_i=1
$$

For the example, $Q=27+16+28+11=82$. Scores need to be attached to evidence: the reviewer can see why a criterion was evaluated as weak. Missing evidence should trigger a review state, not an arbitrary score of zero or a guessed outcome. Weights and thresholds should be agreed with domain experts and validated on examples independently scored by multiple reviewers.

## A dashboard that puts the review queue first

The following dashboard concept illustrates call-level scores, follow-up categories and assignments using sample records.

![Original illustrated dashboard for fictional call reviews: 120 sample calls, 24 flagged, 18 pending tasks, 12 closed tasks, table and task categories.](/case-cirrus-dashboard.svg)

*Example batch: 24 of 120 calls flagged (20%), 18 open and 12 closed tasks. Calls can generate more than one task.*

Additional dashboard concepts show more detailed review and filtering.

![Earlier fictional Cirrus overview dashboard concept.](/cirrus-overview.webp)

![Earlier fictional Cirrus call detail interface concept.](/cirrus-detail.webp)

A dashboard must preserve access to the underlying recording while making it easier to find actionable evidence. Sorting by score alone may prioritize low scores, but overdue commitments and uncertain critical phrases should have their own review queues.

## Extracting a commitment without inventing completion

An actual follow-up is not just a topic or an instruction. It needs a pending action, an owner, evidence and, where available, a deadline. An illustrative record has fields such as call ID, action, responsible queue, due time, evidence timestamp and review status.

![Fictional call detail mockup with timestamped agent commitment, weighted example score, and pending human review status.](/case-cirrus-detail.svg)

*The quoted dialogue is synthetic. The example task is to check availability and call back; it remains pending human review rather than marking an appointment as rescheduled.*

| Example utterance | Task interpretation |
| --- | --- |
| "I'll call you this afternoon." | Open callback; verify responsible queue and time zone |
| "I already called you yesterday." | Past event; no new task |
| "I won't call again." | Negated commitment; do not generate callback |
| "If we receive the document, I'll call." | Conditional task; record dependency or route to review |

A model may combine intent classification with sequence extraction or structured generation. Research on [detecting and summarizing action items in multi-party dialogue](https://aclanthology.org/2007.sigdial-1.4/) illustrates why decisions and commitments often need context across multiple turns rather than isolated keywords. It must handle negation, tense, conditional statements, diarization and references across turns. Entity resolution should never silently fabricate a patient's identity, time or owner. When uncertainty is meaningful, abstain and have a person confirm. A task lifecycle could proceed from detected to reviewed, assigned and closed; evidence of completion must be distinct from evidence of the original promise.

## Evaluating extraction: precision, recall and F1

To measure quality, reviewers independently label real outstanding commitments and match predicted tasks against those labels using a predefined rule. Illustratively, suppose 100 actual commitments were present, of which 80 were found correctly and 20 were missed. The model also generated ten irrelevant extra tasks.

| Evaluation count | Illustrative result |
| --- | ---: |
| True positives (TP) | 80 |
| False positives (FP) | 10 |
| False negatives (FN) | 20 |

$$
\mathrm{Precision}=\frac{TP}{TP+FP}=\frac{80}{90}\approx88.9\%
$$

$$
\mathrm{Recall}=\frac{TP}{TP+FN}=\frac{80}{100}=80\%
$$

$$
F_1=\frac{2TP}{2TP+FP+FN}=\frac{160}{190}\approx84.2\%
$$

These synthetic numbers explain the evaluation, not Cirrus performance. High recall matters when missed tasks are costly; precision matters because false tasks consume staff time. A useful evaluation also considers exact due-date and owner matches, confidence calibration and error severity rather than counting a partially correct task as fully correct.

## Latency and reviewer throughput: measure the real bottleneck

Unlike a live conversational agent, a recording-review system can process calls asynchronously. Its relevant delay is time from recording completion to an available, reviewable result, not a real-time turn-taking latency. A sequential illustrative pipeline is:

$$
L_{\mathrm{ready}}=L_{\mathrm{queue}}+L_{\mathrm{ASR}}+L_{\mathrm{analysis}}+L_{\mathrm{write}}
$$

| Hypothetical processing stage | Example duration |
| --- | ---: |
| Queue wait | 2 s |
| ASR | 12 s |
| Scoring and extraction | 5 s |
| Persistence | 1 s |
| Total | 20 s |

For a hypothetical 120-second recording, the example ASR real-time factor is $12/120=0.1$. The throughput per worker depends on processing time, concurrency and batching; the actual queue delay depends on incoming load. A meaningful operational benchmark should report median and p95 end-to-end delay, error/retry rates and recordings processed per hour, measured from timestamps.

Reviewer time is a separate outcome. If reviewing 100 calls manually took 6 minutes each, and a hypothetical evidence-first workflow took 2 minutes each, the calculation would be:

$$
T_{\mathrm{saved}}=100(6-2)=400\text{ minutes}
$$

That would equal 6 hours 40 minutes, or 66.7% less time per review, in this scenario only. The project reduced manual review work qualitatively, but an actual controlled time study, baseline, production latency and percent improvement are not available. I would report measurements separately after running that study.

## Illustrative before-and-after engineering comparison

The following worked benchmark compares a basic baseline with an evidence-first design using example evaluation figures.

| Metric | Baseline example | Improved example | Change |
| --- | ---: | ---: | ---: |
| Review time per call | 6 min | 2 min | -66.7% |
| ASR word error rate | 12% | 6% | -6 percentage points |
| Task precision | 76.5% | 88.9% | +12.4 percentage points |
| Task recall | 65% | 80% | +15 percentage points |
| Task F1 | 70.3% | 84.2% | +13.9 percentage points |
| Time to review-ready result | 35 s | 20 s | -42.9% |

The hypothetical baseline task counts are 65 TP, 20 FP and 35 FN out of 100 real commitments. The improved sample counts are those above: 80 TP, 10 FP and 20 FN. In this example, a shorter pipeline would reduce review-ready processing delay by (35 - 20) / 35 = 42.9%, independent of the human review-time change. Cirrus's actual contribution is the integrated workflow and reduced manual review; the comparison illustrates how to quantify those gains.

## Reliability, validation and privacy

A trustworthy evaluation uses independent call-level labels and a held-out test set. Repeated recordings and near-duplicate calls must not cross data splits. Testing should cover different accents, speaking rates, background noise and overlapping speech. If models are trained or tuned, construction of the rubric, confidence threshold selection and prompt refinement must use only training/validation data, leaving the test set untouched. Compare against a simple baseline, such as a keyword rule, and document failure modes before selecting a more complex approach.

| Risk | Proposed safeguard |
| --- | --- |
| Incorrect transcript or speaker | Evidence timestamps and listening review |
| False or duplicated task | Stable task identifiers, review and deduplication |
| Missed critical promise | Recall evaluation and escalation for uncertain cases |
| Exposure of protected health information | Minimum necessary access, encryption, retention limits, redaction and audit trails |
| Unfair or inconsistent quality score | Multiple reviewers, calibrated criteria and appeal path |

Privacy safeguards are design recommendations; they are not statements of legal compliance, certification or verified production configuration. The [HHS minimum necessary guidance](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html) is a useful reference for US healthcare data handling, subject to the applicable requirements and exceptions.

## Outcome and next measurements

Cirrus AI integrated automatic transcription, call scoring and task assignment into the reviewer workflow. Staff could start with the transcript, score and follow-up rather than listening to every recording from beginning to end. This was the practical benefit of the project. The next steps would be to quantify time saved per reviewed call, task precision and recall, transcription errors on clinically significant words, and p50/p95 time to a review-ready record. These measurements would make the practical impact reproducible.

**References and related work**

- Radford et al., [Robust Speech Recognition via Large-Scale Weak Supervision](https://arxiv.org/abs/2212.04356).
- Bredin et al., [pyannote.audio: neural building blocks for speaker diarization](https://arxiv.org/abs/1911.01255).
- Purver et al., [Detecting and Summarizing Action Items in Multi-Party Dialogue](https://aclanthology.org/2007.sigdial-1.4/).
- [scikit-learn F1 score documentation](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html).
- [HHS minimum necessary guidance](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html).
