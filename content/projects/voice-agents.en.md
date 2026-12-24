## The problem: patient calls do not stop when the clinic closes

At CareCloud, I built a healthcare AI voice agent that can handle routine scheduling requests around the clock. A patient might ask to move an appointment and check whether their lab results are ready in the same call. The scheduling change must be confirmed, while the result inquiry becomes a separate task for the care team.

The challenge was not just to understand speech. It was to build a responsive system that could safely connect an unpredictable telephone conversation to structured clinic workflows. I gathered requirements directly from clinic staff, translated them into technical specifications and tested the workflows with users before releases. The key engineering task was to preserve the reliable appointment workflow while improving the spoken experience.

| Requirement | Design response |
| --- | --- |
| Availability outside office hours | Accept routine requests at any time |
| Accurate patient matching | Look up a patient record, then verify identity |
| Natural conversation | Stream audio instead of relying on whole recordings |
| Correct booking changes | Query availability and confirm the intended change |
| Clinical boundaries | Route refill and lab-result requests to the care team |
| Responsiveness | Reduce the delay before the agent begins to speak |

## System architecture: a streaming voice pipeline

I used **LiveKit** to stream call audio, **Deepgram** for speech recognition and **n8n** to orchestrate structured workflow actions. The agent identifies the requested task and returns a spoken response through LiveKit.

![Conceptual architecture: LiveKit receives streaming phone audio, Deepgram transcribes it, the agent interprets the request, n8n executes clinic workflows, and the response is spoken to the caller.](/case-voice-architecture.svg)

*Original conceptual architecture illustration. The project used LiveKit, Deepgram and n8n; the exact dialogue-model and speech-synthesis configuration was not supplied. The safety checks shown are design boundaries, not an audit of deployed controls.*

A modular speech pipeline can be broken into these components:

| Layer | Role |
| --- | --- |
| Media transport | Deliver incoming and outgoing audio |
| Automatic speech recognition (ASR/STT) | Convert spoken words into interim and final text |
| Voice activity detection (VAD) and endpointing | Decide whether the caller is speaking and when their turn ends |
| Dialogue controller | Identify intent, extract fields, track the state of a conversation |
| Workflow orchestration | Execute an allowed API action and obtain its result |
| Text-to-speech (TTS) | Stream synthesized audio back to the caller |

Research on [recurrent sequence transduction](https://arxiv.org/abs/1211.3711) illustrates how neural systems can map variable-length inputs to variable-length text, and [Voice Activity Projection](https://arxiv.org/abs/2205.09812) studies learning to predict conversational turn-taking events. These papers provide technical background, not evidence that I used the exact published architectures.

Different models may implement these layers. For example, a neural ASR model can use acoustic and language representations, a context-aware language model can extract structured fields, and a neural TTS model can produce natural audio. These are possible implementations, not claims about the precise model versions deployed in this project.

## Turning speech into text and detecting the end of a turn

Streaming ASR receives short audio frames rather than waiting for a complete recording. A probabilistic recognizer estimates the most likely text sequence given the observed audio:

$$
\hat{w}=\arg\max_w P(w\mid x_{1:T})
$$

Here $x_{1:T}$ is the sequence of audio observations and $w$ is a candidate word sequence. Interim hypotheses can change as new audio arrives. A workflow must not commit an action from an unconfirmed partial transcription.

Consider an illustrative telephone stream sampled at 16 kHz. A 20 ms frame contains $16000(0.020)=320$ samples. At 16 bits per sample, that is 640 bytes of uncompressed mono PCM per frame. Actual network transport may use different codecs and packet sizes.

A significant challenge was that background noise could trigger a reply during a pause. A possible mitigation is noise suppression followed by a VAD-based turn detector. If $p_t$ is the probability of speech in frame $t$, one simple definition is:

$$
v_t=\mathbf{1}[p_t>\tau]
$$

An illustrative silence threshold of 15 consecutive 20 ms non-speech frames corresponds to 300 ms. Short thresholds improve responsiveness but may interpret a thoughtful pause as the end of a turn. Longer thresholds avoid some interruptions at the expense of latency. More sophisticated detectors can also use semantic and prosodic cues.

## From intent detection to confirmed actions

Suppose a caller requests: "Can I move my Tuesday appointment to Friday morning?" The dialogue controller has to separate the intent from its arguments and identify any fields still missing.

| Field | Fictional example |
| --- | --- |
| Intent | Reschedule appointment |
| Existing appointment | Tuesday |
| Requested date | Friday |
| Preference | Morning |
| Selected slot | Friday, 10:00 |
| Confirmation | Yes, after repeating the change |

The agent looks up a matching record, asks follow-up verification questions, checks available slots, presents an option and confirms the selected change before submitting it.

A classifier or constrained language model can rank candidate intents using logits $z_i$ and a softmax:

$$
P(I=i\mid x)=\frac{e^{z_i}}{\sum_j e^{z_j}}
$$

For illustrative logits $(2.4,1.0,0.2)$ representing reschedule, new booking and callback, the probabilities are approximately $(0.74,0.18,0.08)$. This is a worked mathematical example, not a measured model confidence. Even high intent confidence cannot replace patient verification or confirmation.

In a robust design, dialogue state and authorization are distinct. A language model proposes the next action; backend rules validate permitted operations, required fields and the caller's confirmation before a write.

## Workflow orchestration: connecting the call to n8n

The workflow layer turns structured intent into clinic operations. I connected the agent to patient lookup, availability checks, appointment booking, rescheduling and cancellation flows. For prescriptions and lab results, the agent passes a follow-up request for staff review instead of making clinical decisions.

| Workflow action | Expected behavior |
| --- | --- |
| Lookup | Return only information needed for verification |
| Availability | Ask for or retrieve permissible open times |
| Confirmed booking | Save the selected slot and return the actual outcome |
| Confirmed cancellation | Verify the visit to cancel before submission |
| Refill request | Create a task for clinical review |
| Lab update | Create a follow-up task without interpreting the result |

If a backend responds late or a connection drops, the spoken reply should not promise success. A resilient design uses timeouts, an auditable action identifier and idempotent retries. A booking can then be checked rather than blindly repeated.

## Reducing conversational response latency

By reworking the audio pipeline, I reduced reported response latency from **3 seconds to 0.2 seconds**: the delay between the caller finishing a sentence and the agent starting its response.

![Reported voice response latency comparison: a 3000 ms baseline against a 200 ms optimized response; difference 2800 ms, or 93.3 percent lower.](/case-voice-latency.svg)

*The values reflect the reported project result. The sample size, test conditions, instrumentation and latency percentiles were not supplied; this is not a guaranteed service-level objective or independently reproduced benchmark.*

$$
\Delta L = L_{\text{before}}-L_{\text{after}}
=3.0-0.2=2.8\text{ s}
$$

$$
\text{Reduction}=\frac{3.0-0.2}{3.0}\times100
=93.33\%
$$

The initial delay was 15 times the reported optimized delay, since $3.0/0.2=15$. This ratio refers to time-to-start-response, not to the total call duration or throughput.

For a sequential pipeline, a useful diagnostic model for time-to-first-audible-response is:

$$
L\approx L_{\text{end}}+L_{\text{ASR}}+L_{\text{dialogue}}+L_{\text{TTS}}+L_{\text{transport}}
$$

Workflow latency also contributes when the response depends on a backend result. Streaming can overlap stages, so summing nominal stage durations may overestimate real elapsed time. The exact contributions are unavailable for this project.

| Stage | Candidate optimization | Important tradeoff |
| --- | --- | --- |
| End-of-turn detection | Tune silence / contextual turn detection | False end-of-turn triggers |
| ASR | Stream audio and use interim text | Unstable partial transcripts |
| Dialogue generation | Reuse concise context, stream the first response segment | Premature response |
| Workflow call | Minimize redundant requests, set timeouts | Data freshness, reliable writes |
| TTS / audio output | Stream audio rather than buffer full reply | Smooth playback and barge-in |

These are engineering techniques worth evaluating for similar systems, not a record of the precise changes that produced the 0.2-second value.

The following worked critical-path budget shows where to instrument the pipeline for the same headline delay. The optimized column represents residual critical-path contributions after any overlap, not measured individual component runtimes. It assumes a simple first spoken response without a blocking backend action.

| Illustrative stage | Before (ms) | After (ms) |
| --- | ---: | ---: |
| End-of-turn decision | 850 | 40 |
| Remaining ASR work | 750 | 50 |
| First dialogue segment | 700 | 40 |
| First TTS audio | 500 | 40 |
| Network and playback | 200 | 30 |
| Total | 3,000 | 200 |

*Worked critical-path example using illustrative stage allocations, not recorded CareCloud telemetry.*

## Observability: designing the monitoring dashboard

A voice system should be monitored from the caller's perspective, not only from individual API timings. The dashboard below illustrates an operational voice-agent monitoring surface.

![Fictional voice-agent monitoring dashboard: 120 test calls, 74 completed workflows, 28 staff handoffs, 18 clarification or unresolved calls, plus illustrative p50 and p95 response latencies.](/case-voice-dashboard.svg)

*Illustrative dashboard, using demonstration values and anonymous test IDs rather than real CareCloud patient data or telemetry.*

Latency changes between calls and depending on the complexity of the request. The median (p50) shows typical behavior, while p95 describes a threshold within which about 95% of observed turns finish. For a test with $N$ turns, the empirical p95 can be estimated using the sorted latency observations:

$$
Q_{0.95}=L_{(\lceil0.95N\rceil)}
$$

Capture both median and tail delay, and separate simple spoken replies from responses that depend on a database operation.

## Evaluation: accuracy, task completion and generalization

A voice-agent test suite should measure transcription accuracy, intent classification, factual correctness, safe task execution and interruption behavior independently.

For ASR, word error rate (WER) measures edit operations relative to a human reference:

$$
\operatorname{WER}=\frac{S+D+I}{N}
$$

For an example reference transcript containing 20 words, with two substitutions, one deletion and one insertion, WER is $(2+1+1)/20=20\%$. That is illustrative, not the project's WER.

| Evaluation area | Suggested metric |
| --- | --- |
| Speech recognition | WER by accent and noise condition |
| Turn detection | False interruptions and early responses |
| Intent routing | Precision, recall and confusion matrix |
| Task execution | Confirmed successful actions divided by eligible attempted actions |
| Latency | End-to-start audio response p50, p95 and p99 |
| Safety | Unauthorized disclosures or unconfirmed writes (target zero) |

The following worked test comparison shows how a release could be evaluated consistently. The 120 calls match the monitoring-dashboard cohort; the noise test uses a separate 100-event sample.

| Illustrative test | Baseline | Updated | Difference |
| --- | ---: | ---: | ---: |
| Completed workflows / 120 test calls | 65 (54.2%) | 74 (61.7%) | +7.5 percentage points |
| False replies / 100 noise events | 20 (20%) | 5 (5%) | -15 percentage points |

*Worked evaluation example. The values are illustrative; a controlled comparison holds the test scenarios and definitions constant.*

Generalization matters because a caller may use an unfamiliar accent, speak quickly, correct themselves, switch intent, or call from a noisy environment. If models are fine-tuned, speaker-level and time-based train/test splits help prevent overlap and leakage. For a prompted system, maintain an untouched scenario test set and rerun it after changing prompts, workflow rules or model versions. No such benchmark dataset is claimed for this project.

## Safety, privacy and handling failure

The agent is designed around the boundary between administration and clinical care. It can gather a request for a refill or a lab update, but clinicians remain responsible for prescribing and interpreting results.

| Failure mode | Safe design response |
| --- | --- |
| Multiple matching patient records | Avoid disclosing details and transfer to staff |
| Identity verification fails | Stop sensitive operations and escalate |
| Caller changes their mind | Clear obsolete intent and reconfirm the action |
| Workflow timeout or error | Explain that completion is unconfirmed |
| Noise or interruption | Stop speech output and let the caller clarify |
| Clinical advice or urgent medical inquiry | Follow clinician-approved escalation procedures; do not diagnose |

Healthcare systems handle sensitive information. Safeguards can include minimal data exposure, access controls, protected transport and storage, redacted logs, appropriate retention and review of vendor agreements. HIPAA compliance depends on a wider assessment of technology, contracts, governance and procedures; this portfolio does not certify the deployment as compliant.

## Operational impact and what I would measure next

The existing project account estimates about **50% less time spent by doctors on routine requests**. That is a reported estimate, not a controlled time-and-motion study. The agent also reduced repetitive scheduling work for reception staff, but the exact staffing or financial effect was not measured here.

To estimate time savings transparently, one could use:

$$
T_{\text{saved}}=N(t_{\text{manual}}-t_{\text{remaining}})-T_{\text{review}}
$$

For example, 100 fictional routine requests previously taking 4 minutes each, with 1.5 minutes of remaining work and 50 minutes of total review time, would save $100(4-1.5)-50=200$ minutes. That calculation demonstrates a method, not an actual CareCloud result.

The clearest reported quantitative result is the response-latency improvement. For a future study, I would benchmark response delays under controlled network conditions, record workflow success and human escalations, and measure staff workload before and after deployment without assuming that faster speech automatically means better care.

## Technical references and further reading

- [Graves (2012): Sequence Transduction with Recurrent Neural Networks](https://arxiv.org/abs/1211.3711) — probabilistic mapping between sequences.
- [Ekstedt and Skantze (2022): Voice Activity Projection](https://arxiv.org/abs/2205.09812) — self-supervised prediction of turn-taking events.
- [LiveKit: voice pipeline types](https://docs.livekit.io/agents/models/pipelines/) — modular streaming speech architecture.
- [LiveKit: session traces and metrics](https://docs.livekit.io/reference/agents/session-traces/) — latency instrumentation and stage-level observability.
- [Deepgram: endpointing and interim results](https://developers.deepgram.com/docs/understand-endpointing-interim-results) — streaming transcription and turn boundaries.
- [n8n documentation](https://docs.n8n.io/) — workflow automation and integration.
- [HHS: Summary of the HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html) — healthcare security safeguards.
- [HHS: Business associates](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/business-associates/index.html) — vendor and business-associate responsibilities.
