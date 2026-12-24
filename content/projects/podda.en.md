## The problem: plant diagnosis without reliable internet

A farmer finds yellow or brown patches on a leaf. Identifying the disease can require agricultural expertise, and a cloud-based diagnostic service may be unavailable in the field. A model that is accurate on a laptop is not necessarily practical on a low-memory smartphone.

For my July 2025 bachelor's thesis at the Institute of Space Technology, I developed **PODDA — Plant Observation Disease Detection Application**. The goal was to identify plant health conditions from leaf images, perform all inference locally, and explain the predicted condition in English or Urdu.

| Engineering requirement | PODDA solution |
| --- | --- |
| Identify a broad range of conditions | 43-class convolutional neural network (CNN) |
| Work without internet access | Embedded TensorFlow Lite model |
| Support everyday Android devices | Lightweight convolutions and model optimization |
| Make predictions understandable | Confidence display and bilingual, local guidance |
| Reduce dependence on technical expertise | Camera/gallery input and simple result interface |

## Building the dataset and input pipeline

I started with PlantVillage, a public collection of labeled healthy and diseased leaf photographs. The [original PlantVillage study](https://doi.org/10.3389/fpls.2016.01419) used 54,306 images covering 38 crop-condition classes. I curated and extended the dataset to 43 classes, including regional examples such as pumpkin leaves. After augmentation the thesis reports more than 100,000 images.

Labels were manually checked, low-quality and duplicate images were removed, and the inputs were standardized. Each RGB image has 256 × 256 pixels and three channels. That is 196,608 channel values per image.

$$
X \in \mathbb{R}^{256 \times 256 \times 3}, \qquad X'=\frac{X}{255}
$$

For example, an eight-bit green-channel value of 128 becomes approximately 0.502. The same resize, RGB conversion and scaling must be applied on Android as during training.

| Augmentation reported in the thesis | Why it was used |
| --- | --- |
| Random rotations up to 40° | Vary viewing angle |
| Horizontal and vertical flips | Vary orientation |
| Width and height shifts up to 20% | Vary leaf position in frame |
| Zoom and brightness changes | Simulate distance and lighting |
| Shear and contrast adjustments | Vary geometry and visibility of symptoms |

The thesis reports a 15% held-out test set and a validation split of 15% of the training data. A sound implementation keeps original leaves and all their augmented versions exclusively in one partition. The original grouping and split manifests are not available for independent verification, so the results below are reported hold-out measurements, not proof of unseen-farm performance.

## The CNN architecture and why it fits mobile devices

PODDA is not a Transformer. It uses a custom CNN designed to capture local visual patterns efficiently. Earlier versions were too large for convenient smartphone deployment, so I explored a lighter feature extractor and classifier.

![Conceptual overview of the documented PODDA CNN, including input, separable convolution, normalization, pooling, dropout and softmax.](/podda-cnn-architecture.svg)

*The thesis documents the following layer types. This illustration organizes them by function; the exact filter counts, strides, number and ordering of blocks are not specified in the thesis, so it is not an exported layer-by-layer model summary.*

| Layer or operation | Purpose in PODDA |
| --- | --- |
| Depthwise separable convolution | Extract spatial features and mix channels using fewer weights |
| Batch normalization | Stabilize activation distributions during training |
| ReLU and Swish | Introduce nonlinear transformations |
| Global average pooling (GAP) | Aggregate feature maps without a large flatten-to-dense layer |
| Dropout (rate 0.5) | Regularize learned representations during training |
| 43-class softmax output | Return a probability distribution over the plant-condition classes |

Convolutional layers can learn progressively richer evidence. Early features respond to color transitions, edges and textures; deeper features combine those responses into patterns such as discoloration or lesion shapes. The classifier aggregates these features into a prediction.

## The mathematics of a convolutional layer

A convolutional layer uses learnable filters across the spatial dimensions of an image. Deep learning libraries typically implement the operation as cross-correlation:

$$
Y_{i,j,o}=b_o+\sum_{u,v,c} W_{u,v,c,o}X_{is+u-p,js+v-p,c}
$$

Here $W$ is the kernel, $s$ is stride, $p$ is padding, and $o$ indexes an output channel. Padding is chosen to handle image boundaries. For a square $k \times k$ kernel without dilation, output height is:

$$
H_{\text{out}}=\left\lfloor\frac{H+2p-k}{s}\right\rfloor+1
$$

For instance, a 256-pixel input, 3×3 kernel, padding 1 and stride 1 gives 256 output positions. Stride 2 gives 128. These are illustrative settings, not claims about PODDA's exact stride configuration.

![Worked numeric convolution example: a three-by-three grayscale patch and edge filter produce a response of 2.2.](/podda-convolution-example.svg)

In this simplified example, the filter responds to a sharp change in pixel intensity:

$$
(-0.1+0.9)+(-0.2+0.8)+(-0.1+0.9)=2.2
$$

The result is a feature-map value. Actual learned RGB filters contain weights for all input channels, and they are optimized through training rather than manually defined by me.

Nonlinear activation functions allow successive layers to combine features into more complex patterns:

$$
\operatorname{ReLU}(x)=\max(0,x),\qquad \operatorname{Swish}(x)=x\sigma(x)
$$

## Depthwise separable convolution: reducing the cost

A standard convolution simultaneously filters spatial patterns and combines channels. Inspired by efficient CNN design such as [MobileNets](https://arxiv.org/abs/1704.04861), PODDA uses depthwise separable convolutions to split the operation into two steps:

1. **Depthwise:** one spatial filter per input channel.
2. **Pointwise:** 1×1 filters mix the channels into the desired output features.

Ignoring bias terms, a standard kernel requires $k^2 C_{\text{in}}C_{\text{out}}$ weights. The separable version needs $k^2 C_{\text{in}}+C_{\text{in}}C_{\text{out}}$.

| Illustrative 3×3 convolution | Weight calculation | Weights |
| --- | --- | ---: |
| Standard, 32 input and 64 output channels | 9 × 32 × 64 | 18,432 |
| Depthwise | 9 × 32 | 288 |
| Pointwise | 32 × 64 | 2,048 |
| Separable total | 288 + 2,048 | 2,336 |

$$
\text{Reduction}=1-\frac{2336}{18432}\approx87.3\%
$$

This example illustrates how the same spatial kernel and output width can use around 7.9 times fewer weights. It is not a parameter count for the actual saved PODDA model.

Global average pooling reduces the spatial dimensions to one value per channel:

$$
g_c=\frac{1}{HW}\sum_{i=1}^{H}\sum_{j=1}^{W}F_{i,j,c}
$$

For an illustrative 8×8×128 feature tensor, flattening would produce 8,192 inputs; GAP produces 128. Connecting these to 43 output classes would require 352,256 versus 5,504 weights, excluding biases. This illustrates why GAP can reduce both memory and the risk of overfitting.

## How I trained the classifier

The model was trained using TensorFlow/Keras in Python on a GPU in Google Colab. The thesis records these hyperparameters:

| Hyperparameter | Reported value |
| --- | --- |
| Optimizer | Adam |
| Learning rate | 0.001 |
| Batch size | 32 |
| Epochs | 30 |
| Loss | Categorical cross-entropy |
| Validation | 15% of training data |
| Regularization | Dropout 0.5, GAP, augmentation |
| Model selection | Early stopping and model checkpointing |

The last layer converts 43 class logits into probabilities:

$$
p_c=\frac{e^{z_c}}{\sum_{j=1}^{43} e^{z_j}}
$$

For a one-hot target $y$, categorical cross-entropy is:

$$
\mathcal L=-\sum_{c=1}^{43} y_c\log(p_c)
$$

If the true class is assigned a probability of 0.90, its loss is $-\log(0.90)\approx0.105$. If that probability is only 0.10, the loss increases to about 2.303. During training, the optimizer adjusts the weights to reduce this loss. [Adam](https://arxiv.org/abs/1412.6980) uses estimates of the first and second moments of the gradients:

$$
\theta_t=\theta_{t-1}-\eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}
$$

A softmax score shown as confidence is a model estimate; a 99% score is not a guarantee of correct diagnosis.

## How I addressed overfitting

The core risk was memorizing leaf backgrounds or repeated training examples instead of learning disease-relevant features. I used several complementary techniques.

| Technique | What it contributes |
| --- | --- |
| Data augmentation | Varies position, angle, brightness and contrast |
| Dropout at 0.5 | Makes units less dependent on particular other units |
| Batch normalization | Stabilizes the scale of activations |
| GAP and lightweight convolutions | Reduce unnecessary model weights |
| Early stopping and checkpoints | Monitor validation performance and retain good weights |
| Separate hold-out evaluation | Checks performance beyond the training set |

With inverted dropout, a training activation $h$ is multiplied by a random mask $m$ and scaled by $1/(1-p)$:

$$
\tilde h=\frac{m h}{1-p},\quad m\sim\operatorname{Bernoulli}(1-p)
$$

At the reported dropout probability $p=0.5$, kept activations are scaled by two during training; the random mask is not applied at inference. Batch normalization also normalizes activations using mini-batch statistics during training:

$$
\hat x=\frac{x-\mu_B}{\sqrt{\sigma_B^2+\epsilon}},\qquad
y=\gamma\hat x+\beta
$$

![Original thesis graph showing training and validation accuracy and loss across 30 epochs.](/podda-training-history.webp)

*Original training and validation figure from the thesis, printed page 20. The graph shows convergence with fluctuations, not a perfectly monotonic improvement.*

| Final metric reported in Chapter 6 | Training | Validation | Held-out test |
| --- | ---: | ---: | ---: |
| Accuracy | 99.10% | 99.24% | 99.40% |
| Cross-entropy loss | 0.1127 | 0.0929 | Not reported |

The validation accuracy was only 0.14 percentage points above training accuracy, and the test figure was close to both. This is encouraging for the reported evaluation. Training accuracy can be lower because augmentation and dropout make training more difficult; the raw training logs and split manifests would be needed to establish that explanation here.

## Evaluation: how to interpret the 99.40% result

Accuracy measures the fraction of correct predictions:

$$
\operatorname{Accuracy}=\frac{\sum_c M_{cc}}{\sum_{i,j} M_{ij}}
$$

where $M$ is the confusion matrix (rows are true labels, columns predicted labels). The original matrix in my thesis shows 15,661 samples and rounded accuracy of 0.994.

![Original 43-class confusion matrix from the PODDA thesis, with a strong diagonal and sparse off-diagonal counts.](/podda-confusion-matrix.webp)

*Original figure from printed page 19. Select the image to inspect the individual class counts.*

For each class, precision, recall and F1 help diagnose different failure modes:

$$
P=\frac{TP}{TP+FP},\quad R=\frac{TP}{TP+FN},\quad F_1=\frac{2PR}{P+R}
$$

For example, row "Cls 24" of the original confusion matrix shows 45 correct out of 60 actual samples: recall for that class is 75%. This is why a high overall accuracy can still hide a harder, less frequent class. The matrix uses numeric class IDs; I do not have a verified mapping for this row to a specific plant condition.

The thesis also identifies confusion between visually similar diseases, particularly early and late tomato blight. That points to valuable follow-up work: collect visually similar examples and test on photographs from unfamiliar farms, cameras and lighting conditions.

## Accuracy versus model size

Instead of maximizing accuracy regardless of device cost, I compared the result with familiar CNN architectures. The following numbers are as reported in thesis Table 6.2; they are not independently reproduced benchmarks.

| Model | Accuracy | F1 (reported) | Model size |
| --- | ---: | ---: | ---: |
| AlexNet | 97.30% | 96.85% | 240 MB |
| VGG16 | 98.60% | 98.11% | 528 MB |
| ResNet50 | 99.00% | 98.90% | 98 MB |
| PODDA | 99.40% | 97.70% | 8 MB |

![Model-size comparison showing PODDA at 8 MB against AlexNet, VGG16 and ResNet50.](/podda-model-size.svg)

Relative to the reported 98 MB ResNet50 model, PODDA is 12.25 times smaller, a reduction of approximately 91.8%. Its reported F1 is lower than ResNet50's, which is an important trade-off. The thesis does not establish an independently reproduced, identical-split comparison, so the table is useful for describing the documented size/accuracy balance rather than claiming universal superiority.

## Deploying the model on Android

The trained Keras model was converted into a TensorFlow Lite file and embedded as an app asset. The thesis describes quantization, pruning and graph rewriting to reduce size and improve mobile compatibility. Exact sparsity and per-step size reductions were not reported.

A common affine quantization formulation is:

$$
q=\operatorname{round}(x/s)+z,\qquad \hat x=s(q-z)
$$

where $s$ is a scale, $z$ is a zero point and $q$ is clamped to the target integer range. Integer quantization can reduce weight storage; the thesis does not specify the final bit-width or calibration configuration.

The Kotlin application resizes and normalizes a camera/gallery image, creates the input tensor, calls the TensorFlow Lite interpreter, maps the class index to a label and displays a confidence score. According to the implementation chapter, a local rule-based knowledge base provides the English and Urdu guidance. This keeps inference and the described advice available when internet service is unavailable.

| Mobile evaluation from the thesis | Reported result |
| --- | --- |
| Model size | ~8 MB |
| Full app size with model | ~20 MB |
| Average inference time | 0.85 seconds |
| Test-device memory | 3–4 GB RAM |
| Tested Android versions | Android 8–13 |
| Languages supported | English and Urdu |

## The actual application

![Actual PODDA app: tomato leaf mold prediction, displayed confidence 99%.](/podda-tomato.png) ![Actual PODDA app: apple scab prediction, displayed confidence 80%.](/podda-apple.png)

*Original Android app screenshots from the thesis: tomato leaf mold (99% displayed confidence) and apple scab (80%). These are individual predictions, distinct from aggregate test accuracy.*

The engineering outcome is an offline image-classification application with practical device constraints. I would strengthen the next version with a traceable split of original leaves, class-level validation, calibration of confidence scores, separate field testing and an uncertain-result pathway rather than presenting every prediction as a diagnosis.

## Sources and further reading

My bachelor's thesis, *Plant Observation Disease Detection Application*, Institute of Space Technology, July 2025: Chapter 3 (system design), Chapter 4 (methodology and original figures), Chapter 5 (implementation), Chapter 6 (results), Chapter 7 (discussion), and Chapter 8 (conclusion and future work). The results and figures on this page refer to that documented project; illustrative calculations explain the methods.

- Mohanty, Hughes & Salathé (2016). [Using Deep Learning for Image-Based Plant Disease Detection](https://doi.org/10.3389/fpls.2016.01419).
- Howard et al. (2017). [MobileNets: Efficient Convolutional Neural Networks for Mobile Vision Applications](https://arxiv.org/abs/1704.04861).
- Kingma & Ba (2015). [Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980).
- Srivastava et al. (2014). [Dropout: A Simple Way to Prevent Neural Networks from Overfitting](https://www.jmlr.org/papers/v15/srivastava14a.html).
- Ioffe & Szegedy (2015). [Batch Normalization](https://proceedings.mlr.press/v37/ioffe15.html).
- Jacob et al. (2018). [Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference](https://arxiv.org/abs/1712.05877).
