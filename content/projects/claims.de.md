## Das Problem: vermeidbare Rückweisungen von Leistungsabrechnungen verhindern

Bei elektronischen medizinischen Abrechnungen in den USA kann ein Antrag (Claim) eine erste Validierungsprüfung nicht bestehen, noch bevor der Versicherer über die Leistung entscheidet. Beispielsweise kann ein unvollständiges Pflichtfeld zur Rücksendung zwecks Korrektur führen. Das unterscheidet sich von einer Ablehnung nach Prüfung des Versicherungsschutzes und anderer Vertragsbedingungen. [CMS: elektronische Leistungsabrechnungen](https://www.cms.gov/medicare/coding-billing/electronic-billing/electronic-healthcare-claims) erläutert den Kontext der elektronischen Einreichung.

Bei CareCloud mussten Abrechnungsspezialisten potenziell problematische Anträge manuell erkennen. Ich entwickelte ein Klassifikationssystem, das **voraussichtlich zurückgewiesene Anträge vor der Einreichung markiert**. So können Spezialisten ihre Prüfung gezielter einsetzen. Das Modell ersetzt weder Abrechnungsregeln noch fachliche Entscheidungen. Über die Modellentwicklung hinaus umfasste meine dokumentierte Arbeit bei CareCloud die Anforderungserhebung beim Klinikpersonal, technische Spezifikationen, die Automatisierung von Abrechnungsschritten mit n8n und Anwenderakzeptanztests vor Releases. Diese Aufgaben verbinden das Modell mit dem täglichen Abrechnungsablauf, statt Accuracy als einziges Ergebnis zu betrachten.

| Technische Anforderung | Lösung |
| --- | --- |
| Riskante Anträge vor Einreichung erkennen | Natural Language Processing (NLP) und überwachte Klassifikation |
| Aus historischen Ergebnissen lernen | Training mit Abrechnungsdaten und Rückweisungslabels |
| Abhängigkeit von einem Klassifikator reduzieren | Kombination mehrerer Modelle im Ensemble |
| Scores für Mitarbeiter nutzbar machen | Priorisierte menschliche Prüfwarteschlange |
| Unsichere automatische Korrekturen vermeiden | Endgültige Entscheidung beim autorisierten Fachpersonal |

## Daten und Informationsgrenze vor Einreichung

Ich trainierte mehrere NLP-Klassifikatoren mit **200.000 Abrechnungsdatensätzen**. Die Zielvariable beschreibt das Rückweisungsrisiko: $y=1$ bei Rückweisung, sonst $y=0$. Ein belastbarer Datensatz benötigt eine klare Definition, wann jedes Merkmal verfügbar ist und wann das Ergebnis einer Rückweisung erfasst wird.

| Mögliche Eingabe | Technische Begründung |
| --- | --- |
| Abrechnungsbeschreibung oder kurzer Freitext | Textmuster können Unstimmigkeiten anzeigen |
| Vollständigkeit von Pflichtfeldern | Indikatoren fehlender Felder kodieren strukturelle Probleme |
| Bekannte Codes und kategoriale Attribute | Können unterschiedliche Antragstypen und Prüfmuster erfassen |
| Historisches Ergebnis | Überwachtes Label, niemals Merkmal desselben Antrags |
| Rückweisungsgrund nach Einreichung | Aus den Merkmalen vor Einreichung ausschließen |

Dies sind beispielhafte Möglichkeiten zur Merkmalskonstruktion, kein veröffentlichtes Schema des internen CareCloud-Datensatzes. Die ursprünglichen Tabellen, exakten Merkmale und trainierten Modellartefakte sind nicht öffentlich verfügbar.

![Konzeptionelle Pipeline: historische und neue Anträge, Merkmalsextraktion, Modellensemble, Prüfwarteschlange und Ergebnisüberwachung.](/case-claims-architecture.svg)

*Technische Rekonstruktion des beschriebenen Arbeitsablaufs. Merkmalsalgorithmen, Voting-Regel und Monitoring veranschaulichen mögliche Implementierungen, nicht den wiederhergestellten internen Aufbau.*

## Abrechnungstext in numerische Merkmale umwandeln

Ein Textklassifikator muss Zeichenketten in Vektoren umwandeln. Eine interpretierbare Möglichkeit ist Term Frequency–Inverse Document Frequency (TF-IDF). Häufige Wörter tragen weniger bei als Begriffe, die Dokumente voneinander unterscheiden. Für eine vereinfachte, unnormalisierte Variante mit geglätteter IDF gilt:

$$
x_{d,t}=\mathrm{tf}(t,d)\left[1+\ln\frac{1+N}{1+\mathrm{df}(t)}\right]
$$

Hier bezeichnet $N$ die Anzahl der Trainingsdokumente, $\mathrm{df}(t)$ zählt die Dokumente, die den Begriff $t$ enthalten, und $\mathrm{tf}(t,d)$ die Häufigkeit des Begriffs im Dokument $d$.

Angenommen, ein fiktiver Trainingskorpus umfasst 100 Dokumente: Das Wort "incomplete" kommt in 10 davon und in einem neuen Antrag zweimal vor. Der unnormalisierte Merkmalswert beträgt:

$$
2\left[1+\ln\frac{101}{11}\right]\approx6.43
$$

Ein produktiver Vektorisierer normalisiert häufig den gesamten Dokumentvektor; die endgültige Koordinate kann daher abweichen. Wort- und Zeichen-N-Gramme sind Alternativen, wenn Abkürzungen, Schreibfehler oder Wortkombinationen wichtig sind. Die [scikit-learn-Dokumentation zu Textmerkmalen](https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction) beschreibt diese Darstellungen.

## Klassifikationsmodelle auswählen und Vorhersagen kombinieren

Das Projekt setzte mehrere NLP-Klassifikatoren ein. Die genauen Modelltypen, Hyperparameter und die Fusionsregel des Ensembles sind nicht öffentlich dokumentiert. Ein reproduzierbarer Entwurf könnte diese Alternativen vergleichen:

| Kandidatenmodell | Warum evaluieren? |
| --- | --- |
| Logistische Regression | Schnelle, interpretierbare lineare Basis für sparse Textmerkmale |
| Kalibrierte lineare SVM | Verarbeitet hochdimensionale sparse Textmerkmale |
| Gradient-Boosted Trees | Erfassen nichtlineare Wechselwirkungen in strukturierten Merkmalen |
| Transformer-Encoder | Erlernt kontextbezogene Textrepräsentationen bei höherem Rechenaufwand |

Ein logistischer Klassifikator berechnet einen linearen Logit und bildet ihn über die Sigmoid-Funktion auf eine Wahrscheinlichkeit ab.

$$
z=w^\top x+b,\qquad p(y=1\mid x)=\frac{1}{1+e^{-z}}
$$

Sind die Wahrscheinlichkeiten zur Kombination geeignet, ist gewichtetes Soft Voting eine mögliche Fusionsregel:

$$
s(x)=\sum_{m=1}^{M}\alpha_m p_m(y=1\mid x),\qquad \alpha_m\geq0,\quad\sum_m\alpha_m=1
$$

| Beispielklassifikator | Score | Gewicht | Beitrag |
| --- | ---: | ---: | ---: |
| Modell A | 0,80 | 0,35 | 0,28 |
| Modell B | 0,55 | 0,40 | 0,22 |
| Modell C | 0,60 | 0,25 | 0,15 |
| Ensemble | | 1,00 | 0,65 |

Bei einer Prüfschwelle von 0,50 löst der gemeinsame Score von 0,65 eine Prüfung aus. Dies ist ein durchgerechnetes synthetisches Beispiel, keine Angabe der tatsächlichen Koeffizienten oder Scores des Projekts. Voting kann die Abhängigkeit von Fehlern eines einzigen Modells reduzieren, wenn Modellvielfalt und Validierung die Kombination stützen. Ein Score von 0,65 ist nicht automatisch eine kalibrierte Ereigniswahrscheinlichkeit von 65 %.

## Modellevaluation: Was die berichtete Accuracy bedeutet

Das NLP-Ensemble erreichte laut Projektdokumentation **rund 90 % Test-Accuracy**. Die genaue Testdatensatzgröße, die gemessene Precision, der Recall und die gewählte Schwelle sind nicht öffentlich dokumentiert. Accuracy allein sagt nicht aus, wie oft riskante Anträge übersehen werden.

Für die positive Klasse (Rückweisung) gelten diese zentralen Kennzahlen:

$$
\mathrm{Accuracy}=\frac{TP+TN}{TP+TN+FP+FN}
$$

$$
\mathrm{Precision}=\frac{TP}{TP+FP},\qquad \mathrm{Recall}=\frac{TP}{TP+FN}
$$

$$
F_1=\frac{2\,\mathrm{Precision}\,\mathrm{Recall}}{\mathrm{Precision}+\mathrm{Recall}}
$$

Betrachten wir eine **synthetische** Auswertungsmenge von 1.000 Anträgen mit 120 tatsächlichen Rückweisungen. Bei der Schwelle 0,50:

| Tatsächliches Ergebnis / Entscheidung | Zur Prüfung markieren | Nicht markieren |
| --- | ---: | ---: |
| Zurückgewiesen | 90 (TP) | 30 (FN) |
| Nicht zurückgewiesen | 50 (FP) | 830 (TN) |

Die hypothetische Accuracy beträgt $920/1000=92\%$, die Precision $90/140\approx64.3\%$, der Recall $90/120=75\%$ und der F1-Wert etwa 69,2 %. Ein Modell, das nie etwas markiert, erreicht in diesem Beispieldatensatz 88 % Accuracy, erkennt jedoch keine einzige Rückweisung. Deshalb müssen Kennzahlen der positiven Klasse berücksichtigt werden.

Um die Messung von Fortschritt zu zeigen, vergleichen wir eine hypothetische Einzelmodell-Basis und ein verbessertes Ensemble auf **derselben synthetischen Auswertungsmenge**, jeweils bei Schwelle 0,50:

| Editierbare Beispielkennzahl | Basis: Einzelmodell | Verbessert: Ensemble | Änderung |
| --- | ---: | ---: | ---: |
| Richtig positiv | 72 | 90 | +18 |
| Falsch positiv | 72 | 50 | -22 |
| Falsch negativ | 48 | 30 | -18 |
| Richtig negativ | 808 | 830 | +22 |
| Accuracy | 88,0 % | 92,0 % | +4,0 PP |
| Precision | 50,0 % | 64,3 % | +14,3 PP |
| Recall | 60,0 % | 75,0 % | +15,0 PP |
| F1 | 54,5 % | 69,2 % | +14,7 PP |

Dieses Rechenbeispiel demonstriert die gewünschte Verbesserung: mehr tatsächliche Rückweisungen erkennen, unnötige Markierungen reduzieren und den Prüfaufwand begrenzen. Prozentpunkte (PP) sind Differenzen zwischen Prozentwerten.

![Synthetisches Modellevaluations-Dashboard mit Konfusionsmatrix für 1000 Datensätze, 92 % Accuracy, 64,3 % Precision, 75 % Recall und 69,2 % F1.](/case-claims-evaluation.svg)

*Evaluationsdashboard für das obige Rechenbeispiel mit 1.000 Anträgen.*

## Eine Schwelle passend zur Prüfkapazität wählen

Versicherer und Antragstypen unterscheiden sich in ihren Rückweisungsraten. Ein Klassifikator braucht eine klare Nutzungspolitik: Eine zu niedrige Schwelle kann die Prüfer überlasten; eine zu hohe Schwelle kann relevante Risiken übersehen. Im synthetischen Datensatz könnten folgende konsistente Szenarien entstehen.

| Schwelle | Prüfwarteschlange | Erkannte Rückweisungen | Recall | Precision |
| ---: | ---: | ---: | ---: | ---: |
| 0,30 | 228 | 108 | 90,0 % | 47,4 % |
| 0,50 | 140 | 90 | 75,0 % | 64,3 % |
| 0,70 | 86 | 66 | 55,0 % | 76,7 % |

$$
\text{Prüfrate}=\frac{TP+FP}{N}
$$

Bei der Schwelle 0,50 kommen hypothetisch 140 von 1.000 Anträgen in die Warteschlange: 14 %. Hat das Team Kapazität für 100 Prüfungen, passt in diesem Beispiel die Schwelle 0,70; dafür werden gegenüber 0,50 insgesamt 24 Rückweisungen weniger erkannt. Tatsächliche Schwellen sollten auf Validierungsdaten mit realen Arbeitslasten und genehmigten Kosten optimiert werden. Eine Kalibrationskurve kann zeigen, ob vorhergesagte Wahrscheinlichkeiten mit beobachteten Häufigkeiten übereinstimmen.

## Von der Modellausgabe zum Abrechnungsdashboard

Ein Spezialist braucht eine konkrete Handlungsmöglichkeit, nicht nur eine Wahrscheinlichkeit. Eine passende Benutzeroberfläche sortiert Anträge nach Risikoscore, zeigt eine nicht sensible Antrags-ID sowie den Anlass für die Prüfung und erlaubt die Erfassung des Prüfergebnisses. Die Erklärung sollte bekannte Validierungsfehler von modellbasierten Hinweisen unterscheiden.

![Selbst entwickeltes, fiktives Abrechnungsdashboard mit priorisierter Prüfwarteschlange, Beispiel-IDs, Scores, Status und Entscheidungsschwelle.](/case-claims-dashboard.svg)

*Dashboard-Entwurf mit Beispieldaten, Scores und Prüfstatus.*

![Früheres Dashboard-Konzept mit fiktiver Abrechnungsübersicht.](/claims-overview.webp)

*Dashboard-Entwurf: Abrechnungsübersicht.*

![Früheres Dashboard-Konzept mit fiktiven Antragsdetails.](/claims-detail.webp)

*Dashboard-Entwurf: Prüfung eines einzelnen Antrags.*

Der Prüfer kann den Antrag mit den Quelldaten vergleichen und entscheiden, ob ein Feld korrigiert, eine Klärung eingeholt oder der Antrag weiterbearbeitet werden sollte. Die Modellmarkierung ändert die **Priorität**, nicht den Rechnungsbetrag, die Versicherungsentscheidung oder den Einreichungsstatus.

## Data Leakage vermeiden und Generalisierung evaluieren

Ein Modell kann scheinbar sehr gut sein, wenn es versehentlich zukünftige Informationen sieht. Die endgültigen Rückweisungscodes des Versicherers dürfen beispielsweise nicht zur Prognose verwendet werden, bevor der Antrag abgeschickt wurde.

| Risiko | Empfohlene Schutzmaßnahme bei der Validierung |
| --- | --- |
| Derselbe Antrag in mehreren Datenpartitionen | Antragsversionen vor der Aufteilung gruppieren |
| Merkmal aus der Rückweisungsantwort | Zeitgrenze vor Einreichung durchsetzen |
| Vektorisierer mit Testdokumenten trainiert | Transformationen ausschließlich auf Trainingsdaten fitten |
| Veränderte Regeln oder Antragstypen | Spätere Zeiträume testen, Drift überwachen |
| Schwelle auf Testdaten gewählt | Auf Validierung optimieren, abschließenden Holdout reservieren |

Eine zeitliche oder gruppierte Aufteilung kann die zukünftige Nutzung besser abbilden als eine zufällige Aufteilung fast identischer Datensätze. Klassenspezifische Kennzahlen, Kalibration und Leistung je Antragstyp sollten verfolgt werden. Die [scikit-learn-Hinweise zu Data Leakage](https://scikit-learn.org/stable/common_pitfalls.html#data-leakage) erläutern die strikte Trennung von Vorverarbeitung, Training und Test. Diese Schutzmaßnahmen würde ich überprüfen, bevor ich stärkere externe Leistungsangaben mache; die ursprünglichen Split-Manifeste sind nicht öffentlich.

## Latenz, Skalierbarkeit und Monitoring

Ein Dienst vor der Einreichung sollte einen Datensatz schnell genug bewerten, damit die Arbeit der Spezialisten reibungslos bleibt. Eine nützliche Zerlegung ist:

$$
T_{\mathrm{request}}=T_{\mathrm{input}}+T_{\mathrm{features}}+T_{\mathrm{models}}+T_{\mathrm{fusion}}+T_{\mathrm{response}}
$$

Merkmale können gegebenenfalls einmal berechnet und für alle Modelle wiederverwendet werden. Unabhängige Klassifikatoren lassen sich teilweise parallel ausführen. Unveränderliche Vokabulare zu cachen und Modelle beim Dienststart zu laden, verhindert wiederholte Arbeit. Dominieren parallel laufende Modelle die Anfrage, kann ihr gemeinsamer Zeitbedarf inklusive Scheduling-Overhead näher an der Latenz des langsamsten Modells als an der Summe aller Inferenzzeiten liegen.

Median und 95. Perzentil der End-to-End-Latenz, Durchsatz, Warteschlangengröße, Score-Drift und Modellversion sollten gemessen werden. Bei einem Timeout muss wieder die gewöhnliche autorisierte Prüfung greifen, statt die fehlgeschlagene Vorhersage stillschweigend als sicher einzustufen. Ein hypothetischer Benchmark macht die Optimierung konkret. Angenommen, eine Basisversion berechnet Merkmale wiederholt und führt Modelle ineffizient aus, während eine überarbeitete Variante Merkmale wiederverwendet und unnötige sequentielle Arbeit vermeidet:

| Synthetisches Zeitbudget pro Anfrage | Vorher | Nachher |
| --- | ---: | ---: |
| Eingabe | 15 ms | 15 ms |
| Merkmalsextraktion | 30 ms | 15 ms |
| Modellberechnung | 55 ms | 35 ms |
| Fusion | 10 ms | 5 ms |
| Antwort | 10 ms | 10 ms |
| Gesamt | 120 ms | 80 ms |

Die beispielhafte Zeitersparnis beträgt $(120-80)/120=33.3\%$, entsprechend einer $1.5\times$ Beschleunigung. Die Zahlen bilden ein beispielhaftes Latenzbudget, keinen gemessenen Benchmark.

## Ergebnisse, Verantwortung und Referenzen

| Evidenzkategorie | Was bekannt ist |
| --- | --- |
| Datensatzgröße | 200.000 Abrechnungsdatensätze |
| Modellansatz | Mehrere NLP-Klassifikatoren im Ensemble |
| Modellergebnis | Berichtete Test-Accuracy rund 90 % |
| Operatives Ergebnis | Risikomarkierungen helfen bei der Priorisierung |
| Öffentlich nicht belegt | Exakte Modelltypen, Split-Größen, Precision, Recall, Latenz und finanzielle Einsparungen |

Der Umgang mit medizinischen Abrechnungsdaten erfordert angemessene Zugriffskontrollen, eingeschränkte Protokolle, verschlüsselte Übertragung, sorgfältige Aufbewahrung und autorisierte Nutzung. Für öffentliche Demonstrationen verwende ich ausschließlich fiktive Beispiele statt echter Datensätze; reale Implementierungen benötigen eine Datenschutz- und Sicherheitsprüfung. Siehe [HHS-Hinweise zur De-Identifikation](https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html).

Wichtig war die Erkenntnis, dass Modelle schon vor dem Versand eines Antrags helfen können. Vertrauenswürdige Technik umfasst jedoch den gesamten Prozess: zeitlich korrekt verfügbare Merkmale, validierte Modelle, eine verständliche Prüfwarteschlange und menschliche Kontrolle.

**Offen zugängliche Forschungsarbeiten zu den hier veranschaulichten Methoden** (kein Nachweis, dass diese exakten Algorithmen ursprünglich verwendet wurden):

- Thorsten Joachims (1998), [Text Categorization with Support Vector Machines](https://www.cs.cornell.edu/people/tj/publications/joachims_98a.pdf). Erklärt den Einsatz von Support-Vector-Klassifikatoren für hochdimensionale sparse Textmerkmale.
- Thomas G. Dietterich (2000), [Ensemble Methods in Machine Learning](https://web.engr.oregonstate.edu/~tgd/publications/mcs-ensembles.pdf). Erläutert Modellvielfalt und mögliche Ensemble-Vorteile gegenüber einzelnen Klassifikatoren.
- Guo et al. (2017), [On Calibration of Modern Neural Networks](https://proceedings.mlr.press/v70/guo17a.html). Zeigt, weshalb die Konfidenzkalibration eine eigenständige Aufgabe ist; ein Modellscore ist nicht automatisch eine zuverlässige Wahrscheinlichkeit.

Weitere technische Referenzen: [Klassifikationsevaluation](https://scikit-learn.org/stable/modules/model_evaluation.html#classification-metrics), [Ensemble-Methoden und Voting](https://scikit-learn.org/stable/modules/ensemble.html#voting-classifier) und [Wahrscheinlichkeitskalibration](https://scikit-learn.org/stable/modules/calibration.html).
