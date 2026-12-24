## Das Problem: Patientenanrufe enden nicht mit der Sprechstunde

Bei CareCloud entwickelte ich einen KI-Sprachassistenten, der routinemäßige Terminanfragen rund um die Uhr bearbeiten kann. In einem Anruf kann ein Patient beispielsweise darum bitten, einen Termin zu verschieben und nach seinen Laborergebnissen fragen. Die Terminänderung muss bestätigt werden, während die Laboranfrage als separate Aufgabe an das Behandlungsteam weitergeleitet wird.

Die Herausforderung bestand nicht nur in der Spracherkennung. Das System sollte ein unvorhersehbares Telefongespräch schnell und sicher mit strukturierten Praxisabläufen verbinden. Ich nahm Anforderungen direkt von Praxispersonal auf, erstellte technische Spezifikationen und führte vor Veröffentlichungen Anwenderakzeptanztests durch. Im Mittelpunkt stand ein zuverlässiger Terminablauf bei gleichzeitig flüssigeren Gesprächen.

| Anforderung | Lösungsansatz |
| --- | --- |
| Erreichbarkeit außerhalb der Sprechzeiten | Routineanfragen jederzeit entgegennehmen |
| Korrekte Patientenzuordnung | Datensatz suchen und Identität verifizieren |
| Natürliches Gespräch | Audio kontinuierlich streamen |
| Korrekte Terminänderungen | Verfügbarkeit abfragen und Änderung bestätigen |
| Klinische Grenzen | Rezept- und Laboranfragen an das Behandlungsteam leiten |
| Reaktionsgeschwindigkeit | Wartezeit bis zur Sprachausgabe reduzieren |

## Systemarchitektur: eine Streaming-Sprachpipeline

Ich verwendete **LiveKit** für die Echtzeit-Audioübertragung, **Deepgram** für die automatische Spracherkennung und **n8n** zur Orchestrierung strukturierter Arbeitsabläufe. Der Agent erkennt die gewünschte Aufgabe und gibt über LiveKit eine gesprochene Antwort aus.

![Konzeptionelle Architektur: LiveKit empfängt Audio, Deepgram transkribiert es, der Agent interpretiert die Anfrage, n8n führt Praxisabläufe aus und die Antwort wird vorgelesen.](/case-voice-architecture.svg)

*Eigene konzeptionelle Darstellung. LiveKit, Deepgram und n8n sind für das Projekt dokumentiert; die genauen Dialogmodell- und Sprachsynthese-Konfigurationen liegen nicht vor. Die gezeigten Sicherheitsprüfungen sind Designgrenzen, kein Audit implementierter Kontrollen.*

| Schicht | Aufgabe |
| --- | --- |
| Medientransport | Ein- und ausgehendes Audio übertragen |
| ASR/STT | Gesprochene Wörter in vorläufigen und finalen Text umwandeln |
| VAD und Endpointing | Sprachaktivität und das Ende eines Gesprächsbeitrags bestimmen |
| Dialogsteuerung | Absicht, Angaben und Gesprächszustand erfassen |
| Workflow-Orchestrierung | Erlaubte API-Aktion ausführen und Ergebnis abrufen |
| TTS | Synthetisierte Sprache zurückstreamen |

Die Forschung zur [rekurrenten Sequenztransduktion](https://arxiv.org/abs/1211.3711) veranschaulicht, wie neuronale Systeme unterschiedlich lange Eingaben in Textfolgen umwandeln können. [Voice Activity Projection](https://arxiv.org/abs/2205.09812) untersucht das Lernen von Vorhersagen des Sprecherwechsels. Die Publikationen dienen als technischer Hintergrund und belegen nicht, dass die exakten veröffentlichten Architekturen eingesetzt wurden.

Verschiedene Modelle können diese Schichten implementieren. Ein neuronales ASR-Modell kann akustische und sprachliche Repräsentationen verwenden; ein kontextbezogenes Sprachmodell kann strukturierte Felder extrahieren, und ein neuronales TTS-Modell kann Audio erzeugen. Das sind mögliche Implementierungen, keine Aussagen über die konkret eingesetzten Modellversionen.

## Von Audio zu Text und das Erkennen des Gesprächsendes

Streaming-ASR empfängt kurze Audiodatenblöcke, statt auf eine vollständige Aufnahme zu warten. Ein probabilistischer Erkenner schätzt die wahrscheinlichste Wortfolge anhand des beobachteten Audios:

$$
\hat{w}=\arg\max_w P(w\mid x_{1:T})
$$

$x_{1:T}$ ist die Folge der Audiobeobachtungen, $w$ eine mögliche Wortfolge. Vorläufige Hypothesen können sich ändern, wenn weitere Audiodaten eintreffen. Ein Workflow darf auf Basis eines unbestätigten Teiltranskripts keine Aktion verbindlich ausführen.

Ein beispielhafter Audiostrom mit 16 kHz enthält in einem 20-ms-Frame $16000(0.020)=320$ Samples. Bei 16 Bit pro Sample sind das 640 Byte unkomprimiertes Mono-PCM. Der tatsächliche Netzwerktransport kann andere Codecs und Paketgrößen verwenden.

Hintergrundgeräusche konnten eine Antwort auslösen, obwohl der Anrufer nur pausierte. Eine mögliche Gegenmaßnahme ist die Geräuschunterdrückung mit anschließender VAD-basierter Erkennung. Beschreibt $p_t$ die Sprachwahrscheinlichkeit im Frame $t$, gilt als einfache Definition:

$$
v_t=\mathbf{1}[p_t>\tau]
$$

Ein beispielhafter Grenzwert von 15 aufeinanderfolgenden 20-ms-Frames ohne Sprache entspricht 300 ms. Ein kürzerer Schwellenwert reduziert die Reaktionszeit, kann aber Denkpausen falsch deuten. Ein längerer Wert vermeidet manche Unterbrechungen auf Kosten der Latenz. Komplexere Detektoren können zusätzlich semantische und prosodische Hinweise nutzen.

## Absicht erkennen und Aktionen bestätigen

Angenommen, ein Anrufer fragt: „Kann ich meinen Termin von Dienstag auf Freitagvormittag verschieben?“ Die Dialogsteuerung muss die Absicht und ihre Parameter trennen und fehlende Angaben erkennen.

| Feld | Fiktives Beispiel |
| --- | --- |
| Absicht | Termin verschieben |
| Bestehender Termin | Dienstag |
| Gewünschtes Datum | Freitag |
| Bevorzugte Zeit | Vormittags |
| Gewählter Termin | Freitag, 10:00 |
| Bestätigung | Ja, nach Wiederholung der Änderung |

Der Agent sucht nach einem passenden Datensatz, stellt Fragen zur Identitätsprüfung, ermittelt verfügbare Termine und bestätigt die konkrete Änderung vor der Übermittlung.

Ein Klassifikator oder ein Sprachmodell mit eingeschränkter Ausgabe kann mögliche Absichten anhand der Logits $z_i$ und einer Softmax-Funktion bewerten:

$$
P(I=i\mid x)=\frac{e^{z_i}}{\sum_j e^{z_j}}
$$

Für die beispielhaften Logits $(2.4,1.0,0.2)$ für Terminverschiebung, Neubuchung und Rückruf ergeben sich etwa $(0.74,0.18,0.08)$. Das ist eine mathematische Veranschaulichung, keine gemessene Modellkonfidenz. Auch eine hohe Konfidenz ersetzt weder Identitätsprüfung noch Bestätigung.

In einem robusten Design sind Dialogzustand und Berechtigung strikt getrennt. Das Sprachmodell schlägt die nächste Aktion vor; Backend-Regeln prüfen erlaubte Aktionen, Pflichtfelder und die Bestätigung des Anrufers vor einer Änderung.

## Workflow-Orchestrierung: Anruf mit n8n verbinden

Ich verknüpfte den Agenten mit Abläufen für die Patientensuche, Verfügbarkeitsabfrage sowie Terminbuchungen, -verschiebungen und -stornierungen. Bei Rezepten und Laborergebnissen wird eine Aufgabe zur Prüfung durch das Behandlungsteam erzeugt, statt eine klinische Entscheidung zu treffen.

| Workflow-Aktion | Erwartetes Verhalten |
| --- | --- |
| Patientensuche | Nur für die Verifizierung nötige Daten zurückgeben |
| Verfügbarkeit | Zulässige freie Termine ermitteln |
| Bestätigte Buchung | Gewählten Termin speichern und tatsächliches Ergebnis liefern |
| Bestätigte Stornierung | Zu stornierenden Termin vorher verifizieren |
| Rezeptanfrage | Aufgabe zur klinischen Prüfung anlegen |
| Laboranfrage | Folgeaufgabe ohne Interpretation des Ergebnisses erstellen |

Bei einem verspäteten Backend-Ergebnis oder Verbindungsabbruch darf der Agent keinen Erfolg versprechen. Ein robustes Design nutzt Timeouts, nachvollziehbare Aktions-IDs und idempotente Wiederholungen. So kann eine Buchung überprüft werden, statt sie blind erneut auszuführen.

## Reduzierung der Antwortlatenz im Gespräch

Laut Projektbericht sank durch die Überarbeitung der Audiopipeline die Zeit zwischen dem Ende eines Satzes des Anrufers und dem Beginn der Agentenantwort von **3 Sekunden auf 0,2 Sekunden**.

![Vergleich der berichteten Antwortlatenz: 3000 ms Ausgangswert und 200 ms nach Optimierung; Differenz 2800 ms oder 93,3 Prozent.](/case-voice-latency.svg)

*Die Werte entsprechen dem berichteten Projektergebnis. Stichprobengröße, Testbedingungen, Messinstrumente und Perzentile liegen nicht vor. Es handelt sich nicht um ein garantiertes Service-Level-Ziel oder einen unabhängig wiederholten Benchmark.*

$$
\Delta L=L_{\text{vorher}}-L_{\text{nachher}}
=3.0-0.2=2.8\text{ s}
$$

$$
\text{Reduktion}=\frac{3.0-0.2}{3.0}\times100
=93.33\%
$$

Die ursprüngliche Verzögerung betrug das 15-Fache der berichteten optimierten Verzögerung, da $3.0/0.2=15$. Dieses Verhältnis gilt für die Zeit bis zum Beginn der Antwort, nicht für die Gesamtdauer eines Anrufs oder den Durchsatz.

Für eine sequenzielle Pipeline bietet sich folgendes diagnostisches Modell an:

$$
L\approx L_{\text{end}}+L_{\text{ASR}}+L_{\text{dialogue}}+L_{\text{TTS}}+L_{\text{transport}}
$$

Wenn die Antwort von einem Backend-Ergebnis abhängt, kommt die Workflow-Latenz hinzu. Streaming kann Stufen überlappen lassen, sodass die Summe nomineller Stufendauern größer als die reale Wartezeit sein kann. Die exakten Beiträge sind für dieses Projekt nicht dokumentiert.

| Stufe | Mögliche Optimierung | Wichtiger Zielkonflikt |
| --- | --- | --- |
| Turn-Ende | Stille und kontextbasierte Erkennung abstimmen | Falsch erkannte Gesprächsenden |
| ASR | Streaming und Zwischentranskripte verwenden | Instabile Teiltranskripte |
| Dialoggenerierung | Kompakten Kontext nutzen, ersten Antwortteil streamen | Vorschnelle Antworten |
| Workflow-Aufruf | Redundante Requests vermeiden, Timeouts setzen | Aktualität, zuverlässige Schreibvorgänge |
| TTS / Audioausgabe | Audio streamen statt gesamte Antwort puffern | Flüssige Ausgabe und Unterbrechbarkeit |

Das sind Ansätze für ähnliche Systeme, keine Aufzeichnung der genauen Änderungen, die zum Wert von 0,2 Sekunden führten.

Um die Messpunkte der Pipeline zu verdeutlichen, zeigt die folgende Tabelle eine vollständig hypothetische Zerlegung der gleichen Gesamtverzögerung. Die optimierte Spalte zeigt verbleibende Beiträge zum kritischen Pfad nach möglicher Überlappung, keine gemessenen Laufzeiten einzelner Komponenten. Vorausgesetzt wird eine einfache erste gesprochene Antwort ohne blockierende Backend-Aktion.

| Beispielhafte Stufe | Vorher (ms) | Nachher (ms) |
| --- | ---: | ---: |
| Turn-Ende bestimmen | 850 | 40 |
| Verbleibende ASR-Arbeit | 750 | 50 |
| Erster Dialogabschnitt | 700 | 40 |
| Erstes TTS-Audio | 500 | 40 |
| Netzwerk und Wiedergabe | 200 | 30 |
| Gesamt | 3.000 | 200 |

*Beispielrechnung zum kritischen Pfad mit illustrativen Stufenwerten statt aufgezeichneter CareCloud-Telemetrie.*

## Observability: Entwurf des Monitoring-Dashboards

Ein Sprachsystem sollte aus Sicht der Anrufer beobachtet werden, nicht nur über die Dauer einzelner API-Aufrufe. Das folgende Dashboard veranschaulicht das Betriebsmonitoring eines Voice Agents.

![Fiktives Voice-Agent-Dashboard: 120 Testanrufe, 74 abgeschlossene Abläufe, 28 Übergaben an Mitarbeiter, 18 offene oder klärungsbedürftige Anrufe sowie beispielhafte p50- und p95-Latenzen.](/case-voice-dashboard.svg)

*Eigener Dashboard-Entwurf mit Demonstrationswerten und anonymen Test-IDs statt realer CareCloud-Patientendaten oder Telemetrie.*

Die Antwortlatenz hängt von Anrufen und der Aufgabenkomplexität ab. Der Median (p50) beschreibt typische Werte; p95 bezeichnet eine Schwelle, innerhalb der etwa 95 % der beobachteten Antwortlatenzen liegen. Für $N$ Gesprächsbeiträge lässt sich p95 aus den sortierten Latenzen schätzen:

$$
Q_{0.95}=L_{(\lceil0.95N\rceil)}
$$

Median und lange Ausreißer sollten gemeinsam überwacht werden. Einfache gesprochene Antworten sollten von Antworten mit notwendigem Datenbankzugriff unterschieden werden.

## Evaluation: Genauigkeit, Aufgabenerfolg und Generalisierung

Ein Testprogramm sollte Transkriptionsgenauigkeit, Intent-Klassifikation, sachliche Korrektheit, sichere Aufgabenausführung und Unterbrechungen unabhängig voneinander messen.

Für ASR misst die Word Error Rate (WER) die Bearbeitungsoperationen relativ zu einem menschlichen Referenztranskript:

$$
\operatorname{WER}=\frac{S+D+I}{N}
$$

Bei einem beispielhaften Referenztranskript mit 20 Wörtern, zwei Ersetzungen, einer Löschung und einer Einfügung beträgt die WER $(2+1+1)/20=20\%$. Dieser Wert ist beispielhaft und kein Projektergebnis.

| Evaluationsbereich | Vorgeschlagene Kennzahl |
| --- | --- |
| Spracherkennung | WER je Akzent und Geräuschsituation |
| Turn-Erkennung | Falsche Unterbrechungen und verfrühte Antworten |
| Intent-Routing | Precision, Recall und Konfusionsmatrix |
| Aufgabenausführung | Bestätigte erfolgreiche Aktionen / zulässige Versuche |
| Latenz | p50, p95 und p99 der akustischen Antwortverzögerung |
| Sicherheit | Unzulässige Offenlegungen oder unbestätigte Änderungen (Ziel null) |

Der folgende beispielhafte Testvergleich zeigt, wie ein Release konsistent bewertet werden könnte. Die 120 Anrufe entsprechen der Dashboard-Stichprobe; der Geräuschtest nutzt eine separate Stichprobe mit 100 Ereignissen.

| Beispielhafter Test | Ausgangswert | Aktualisiert | Differenz |
| --- | ---: | ---: | ---: |
| Abgeschlossene Abläufe / 120 Testanrufe | 65 (54,2 %) | 74 (61,7 %) | +7,5 Prozentpunkte |
| Falsche Antworten / 100 Geräusche | 20 (20 %) | 5 (5 %) | -15 Prozentpunkte |

*Beispielhafte Evaluation. Die Werte dienen zur Veranschaulichung; ein kontrollierter Vergleich hält Testszenarien und Definitionen konstant.*

Generalisierung ist wichtig: Anrufer können ungewohnte Akzente haben, schnell sprechen, sich korrigieren, unterschiedliche Absichten verfolgen oder aus lauter Umgebung anrufen. Bei Fine-Tuning helfen personengetrennte und zeitbasierte Trainings-/Testsplits gegen Überschneidungen und Datenlecks. Prompt-basierte Systeme benötigen einen unangetasteten Szenarien-Testdatensatz; nach Änderungen an Prompts, Workflows oder Modellen wird er erneut geprüft. Ein entsprechender Benchmark-Datensatz ist für dieses Projekt nicht belegt.

## Sicherheit, Datenschutz und Fehlerfälle

Der Agent respektiert die Grenze zwischen Administration und klinischer Versorgung. Er kann eine Rezept- oder Laboranfrage aufnehmen, doch Verschreibung und Befundinterpretation bleiben Aufgabe des Behandlungsteams.

| Fehlerfall | Sichere Designreaktion |
| --- | --- |
| Mehrere passende Patientendatensätze | Keine Details preisgeben, an Mitarbeiter weiterleiten |
| Identitätsprüfung schlägt fehl | Sensible Aktionen stoppen und eskalieren |
| Anrufer ändert seine Entscheidung | Veraltete Absicht verwerfen und erneut bestätigen |
| Workflow-Timeout oder Fehler | Erklären, dass die Ausführung nicht bestätigt ist |
| Geräusch oder Unterbrechung | Sprachausgabe stoppen und Klärung ermöglichen |
| Klinische Beratung oder dringende Anfrage | Klinisch genehmigte Eskalationsregeln beachten; keine Diagnose stellen |

Gesundheitssysteme verarbeiten sensible Informationen. Mögliche Schutzmaßnahmen umfassen Datenminimierung, Zugriffskontrolle, geschützte Übertragung und Speicherung, redigierte Protokolle, geeignete Aufbewahrung und Prüfung von Anbietervereinbarungen. HIPAA-Konformität hängt von einer umfassenderen Bewertung von Technik, Verträgen, Governance und Prozessen ab; dieses Portfolio bescheinigt keine Konformität der Implementierung.

## Betriebliche Wirkung und nächste Messungen

Der bisherige Projektbericht schätzt rund **50 % weniger Zeitaufwand der Ärzte für Routineanfragen**. Das ist eine berichtete Schätzung, keine kontrollierte Zeitstudie. Der Agent verringerte auch wiederkehrende Terminierungsaufgaben des Empfangsteams; ein genauer finanzieller oder personeller Effekt wurde hier nicht gemessen.

Die Zeitersparnis könnte transparent geschätzt werden mit:

$$
T_{\text{saved}}=N(t_{\text{manual}}-t_{\text{remaining}})-T_{\text{review}}
$$

Beispiel: 100 fiktive Routineanfragen, vorher je 4 Minuten Arbeitsaufwand, 1,5 Minuten verbleibender Aufwand und 50 Minuten Gesamtprüfzeit. Die Ersparnis wäre $100(4-1.5)-50=200$ Minuten. Das illustriert eine Berechnungsmethode, kein reales CareCloud-Ergebnis.

Das klarste berichtete quantitative Ergebnis ist die Verbesserung der Antwortlatenz. In einer zukünftigen Studie würde ich Antwortlatenzen unter kontrollierten Netzbedingungen testen, Workflow-Erfolge und menschliche Eskalationen erfassen und die Arbeitslast vor und nach Einführung des Systems messen. Schnellere Antworten bedeuten nicht automatisch bessere Versorgung.

## Technische Quellen und weiterführende Literatur

- [Graves (2012): Sequence Transduction with Recurrent Neural Networks](https://arxiv.org/abs/1211.3711) — probabilistische Abbildung zwischen Sequenzen.
- [Ekstedt und Skantze (2022): Voice Activity Projection](https://arxiv.org/abs/2205.09812) — selbstüberwachtes Lernen von Sprecherwechseln.
- [LiveKit: Voice-Pipeline-Typen](https://docs.livekit.io/agents/models/pipelines/) — modulare Streaming-Spracharchitektur.
- [LiveKit: Session-Traces und Metriken](https://docs.livekit.io/reference/agents/session-traces/) — Latenzmessung und stufenweise Beobachtbarkeit.
- [Deepgram: Endpointing und Zwischenergebnisse](https://developers.deepgram.com/docs/understand-endpointing-interim-results) — Streaming-Transkription und Gesprächsgrenzen.
- [n8n-Dokumentation](https://docs.n8n.io/) — Workflow-Automatisierung und Integration.
- [HHS: Zusammenfassung der HIPAA Security Rule](https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html) — Sicherheitsmaßnahmen im Gesundheitswesen.
- [HHS: Business Associates](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/business-associates/index.html) — Verantwortlichkeiten von Anbietern und Geschäftspartnern.
