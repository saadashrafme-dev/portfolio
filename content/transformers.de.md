Der Satz "Die Trophäe passte nicht in den Koffer, weil sie zu groß war" zeigt eine zentrale Herausforderung: Um den Bezug von "sie" zu verstehen, muss ein Modell Informationen über den ganzen Satz hinweg miteinander verbinden.

Transformer lösen solche Aufgaben mit Attention. Die Architektur allein bestimmt aber nicht, wie leistungsfähig ein Modell ist. Auch Trainingsdaten, Rechenaufwand und Optimierung sind entscheidend.

## Vom Text zu numerischen Darstellungen

Ein Transformer verarbeitet Tokens. Ein Token kann ein ganzes Wort, einen Wortteil, ein Satzzeichen oder ein anderes Symbol darstellen.

| Eingabetoken | Beispielhafte Token-ID |
| --- | ---: |
| The | 101 |
| cat | 205 |
| slept | 309 |

Diese IDs sind frei gewählte Beispiele. Die tatsächlichen IDs hängen vom Tokenizer ab.

Jedes Token wird in ein Embedding umgewandelt, einen gelernten numerischen Vektor. Positionsinformationen ermöglichen es, unterschiedliche Wortreihenfolgen zu unterscheiden. Die Vektoren durchlaufen mehrere Transformer-Schichten.

## So funktioniert Self-Attention

Self-Attention ermöglicht es jedem Token, relevante Informationen aus anderen Tokens seines Kontexts zu kombinieren. Die Repräsentation wird in drei Vektoren projiziert:

| Vektor | Aufgabe |
| --- | --- |
| Query (Q) | Welche Informationen werden gesucht? |
| Key (K) | Wie gut passt das Token zu einer Anfrage? |
| Value (V) | Welche Informationen stehen zur Kombination zur Verfügung? |

Die ursprüngliche Transformer-Arbeit [Attention Is All You Need](https://arxiv.org/abs/1706.03762) führte die skalierte Skalarprodukt-Attention ein:

$$
\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V
$$

Die Skalarprodukte messen, wie gut Queries und Keys zusammenpassen. Die Division durch die Wurzel der Key-Dimension stabilisiert die Größenordnung der Scores. Softmax wandelt sie in nichtnegative Gewichte mit der Summe eins um. Das Ergebnis ist eine gewichtete Kombination der Value-Vektoren.

![Beispiel für Self-Attention: Die Query von slept weist The, cat und slept jeweils 9,0 %, 66,5 % und 24,5 % zu.](/blog-transformer-attention.svg)

*Illustrative Attention-Gewichte für das letzte Token. Ein stärkerer Pfeil zeigt einen größeren Beitrag zum Ergebnis, aber keinen Beweis für die Denkweise eines Modells.*

## Ein numerisches Rechenbeispiel

Betrachten wir die Tokens in "The cat slept." Für das letzte Token verwenden wir einen frei gewählten Query-Vektor:

$$
q=(\sqrt{2},0),\quad d_k=2
$$

| Token | Key-Vektor | Value-Vektor | Skalierter Score | Attention-Gewicht |
| --- | --- | --- | ---: | ---: |
| The | (0, 1) | (0, 1) | 0 | 9,0 % |
| cat | (2, 0) | (1, 0) | 2 | 66,5 % |
| slept | (1, 0) | (0, 2) | 1 | 24,5 % |

Softmax liefert gerundet 0,090, 0,665 und 0,245. Die gewichtete Summe ist:

$$
0.090(0,1)+0.665(1,0)+0.245(0,2)\approx(0.665,0.580)
$$

In diesem Beispiel leistet "cat" den größten Beitrag zur Repräsentation von "slept". In echten Modellen entstehen Queries, Keys und Values durch gelernte Projektionsmatrizen.

## Aufbau eines Transformer-Blocks

Attention ist nur ein Teil eines vollständigen Transformers. Ein typischer Block enthält außerdem ein Feedforward-Netz, Residualverbindungen und Normalisierung.

| Komponente | Aufgabe |
| --- | --- |
| Multi-Head Attention | Kontext über mehrere gelernte Projektionen kombinieren |
| Feedforward-Netz | Nichtlineare Transformation pro Token |
| Residualverbindungen | Informationen weitergeben und tiefe Netze trainierbar machen |
| Normalisierung | Aktivierungen während der Optimierung stabilisieren |

Mehrere Heads können gleichzeitig unterschiedliche Muster lernen. Durch viele Schichten entstehen zunehmend kontextabhängige Repräsentationen. Bei der Textgenerierung werden daraus Scores für das Vokabular berechnet, um das nächste Token auszuwählen.

## Drei verbreitete Transformer-Architekturen

Der ursprüngliche Transformer verwendete einen Encoder und Decoder für maschinelle Übersetzung. Spätere Modelle passten die Architektur an andere Aufgaben an.

| Architektur | Attention | Beispiel | Anwendung |
| --- | --- | --- | --- |
| Nur Encoder | Liest Kontext in beide Richtungen | [BERT](https://arxiv.org/abs/1810.04805) | Klassifikation, Textverständnis |
| Nur Decoder | Kausale Maske blockiert zukünftige Tokens | [GPT-3](https://arxiv.org/abs/2005.14165) | Text- und Codegenerierung |
| Encoder-Decoder | Kodiert Eingaben und erzeugt Ausgabesequenzen | [T5](https://arxiv.org/abs/1910.10683) | Übersetzung, Zusammenfassung |

Decoder-Modelle können beim Training viele Tokens parallel verarbeiten. Bei gewöhnlicher autoregressiver Generierung hängt dagegen jedes neue Token von den zuvor erzeugten Tokens ab.

## Wie Transformer lernen

Beim Vortraining sagt das Modell wiederholt Tokens aus Trainingsbeispielen vorher. Die Abweichung vom korrekten Ziel ergibt einen Verlustwert. Backpropagation berechnet Gradienten, mit denen ein Optimierer die Parameter aktualisiert.

Drei wichtige Trainingsgrößen sind:

- **Parameter:** die gelernten numerischen Gewichte eines Modells.
- **Trainingstokens:** die Menge der verarbeiteten tokenisierten Daten.
- **Compute:** der Rechenaufwand zur Aktualisierung der Gewichte.

Trainingsdauer allein ist kein verlässliches Vergleichsmaß. Zwei Wochen auf unterschiedlicher Hardware und mit unterschiedlichen Batchgrößen können sehr unterschiedliche Rechenleistung und Datenmengen bedeuten.

## Warum größere oder neuere Modelle schlechter sein können

Ein Modell kann eine moderne Architektur besitzen und trotzdem zu wenig trainiert sein. Wenn die Parameterzahl ohne passende zusätzliche Trainingsdaten steigt, bleibt ein Teil des Potenzials ungenutzt.

Die Arbeit [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556) liefert ein bekanntes Beispiel.

| Modell | Parameter | Trainingstokens | MMLU-Genauigkeit, 5-shot |
| --- | ---: | ---: | ---: |
| Gopher | 280 Mrd. | 300 Mrd. | 60,0 % |
| Chinchilla | 70 Mrd. | 1,4 Bio. | 67,6 % |

*Quelle: Hoffmann et al. (2022), Tabelle 1 und Abschnitt 4.2.*

Chinchilla nutzte ungefähr dasselbe Rechenbudget wie Gopher, investierte aber mehr davon in Trainingstokens anstatt in Modellgröße. Das kleinere Modell erreichte deutlich bessere Benchmark-Ergebnisse.

Ein universelles Verhältnis zwischen Daten und Parametern folgt daraus nicht. Die optimale Verteilung hängt von Trainingsziel, Daten, Architektur und Inferenzkosten ab.

## Warum ältere Modelle konkurrenzfähig bleiben

Ein später veröffentlichtes Modell muss ein früheres nicht automatisch übertreffen. Die Studie [DataComp-LM](https://papers.nips.cc/paper_files/paper/2024/hash/19e4ea30dded58259665db375885e412-Abstract-Datasets_and_Benchmarks_Track.html) bietet ein Beispiel aus dem Jahr 2024.

| Modell | Parameter | Trainingstokens | MMLU, 5-shot |
| --- | ---: | ---: | ---: |
| Llama 3 8B | 8 Mrd. | 15 Bio. | 66,2 % |
| DCLM-basiertes Modell | 7 Mrd. | 2,6 Bio. | 63,7 % |

*Quelle: DataComp-LM, Tabelle 8.*

![MMLU-Vergleich (5-shot) zwischen Llama 3 8B und dem späteren DCLM-basierten 7B-Modell.](/blog-transformer-training.svg)

Das später vorgestellte DCLM-Modell war konkurrenzfähig, lag bei MMLU aber um 2,5 Prozentpunkte zurück und verarbeitete deutlich weniger Trainingstokens. Das illustriert einen Zielkonflikt, beweist jedoch nicht, dass die Tokenanzahl allein den Unterschied verursacht hat. Architektur, Tokenizer, Datensätze und Trainingsverfahren können ebenfalls variieren.

| Einflussfaktor | Mögliche Wirkung |
| --- | --- |
| Zu wenig Training | Weniger leistungsfähige Repräsentationen |
| Schlechte Datenqualität | Geringerer Nutzen zusätzlicher Trainingsschritte |
| Unpassende Domäne | Schwächere Leistung bei Spezialaufgaben |
| Unterschiedliche Nachtrainingsziele | Verbesserung mancher Fähigkeiten auf Kosten anderer |
| Abweichende Evaluation | Benchmark-Ergebnisse schwer direkt vergleichbar |

Das Forschungsprojekt [Pythia](https://proceedings.mlr.press/v202/biderman23a.html) stellt 154 Trainingscheckpoint-Versionen pro Modell verschiedener Größen bereit. Dadurch können Forschende die Entwicklung während des Trainings analysieren, statt lediglich fertige Modelle zu vergleichen.

## Was bedeutet das für die Praxis?

Die Wahl eines Transformers sollte mit dem Problem beginnen, das er lösen soll. Für den Einsatz in der Praxis sollten Kandidaten anhand derselben repräsentativen Testfälle, Qualitätskriterien, Latenzgrenzen und Betriebskosten verglichen werden.

Eine moderne Architektur ist vielversprechend. Ein größeres Modell hat mehr Kapazität. Längeres Training kann das Lernen aus geeigneten Daten verbessern. Doch keiner dieser Faktoren garantiert für sich das beste Ergebnis.

**Das beste Modell ist dasjenige, das die relevante Aufgabe zuverlässig erfüllt.**

## Forschungsarbeiten und weitere Literatur

1. Vaswani et al. (2017). [Attention Is All You Need](https://arxiv.org/abs/1706.03762).
2. Devlin et al. (2018). [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://arxiv.org/abs/1810.04805).
3. Brown et al. (2020). [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165).
4. Raffel et al. (2020). [Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer](https://arxiv.org/abs/1910.10683).
5. Hoffmann et al. (2022). [Training Compute-Optimal Large Language Models](https://arxiv.org/abs/2203.15556).
6. Biderman et al. (2023). [Pythia: A Suite for Analyzing Large Language Models Across Training and Scaling](https://proceedings.mlr.press/v202/biderman23a.html).
7. Li et al. (2024). [DataComp-LM: In Search of the Next Generation of Training Sets for Language Models](https://papers.nips.cc/paper_files/paper/2024/hash/19e4ea30dded58259665db375885e412-Abstract-Datasets_and_Benchmarks_Track.html).
