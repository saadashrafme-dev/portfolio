## Das Problem: Pflanzendiagnose ohne zuverlässiges Internet

Ein Landwirt entdeckt gelbe oder braune Flecken auf einem Blatt. Die Diagnose erfordert oft landwirtschaftliches Fachwissen. Eine Cloud-Anwendung ist auf dem Feld möglicherweise nicht erreichbar. Ein Modell, das auf dem Laptop genau arbeitet, muss auch auf einem Smartphone mit begrenztem Speicher funktionieren.

Für meine Bachelorarbeit am Institute of Space Technology im Juli 2025 entwickelte ich **PODDA — Plant Observation Disease Detection Application**. Das Ziel war, Pflanzenzustände anhand von Blattbildern zu erkennen, die Inferenz lokal auszuführen und die vorhergesagte Klasse auf Englisch oder Urdu zu erklären.

| Anforderung | PODDA-Lösung |
| --- | --- |
| Viele Pflanzenzustände identifizieren | CNN-Klassifikation mit 43 Klassen |
| Ohne Internet funktionieren | Eingebettetes TensorFlow-Lite-Modell |
| Alltägliche Android-Geräte unterstützen | Effiziente Faltungen und Modelloptimierung |
| Ergebnisse verständlich darstellen | Konfidenzanzeige und zweisprachige lokale Hinweise |
| Technische Hürden reduzieren | Kamera/Galerie und einfache Ergebnisansicht |

## Datensatz und Eingabepipeline

Ausgangspunkt war der öffentliche PlantVillage-Datensatz. Die [ursprüngliche Studie](https://doi.org/10.3389/fpls.2016.01419) verwendete 54.306 Bilder aus 38 Pflanzenzustandsklassen. Ich kuratierte und erweiterte die Daten auf 43 Klassen, darunter regionale Beispiele wie Kürbisblätter. Nach der Augmentierung dokumentiert die Arbeit mehr als 100.000 Bilder.

Die Labels wurden manuell geprüft und qualitativ schlechte oder doppelte Bilder entfernt. Jedes RGB-Bild wurde auf 256 × 256 Pixel vereinheitlicht, also 196.608 Kanalwerte pro Bild:

$$
X \in \mathbb{R}^{256 \times 256 \times 3}, \qquad X'=\frac{X}{255}
$$

Beispielsweise wird ein Kanalwert von 128 zu ungefähr 0,502. Android muss dieselbe Größenanpassung, RGB-Konvertierung und Normalisierung wie das Training anwenden.

| Dokumentierte Augmentierung | Zweck |
| --- | --- |
| Zufällige Drehung bis 40° | Unterschiedliche Blickwinkel |
| Horizontale und vertikale Spiegelung | Unterschiedliche Ausrichtung |
| Verschiebung bis 20% | Variation der Blattposition |
| Zoom und Helligkeitsvariation | Unterschiedliche Distanz und Beleuchtung |
| Scherung und Kontrastanpassung | Variation von Geometrie und Symptomen |

Die Arbeit dokumentiert einen zurückgehaltenen Testdatensatz von 15% und eine Validierungsaufteilung von 15% der Trainingsdaten. Idealerweise verbleiben Originalblätter und alle Augmentierungen ausschließlich in einer Partition. Die ursprünglichen Partitionslisten liegen nicht zur unabhängigen Prüfung vor; die Ergebnisse sind daher dokumentierte Hold-out-Messungen und kein Nachweis für unbekannte Farmen.

## CNN-Architektur für mobile Geräte

PODDA ist kein Transformer, sondern ein eigenes CNN, das lokale Bildmuster effizient erfasst. Erste Versionen waren für eine praktische Nutzung auf Smartphones zu groß. Deshalb optimierte ich den Feature-Extraktor und Klassifikator.

![Konzeptioneller Überblick über das dokumentierte PODDA-CNN mit Eingabe, separabler Faltung, Normalisierung, Pooling, Dropout und Softmax.](/podda-cnn-architecture.svg)

*Die Grafik ordnet die in der Arbeit beschriebenen Bausteine funktional an. Exakte Filterzahlen, Strides, Blockzahlen und die vollständige Reihenfolge sind nicht dokumentiert; es handelt sich nicht um einen exportierten Modell-Summary.*

| Schicht oder Operation | Aufgabe |
| --- | --- |
| Depthwise separable Convolution | Räumliche Features extrahieren und Kanäle effizient kombinieren |
| Batch-Normalisierung | Aktivierungen während des Trainings stabilisieren |
| ReLU und Swish | Nichtlineare Transformationen |
| Global Average Pooling (GAP) | Feature-Maps ohne große Dense-Eingabe aggregieren |
| Dropout (Rate 0,5) | Repräsentationen während des Trainings regularisieren |
| Softmax (43 Klassen) | Wahrscheinlichkeitsverteilung über Pflanzenzustände |

Frühe Faltungsschichten können auf Farbwechsel, Kanten und Texturen reagieren. Tiefere Schichten kombinieren diese zu komplexeren Mustern wie Verfärbungen und Läsionsformen. Der Klassifikator aggregiert die Features zu einer Vorhersage.

## Mathematik einer Faltungsschicht

Eine Faltung verwendet gelernte Filter über die räumlichen Dimensionen eines Bildes. In Deep-Learning-Bibliotheken wird sie meist als Kreuzkorrelation umgesetzt:

$$
Y_{i,j,o}=b_o+\sum_{u,v,c} W_{u,v,c,o}X_{is+u-p,js+v-p,c}
$$

Dabei ist $W$ der Kernel, $s$ der Stride, $p$ das Padding und $o$ der Ausgabekanal. Ohne Dilatation ergibt sich für einen quadratischen Kernel:

$$
H_{\text{out}}=\left\lfloor\frac{H+2p-k}{s}\right\rfloor+1
$$

Bei 256 Pixeln, einem 3×3-Kernel, Padding 1 und Stride 1 entstehen 256 Ausgabepositionen; bei Stride 2 sind es 128. Das ist ein Rechenbeispiel und keine Angabe der tatsächlichen Strides von PODDA.

![Numerisches Beispiel einer Faltung: Ein 3×3-Pixelausschnitt und ein Kantenfilter ergeben 2,2.](/podda-convolution-example.svg)

$$
(-0.1+0.9)+(-0.2+0.8)+(-0.1+0.9)=2.2
$$

Das Ergebnis ist ein Feature-Map-Wert. Reale RGB-Filter berücksichtigen alle Eingabekanäle und werden während des Trainings gelernt. Nichtlineare Aktivierungen ermöglichen komplexere Merkmalskombinationen:

$$
\operatorname{ReLU}(x)=\max(0,x),\qquad \operatorname{Swish}(x)=x\sigma(x)
$$

## Depthwise separable Convolution: weniger Rechenaufwand

Eine Standardfaltung filtert räumliche Merkmale und kombiniert die Kanäle gleichzeitig. Effiziente CNNs wie [MobileNets](https://arxiv.org/abs/1704.04861) teilen die Operation in zwei Schritte. PODDA verwendet dieses Prinzip:

1. **Depthwise:** ein räumlicher Filter pro Eingabekanal.
2. **Pointwise:** 1×1-Filter kombinieren die Kanäle zu Ausgabefeatures.

Ohne Bias benötigt eine Standardfaltung $k^2 C_{\text{in}}C_{\text{out}}$ Gewichte, die separable Variante $k^2 C_{\text{in}}+C_{\text{in}}C_{\text{out}}$.

| Beispiel einer 3×3-Faltung | Berechnung | Gewichte |
| --- | --- | ---: |
| Standard, 32 Eingabe- und 64 Ausgabekanäle | 9 × 32 × 64 | 18.432 |
| Depthwise | 9 × 32 | 288 |
| Pointwise | 32 × 64 | 2.048 |
| Separabel gesamt | 288 + 2.048 | 2.336 |

$$
\text{Reduktion}=1-\frac{2336}{18432}\approx87.3\%
$$

Das Beispiel zeigt eine Reduktion der Gewichte um rund den Faktor 7,9. Es ist keine Parameterzählung des gespeicherten PODDA-Modells.

Global Average Pooling reduziert jede Feature-Map auf ihren Mittelwert:

$$
g_c=\frac{1}{HW}\sum_{i=1}^{H}\sum_{j=1}^{W}F_{i,j,c}
$$

Ein beispielhafter 8×8×128-Tensor liefert beim Flattening 8.192 Werte, mit GAP 128. Für 43 Klassen wären 352.256 beziehungsweise 5.504 Gewichte ohne Bias nötig. Das zeigt, warum GAP Speicherbedarf und Overfitting-Risiko reduzieren kann.

## Training des Klassifikators

Das Modell wurde mit TensorFlow/Keras und Python auf einer GPU in Google Colab trainiert.

| Hyperparameter | Dokumentierter Wert |
| --- | --- |
| Optimierer | Adam |
| Lernrate | 0,001 |
| Batch-Größe | 32 |
| Epochen | 30 |
| Loss | Kategorielle Kreuzentropie |
| Validierung | 15% der Trainingsdaten |
| Regularisierung | Dropout 0,5, GAP, Augmentierung |
| Modellauswahl | Early Stopping und Checkpoints |

Die Ausgabeschicht wandelt 43 Logits in Wahrscheinlichkeiten um:

$$
p_c=\frac{e^{z_c}}{\sum_{j=1}^{43} e^{z_j}}
$$

Für einen One-Hot-Zielvektor $y$ ist die kategorielle Kreuzentropie:

$$
\mathcal L=-\sum_{c=1}^{43} y_c\log(p_c)
$$

Bei einer Wahrscheinlichkeit von 0,90 für die korrekte Klasse beträgt der Verlust $-\log(0.90)\approx0.105$. Bei 0,10 steigt er auf ungefähr 2,303. [Adam](https://arxiv.org/abs/1412.6980) nutzt Schätzungen des ersten und zweiten Gradientenmoments:

$$
\theta_t=\theta_{t-1}-\eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}
$$

Ein Softmax-Konfidenzwert ist eine Modellschätzung und keine Garantie für eine korrekte Diagnose.

## Wie ich Overfitting adressierte

Das zentrale Risiko war, Blatthintergründe oder wiederkehrende Beispiele auswendig zu lernen, statt krankheitsrelevante Merkmale zu erkennen. Mehrere Methoden ergänzten einander:

| Technik | Beitrag |
| --- | --- |
| Datenaugmentierung | Variation von Position, Winkel und Beleuchtung |
| Dropout mit 0,5 | Weniger gegenseitige Abhängigkeit von Neuronen |
| Batch-Normalisierung | Stabilisierung von Aktivierungen |
| GAP und effiziente Faltungen | Weniger unnötige Gewichte |
| Early Stopping und Checkpoints | Validierung beobachten und gute Gewichte speichern |
| Zurückgehaltener Testdatensatz | Leistung außerhalb der Trainingsdaten messen |

Bei Inverted Dropout wird eine Aktivierung $h$ mit einer zufälligen Maske $m$ multipliziert:

$$
\tilde h=\frac{m h}{1-p},\quad m\sim\operatorname{Bernoulli}(1-p)
$$

Bei der Rate $p=0.5$ werden die erhaltenen Aktivierungen während des Trainings verdoppelt; bei Inferenz wird keine zufällige Maske angewendet. Batch-Normalisierung nutzt im Training die Mini-Batch-Statistik:

$$
\hat x=\frac{x-\mu_B}{\sqrt{\sigma_B^2+\epsilon}},\qquad
y=\gamma\hat x+\beta
$$

![Originalgrafik der Trainings- und Validierungsgenauigkeit sowie des Loss über 30 Epochen.](/podda-training-history.webp)

*Originalabbildung der Bachelorarbeit, gedruckte Seite 20. Die Kurven zeigen Konvergenz mit Schwankungen.*

| Finaler Messwert laut Kapitel 6 | Training | Validierung | Hold-out-Test |
| --- | ---: | ---: | ---: |
| Genauigkeit | 99,10% | 99,24% | 99,40% |
| Kreuzentropie-Loss | 0,1127 | 0,0929 | Nicht angegeben |

Die Validierungsgenauigkeit lag nur 0,14 Prozentpunkte über der Trainingsgenauigkeit. Augmentierung und Dropout können das Training erschweren und dazu beitragen, dass die Trainingsgenauigkeit unter der Validierungsgenauigkeit liegt. Für eine gesicherte Erklärung wären die ursprünglichen Logs und Partitionslisten nötig.

## Evaluation: Was 99,40% bedeutet

Accuracy ist der Anteil korrekter Vorhersagen:

$$
\operatorname{Accuracy}=\frac{\sum_c M_{cc}}{\sum_{i,j} M_{ij}}
$$

Dabei ist $M$ die Confusion-Matrix. Zeilen stehen für wahre Labels und Spalten für vorhergesagte Labels. Die Originalmatrix der Arbeit zeigt 15.661 Beispiele und eine gerundete Accuracy von 0,994.

![Originale Confusion-Matrix der PODDA-Arbeit mit 43 Klassen, deutlich ausgeprägter Diagonale und wenigen Fehlern außerhalb der Diagonale.](/podda-confusion-matrix.webp)

*Originalabbildung, gedruckte Seite 19. Durch Anklicken lässt sich die Matrix in Originalgröße betrachten.*

Precision, Recall und F1 messen unterschiedliche Fehlerarten pro Klasse:

$$
P=\frac{TP}{TP+FP},\quad R=\frac{TP}{TP+FN},\quad F_1=\frac{2PR}{P+R}
$$

Beispielsweise zeigt die Zeile "Cls 24" 45 korrekte Vorhersagen bei 60 tatsächlichen Beispielen: 75% Recall. Eine hohe Gesamtgenauigkeit kann also schwierigere Klassen verbergen. Eine verifizierte Zuordnung dieser numerischen Klassen-ID zu einer konkreten Krankheit liegt mir nicht vor.

Die Arbeit beschreibt zudem Verwechslungen zwischen optisch ähnlichen Krankheiten, insbesondere früher und später Tomatenfäule. Tests mit Bildern von unbekannten Farmen und verschiedenen Kameras wären ein sinnvoller nächster Schritt.

## Genauigkeit im Verhältnis zur Modellgröße

Die Zahlen stammen aus Tabelle 6.2 der Arbeit; es handelt sich nicht um unabhängig reproduzierte Benchmarks.

| Modell | Genauigkeit | F1 (berichtet) | Modellgröße |
| --- | ---: | ---: | ---: |
| AlexNet | 97,30% | 96,85% | 240 MB |
| VGG16 | 98,60% | 98,11% | 528 MB |
| ResNet50 | 99,00% | 98,90% | 98 MB |
| PODDA | 99,40% | 97,70% | 8 MB |

![Vergleich der Modellgrößen: PODDA mit 8 MB gegenüber AlexNet, VGG16 und ResNet50.](/podda-model-size.svg)

Gegenüber dem berichteten 98-MB-ResNet50 ist PODDA 12,25-mal kleiner, also rund 91,8% reduziert. Der berichtete F1-Wert ist allerdings niedriger. Da kein unabhängig reproduzierter Vergleich mit identischen Datenpartitionen vorliegt, beschreibt die Tabelle den dokumentierten Kompromiss zwischen Größe und Genauigkeit und keinen universellen Leistungsvorsprung.

## Integration in Android

Das trainierte Keras-Modell wurde in eine TensorFlow-Lite-Datei konvertiert und im App-Asset-Verzeichnis gespeichert. Die Arbeit beschreibt Quantisierung, Pruning und Graphoptimierung. Die genaue Bitbreite, Kalibrierung und Größe jedes Optimierungsschritts sind nicht dokumentiert.

Ein allgemeines affines Quantisierungsschema lautet:

$$
q=\operatorname{round}(x/s)+z,\qquad \hat x=s(q-z)
$$

Dabei ist $s$ der Skalierungsfaktor und $z$ der Nullpunkt; $q$ wird auf den Zielwertebereich begrenzt.

Die Kotlin-App verarbeitet ein Kamera- oder Galeriebild, bildet den Eingabetensor, ruft den TensorFlow-Lite-Interpreter auf, ordnet dem Klassenindex den Namen zu und zeigt die Konfidenz an. Das Implementierungskapitel beschreibt eine lokale regelbasierte Wissensbasis für Hinweise in Englisch und Urdu. Damit sind Inferenz und die beschriebenen Hinweise ohne Internet verfügbar.

| Mobiles Testergebnis laut Arbeit | Dokumentierter Wert |
| --- | --- |
| Modellgröße | ~8 MB |
| App-Größe einschließlich Modell | ~20 MB |
| Durchschnittliche Inferenzzeit | 0,85 Sekunden |
| RAM der Testgeräte | 3–4 GB |
| Getestete Android-Versionen | Android 8–13 |
| Sprachen | Englisch und Urdu |

## Die tatsächliche Anwendung

![Originale PODDA-App: Vorhersage der Tomato leaf mold (Blattschimmel) mit 99% angezeigter Konfidenz.](/podda-tomato.png) ![Originale PODDA-App: Vorhersage von Apfelschorf mit 80% angezeigter Konfidenz.](/podda-apple.png)

*Originale Android-Screenshots: Tomato leaf mold (99% angezeigte Konfidenz) und Apple scab (80%). Die Werte sind Einzelvorhersagen, nicht die Gesamtgenauigkeit.*

Das Ergebnis ist eine offlinefähige Bildklassifikations-App mit praxisnahen Geräteanforderungen. Eine nächste Version würde ich mit einer nachvollziehbaren Aufteilung nach Originalblättern, klassenweiser Validierung, Konfidenzkalibrierung, separaten Feldtests und einer Möglichkeit zum Markieren unsicherer Ergebnisse verbessern.

## Quellen und weiterführende Literatur

Meine Bachelorarbeit, *Plant Observation Disease Detection Application*, Institute of Space Technology, Juli 2025: Kapitel 3 (Systementwurf), Kapitel 4 (Methodik und Originalgrafiken), Kapitel 5 (Implementierung), Kapitel 6 (Ergebnisse), Kapitel 7 (Diskussion) und Kapitel 8 (Fazit und Ausblick). Die Ergebnisse und Abbildungen beziehen sich auf das dokumentierte Projekt; Rechenbeispiele dienen der Erklärung.

- Mohanty, Hughes & Salathé (2016). [Using Deep Learning for Image-Based Plant Disease Detection](https://doi.org/10.3389/fpls.2016.01419).
- Howard et al. (2017). [MobileNets: Efficient Convolutional Neural Networks for Mobile Vision Applications](https://arxiv.org/abs/1704.04861).
- Kingma & Ba (2015). [Adam: A Method for Stochastic Optimization](https://arxiv.org/abs/1412.6980).
- Srivastava et al. (2014). [Dropout: A Simple Way to Prevent Neural Networks from Overfitting](https://www.jmlr.org/papers/v15/srivastava14a.html).
- Ioffe & Szegedy (2015). [Batch Normalization](https://proceedings.mlr.press/v37/ioffe15.html).
- Jacob et al. (2018). [Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference](https://arxiv.org/abs/1712.05877).
