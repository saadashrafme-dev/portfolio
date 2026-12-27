---
title: "How Transformers work: attention, training and why newer models can lose"
summary: "A visual guide to self-attention, model architecture, and why training data and compute can matter more than release dates."
category: Machine Learning
date: "2026-12-24"
status: published
featured: true
image: /blog-transformers.webp
video: /transformer-animation.mp4
tags: [Transformers, Self-attention, LLMs, Model training]
---

Imagine the sentence "The trophy would not fit in the suitcase because it was too large." To understand what "it" refers to, a model needs to connect information across the sentence, not merely examine the preceding word.

Transformers tackle this problem using attention. But architecture alone does not determine a model's capability: the amount of useful data, compute and optimization behind it matters just as much.

## From text to numerical representations

A Transformer processes tokens, which may represent whole words, parts of words, punctuation or other symbols.

| Input token | Illustrative token ID |
| --- | ---: |
| The | 101 |
| cat | 205 |
| slept | 309 |

These IDs are invented for illustration; real token IDs depend on the tokenizer.

Each token is converted into an embedding: a learned numerical vector. The model also incorporates positional information, allowing it to distinguish "the cat chased the dog" from "the dog chased the cat." These representations pass through several Transformer layers.

## How self-attention works

Self-attention lets each token combine relevant information from other tokens in its context. Each representation is projected into three vectors:

| Vector | Purpose |
| --- | --- |
| Query (Q) | Represents what information the token seeks |
| Key (K) | Represents how the token can match queries |
| Value (V) | Represents the information available to combine |

The original Transformer paper, [Attention Is All You Need](https://arxiv.org/abs/1706.03762), introduced scaled dot-product attention:

$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V
$$

Dot products measure query-key compatibility. Dividing by the square root of the key dimension helps control score magnitude. Softmax converts the scores into nonnegative weights that sum to one. The final result is a weighted combination of the value vectors.

![Self-attention example: query from slept assigns 9.0%, 66.5% and 24.5% to The, cat and slept respectively.](/blog-transformer-attention.svg)

*Illustrative learned attention weights for the last token. The stronger arrow represents a greater contribution to the output, not proof of a model's reasoning.*

## A worked numerical example

Consider the three tokens in "The cat slept." Suppose we are calculating attention for the last token, using a toy query:

$$
q=(\sqrt{2},0),\quad d_k=2
$$

| Token | Key vector | Value vector | Scaled score | Attention weight |
| --- | --- | --- | ---: | ---: |
| The | (0, 1) | (0, 1) | 0 | 9.0% |
| cat | (2, 0) | (1, 0) | 2 | 66.5% |
| slept | (1, 0) | (0, 2) | 1 | 24.5% |

Applying softmax to the scores produces approximately 0.090, 0.665 and 0.245. The attention output is therefore:

$$
0.090(0,1)+0.665(1,0)+0.245(0,2)\approx(0.665,0.580)
$$

In this toy example, "cat" contributes the most to the representation of "slept." Real queries, keys and values come from learned projection matrices.

## Inside a Transformer block

Attention is only one part of a complete Transformer. A typical block also contains a feed-forward neural network, residual connections and normalization.

| Component | Role |
| --- | --- |
| Multi-head attention | Combines context through several learned attention projections |
| Feed-forward network | Applies nonlinear transformations to each token |
| Residual connections | Carry information forward and support training deep networks |
| Normalization | Helps maintain stable activations during optimization |

Multiple heads can learn different patterns simultaneously. Stacking layers lets the model develop increasingly contextual representations. To generate text, the final representation is converted into vocabulary scores and a new token is selected or sampled.

## Three common Transformer architectures

The original Transformer used an encoder and decoder for machine translation. Later research adapted the architecture to different tasks.

| Architecture | How attention works | Example | Typical application |
| --- | --- | --- | --- |
| Encoder-only | Reads context on both sides | [BERT](https://arxiv.org/abs/1810.04805) | Classification, text understanding |
| Decoder-only | Causal mask prevents access to future tokens | [GPT-3](https://arxiv.org/abs/2005.14165) | Text and code generation |
| Encoder-decoder | Encodes input and generates an output sequence | [T5](https://arxiv.org/abs/1910.10683) | Translation, summarization |

Decoder-only models can process many training tokens in parallel using causal masking. During ordinary autoregressive generation, however, each new token depends on previously generated tokens.

## How Transformers learn

In language-model pretraining, the network repeatedly predicts tokens from training examples. The difference between the prediction and the correct target produces a loss. Backpropagation calculates gradients, and an optimizer updates the parameters.

Three important training quantities are:

- **Parameters:** the learned numerical weights in a model.
- **Training tokens:** the amount of tokenized data processed during training.
- **Compute:** the computational work performed to update those weights.

Training time alone is not a reliable comparison. Two weeks on different hardware, with different batch sizes and architectures, can represent very different amounts of computation and data exposure.

## Why a bigger or newer model can perform worse

A model can have advanced architectural features but still be undertrained. Increasing its parameter count without increasing useful training data can leave much of its potential unrealized.

The study [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556) provides an influential demonstration.

| Model | Parameters | Training tokens | MMLU accuracy, 5-shot |
| --- | ---: | ---: | ---: |
| Gopher | 280 billion | 300 billion | 60.0% |
| Chinchilla | 70 billion | 1.4 trillion | 67.6% |

*Source: Hoffmann et al. (2022), Table 1 and Section 4.2.*

Chinchilla was trained with approximately the same computational budget as Gopher but allocated more of that budget to training tokens instead of model size. The smaller model achieved substantially better benchmark performance.

This does not mean every model should use a universal token-to-parameter ratio. The optimal allocation depends on the objective, data, architecture and intended inference cost.

## Why older models can remain competitive

A later release does not automatically outperform an earlier model. The [DataComp-LM study](https://papers.nips.cc/paper_files/paper/2024/hash/19e4ea30dded58259665db375885e412-Abstract-Datasets_and_Benchmarks_Track.html) offers a useful example from 2024.

| Model | Parameters | Training tokens | MMLU, 5-shot |
| --- | ---: | ---: | ---: |
| Llama 3 8B | 8 billion | 15 trillion | 66.2% |
| DCLM-based model | 7 billion | 2.6 trillion | 63.7% |

*Source: DataComp-LM, Table 8.*

![Zero-baseline comparison of 5-shot MMLU accuracy for Llama 3 8B and the later DCLM-based 7B model.](/blog-transformer-training.svg)

The later DCLM research produced a model competitive with Llama 3, but it remained 2.5 percentage points behind on MMLU while processing substantially fewer training tokens. This comparison illustrates a trade-off, not proof that token count alone caused the difference: models can vary in architecture, tokenizer, dataset and training procedures.

| Factor | Potential effect |
| --- | --- |
| Insufficient training | Limits development of useful representations |
| Poor-quality training data | Makes additional training less effective |
| Domain mismatch | Weakens performance on specialized tasks |
| Different post-training objectives | Improves some capabilities at the expense of others |
| Evaluation differences | Makes headline scores difficult to compare directly |

The research project [Pythia](https://proceedings.mlr.press/v202/biderman23a.html) provides 154 training checkpoints per model across a range of model sizes. Instead of comparing only final releases, researchers can examine how performance changes throughout training.

## The engineering takeaway

Choosing a Transformer model should begin with the problem it needs to solve.

For a real-world application, compare candidate models using the same representative test cases, accuracy criteria, latency constraints and operating costs. Check whether each model understands the domain and handles difficult examples consistently.

A newer architecture may be promising. A larger model may have more capacity. Longer training may improve learning from useful data. But none of these individually guarantees the best result.

**The best model is the one that performs reliably on the task that matters.**

## Research papers and further reading

1. Vaswani et al. (2017). [Attention Is All You Need](https://arxiv.org/abs/1706.03762).
2. Devlin et al. (2018). [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805).
3. Brown et al. (2020). [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165).
4. Raffel et al. (2020). [Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683).
5. Hoffmann et al. (2022). [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556).
6. Biderman et al. (2023). [Pythia: A Suite for Analyzing Large Language Models Across Training and Scaling](https://proceedings.mlr.press/v202/biderman23a.html).
7. Li et al. (2024). [DataComp-LM: In Search of the Next Generation of Training Sets for Language Models](https://papers.nips.cc/paper_files/paper/2024/hash/19e4ea30dded58259665db375885e412-Abstract-Datasets_and_Benchmarks_Track.html).
