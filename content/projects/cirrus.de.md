## Das Problem: verlorene Zusagen nach Gesprächen

Ein aufgezeichnetes Supportgespräch kann eine Zusage enthalten, die niemand als Aufgabe erfasst. Bei CareCloud entwickelte ich Cirrus AI, damit Mitarbeitende statt kompletter Aufzeichnungen durchsuchbare Transkripte, Qualitätsbewertungen und zugewiesene Folgeaufgaben prüfen konnten. Ein am Gesprächsende versprochener Rückruf sollte nicht in einer Audiodatei verschwinden.

Bei CareCloud erhob ich Anforderungen direkt von Klinikmitarbeitenden, dokumentierte technische Spezifikationen und führte vor Veröffentlichungen User-Acceptance-Tests durch. Cirrus adressierte einen betrieblichen Engpass statt lediglich Audio in Text umzuwandeln. Das dokumentierte Projekt verbindet Gesprächsaufzeichnungen, automatische Spracherkennung (ASR), Qualitätsbewertungen und Aufgabenzuweisung. Es reduzierte den manuellen Prüfaufwand. Die folgenden Architekturdiagramme, Dashboard-Entwürfe und Rechenbeispiele erklären den Ablauf technisch.

| Problem | Lösung |
| --- | --- |
| Vollständige Aufzeichnungen anzuhören kostet Zeit | Durchsuchbares Transkript neben der Aufnahme |
| Prüfende müssen kritische Stellen finden | Qualitätsbewertung und evidenzbasierte Priorisierung |
| Zusagen können verloren gehen | Aufgaben extrahieren und Verantwortung zuweisen |
| Bewertung ohne Kontext kann irreführen | Transkript prüfen und relevante Audioausschnitte abhören |

## Architektur: von der Aufnahme zur Evidenz

Das System ruft Aufnahmen über eine API aus einer Datenbank ab und zeigt Aufnahme, Transkript, Bewertung und Folgeaufgaben zusammen an. Alle Elemente benötigen eine stabile Gesprächs-ID. Das folgende Diagramm veranschaulicht die funktionalen Schritte; es bedeutet nicht, dass alle optionalen Schutzmechanismen oder Modelle eingesetzt wurden.

![Konzeptionelle Architektur von Cirrus AI: Aufzeichnung, ASR, Qualitätsbewertung, Extraktion von Zusagen und Prüf-Dashboard.](/case-cirrus-pipeline.svg)

*Funktionale Rekonstruktion des dokumentierten Projekts. Das eingesetzte ASR-Modell, das Bewertungsmodell, der Datenbankanbieter und die Infrastruktur sind nicht unabhängig dokumentiert.*

| Komponente | Technische Aufgabe |
| --- | --- |
| Automatische Spracherkennung | Audio in Text umwandeln |
| Zeitliche Ausrichtung | Positionen im Audio erhalten |
| Sprecherdiarisierung (mögliche Erweiterung) | Sprecher und überlappende Beiträge unterscheiden |
| Sprachverarbeitung | Gesprächsqualität bewerten und Zusagen erkennen |
| API und Dashboard | Datensätze verbinden und menschliche Kontrolle ermöglichen |

Eine mögliche Umsetzung verwendet PostgreSQL zur Verknüpfung von Aufnahmen, Transkripten, Bewertungen und Aufgaben. FastAPI könnte Gesprächsdetails bereitstellen; React und TypeScript könnten Wiedergabe und Transkript synchronisieren. Das sind Optionen, keine bestätigten Angaben zum ursprünglichen Stack. Die [Whisper-Studie](https://arxiv.org/abs/2212.04356) beschreibt eine mögliche moderne Transformer-ASR-Modellfamilie; [pyannote.audio](https://arxiv.org/abs/1911.01255) behandelt neuronale Sprecherdiarisierung. Für Cirrus wird der Einsatz beider Modelle nicht behauptet.

## Spracherkennung und Wortfehlerrate

ASR schätzt die wahrscheinlichste Textsequenz aus einem akustischen Eingang $X$. Konzeptionell lässt sich ein Erkennungsmodell so beschreiben:

$$
\hat{Y}=\arg\max_Y P(Y\mid X)
$$

Ein autoregressives Modell kann diese Schätzung in Wahrscheinlichkeiten für aufeinanderfolgende Tokens zerlegen. Modelle unterscheiden sich in Architektur und Dekodierung; die Formel setzt kein bestimmtes Modell voraus.

Die Qualität wird häufig anhand eines Referenztranskripts als Wortfehlerrate (WER) gemessen:

$$
\mathrm{WER}=\frac{S+D+I}{N}
$$

$S$ bezeichnet Ersetzungen, $D$ Auslassungen, $I$ Einfügungen und $N$ die Anzahl der Referenzwörter. Bei 100 Wörtern mit drei Ersetzungen, zwei Auslassungen und einer Einfügung ergibt sich $(3+2+1)/100=6\%$. Das ist ein Rechenbeispiel, keine gemessene Cirrus-Fehlerrate.

| Beispielhafter Fehler | Mögliche Auswirkung |
| --- | --- |
| Falscher Sprecher | Zusage wird falscher Person zugeordnet |
| Ausgelassene Verneinung | Aus „Ich rufe nicht an“ wird „Ich rufe an“ |
| Falsche Zeitangabe | „Heute“ mit „morgen“ verwechselt |
| Überlappende Sprache | Teil einer wichtigen Zusage geht verloren |

Eine niedrige allgemeine WER genügt nicht. Bei kritischen Formulierungen zu Zeit, Zuständigkeit und Verneinung sollten Prüfende den Zeitstempel sehen und den Audioausschnitt anhören. Konfidenz kann Prüfungen priorisieren, beweist aber keine Richtigkeit.

## Qualitätssicherung: beispielhafte Bewertungsmathematik

Eine Bewertung sollte nachvollziehbare Kriterien zusammenfassen und kein endgültiges Urteil über Mitarbeitende darstellen. Die vier Faktoren und Werte sind hypothetisch und veranschaulichen ein transparentes Bewertungsmodell. Cirrus verfügte über Qualitätsbewertungen; die tatsächlich implementierte Gewichtung ist nicht verfügbar.

| Faktor | Gewicht | Beispielwert (0–100) | Beitrag |
| --- | ---: | ---: | ---: |
| Verständlichkeit | 0,30 | 90 | 27 |
| Empathie | 0,20 | 80 | 16 |
| Lösungsorientierung | 0,35 | 80 | 28 |
| Dokumentation | 0,15 | 73,33 | 11 |
| Summe | 1,00 | | 82 |

$$
Q=\sum_{i=1}^{4}w_iq_i,\qquad \sum_i w_i=1
$$

Beispiel: $Q=27+16+28+11=82$. Jede Bewertung sollte überprüfbare Hinweise enthalten. Bei fehlender Evidenz sollte das System eine Prüfung anstoßen, statt null Punkte oder ein Ergebnis zu erfinden. Gewichte und Schwellenwerte müssen mit Fachleuten vereinbart und anhand unabhängig bewerteter Beispiele validiert werden.

## Ein Dashboard für priorisierte Prüfungen

Der folgende Dashboard-Entwurf veranschaulicht Bewertungen, Aufgabenkategorien und Zuweisungen anhand von Beispieldaten.

![Fiktiver Dashboard-Entwurf: 120 Beispielgespräche, 24 markiert, 18 offene und 12 abgeschlossene Aufgaben sowie Tabelle und Aufgabenkategorien.](/case-cirrus-dashboard.svg)

*Beispiel: 24 von 120 Gesprächen markiert (20 %), 18 offene und 12 abgeschlossene Aufgaben. Pro Gespräch sind mehrere Aufgaben möglich.*

Weitere Dashboard-Entwürfe zeigen eine detaillierte Prüf- und Filteransicht.

![Früherer fiktiver Dashboard-Entwurf mit Gesprächsübersicht.](/cirrus-overview.webp)

![Früherer fiktiver Entwurf der Gesprächsdetailansicht.](/cirrus-detail.webp)

Ein Dashboard muss den Zugriff auf die Aufnahme erhalten und verwertbare Evidenz leichter auffindbar machen. Neben niedrigen Bewertungen sollten überfällige Zusagen und unsichere kritische Textstellen eigene Prüfwarteschlangen erhalten.

## Zusagen extrahieren, ohne Erledigung zu erfinden

Eine echte Folgeaufgabe ist nicht einfach ein Thema oder eine Anweisung. Sie benötigt eine offene Handlung, Zuständigkeit, Evidenz und, sofern vorhanden, einen Termin. Ein beispielhafter Datensatz enthält Gesprächs-ID, Handlung, zuständige Warteschlange, Fälligkeit, Evidenzzeitstempel und Prüfstatus.

![Fiktive Detailansicht eines Gesprächs mit Zeitstempel, beispielhafter Qualitätsbewertung und offener Prüfung einer Rückrufaufgabe.](/case-cirrus-detail.svg)

*Der Dialog ist synthetisch. Die beispielhafte Aufgabe besteht darin, Verfügbarkeit zu prüfen und zurückzurufen; sie bleibt zur menschlichen Prüfung offen, statt einen Termin bereits als verschoben zu markieren.*

| Beispielaussage | Interpretation |
| --- | --- |
| „Ich rufe heute Nachmittag zurück.“ | Offener Rückruf; Zuständigkeit und Zeitzone prüfen |
| „Ich habe gestern schon angerufen.“ | Vergangenes Ereignis, keine neue Aufgabe |
| „Ich rufe nicht mehr an.“ | Verneinte Zusage, keinen Rückruf erzeugen |
| „Wenn das Dokument kommt, rufe ich an.“ | Bedingte Aufgabe; Abhängigkeit erfassen oder prüfen lassen |

Ein Modell kann Intent-Klassifikation mit Sequenzextraktion oder strukturierter Generierung kombinieren. Die [Forschung zur Erkennung und Zusammenfassung von Aufgaben in Dialogen](https://aclanthology.org/2007.sigdial-1.4/) erläutert, warum Entscheidungen und Zusagen häufig den Kontext mehrerer Gesprächsbeiträge benötigen. Es muss Verneinung, Zeitform, Bedingungen, Sprecherdiarisierung und Bezüge zwischen Gesprächsbeiträgen berücksichtigen. Entitätsauflösung darf weder Patientenidentität noch Termin oder Zuständigkeit erfinden. Bei relevanter Unsicherheit sollte eine Person bestätigen. Eine Aufgabe kann von erkannt über geprüft und zugewiesen bis abgeschlossen wechseln; die ursprüngliche Zusage belegt nicht deren Erfüllung.

## Evaluation der Extraktion: Precision, Recall und F1

Zur Qualitätsmessung markieren Prüfende unabhängig echte offene Zusagen und vergleichen vorhergesagte Aufgaben nach einer festgelegten Zuordnungsregel. Angenommen, von 100 tatsächlichen Zusagen werden 80 korrekt erkannt und 20 übersehen. Außerdem wurden zehn irrelevante Aufgaben erzeugt.

| Evaluationswert | Fiktives Ergebnis |
| --- | ---: |
| Richtig positive Ergebnisse (TP) | 80 |
| Falsch positive Ergebnisse (FP) | 10 |
| Falsch negative Ergebnisse (FN) | 20 |

$$
\mathrm{Precision}=\frac{TP}{TP+FP}=\frac{80}{90}\approx88.9\%
$$

$$
\mathrm{Recall}=\frac{TP}{TP+FN}=\frac{80}{100}=80\%
$$

$$
F_1=\frac{2TP}{2TP+FP+FN}=\frac{160}{190}\approx84.2\%
$$

Die synthetischen Zahlen erläutern das Rechenverfahren, nicht die Cirrus-Leistung. Ein hoher Recall ist wichtig, wenn versäumte Aufgaben teuer sind; Precision ist relevant, weil falsche Aufgaben Arbeitszeit kosten. Eine gute Evaluation misst zusätzlich genaue Termine und Zuständigkeiten, Kalibrierung und Fehlerschwere.

## Latenz und Prüfdurchsatz: den Engpass messen

Anders als ein Live-Sprachassistent kann ein System zur Prüfung von Aufzeichnungen Gespräche asynchron verarbeiten. Entscheidend ist die Zeit vom Ende der Aufzeichnung bis zum verfügbaren Prüfergebnis, nicht die Gesprächslatenz in Echtzeit. Eine beispielhafte sequenzielle Pipeline ergibt:

$$
L_{\mathrm{ready}}=L_{\mathrm{queue}}+L_{\mathrm{ASR}}+L_{\mathrm{analysis}}+L_{\mathrm{write}}
$$

| Hypothetischer Verarbeitungsschritt | Beispieldauer |
| --- | ---: |
| Wartezeit | 2 s |
| ASR | 12 s |
| Bewertung und Extraktion | 5 s |
| Speicherung | 1 s |
| Gesamt | 20 s |

Bei einer angenommenen 120-Sekunden-Aufnahme beträgt der ASR-Echtzeitfaktor $12/120=0.1$. Der Durchsatz pro Worker hängt von Verarbeitungszeit, Parallelität und Batching ab; die Warteschlange hängt von eingehender Last ab. Ein sinnvoller Benchmark erfasst Median und p95 der Gesamtlatenz, Fehler- und Wiederholungsraten sowie verarbeitete Aufzeichnungen pro Stunde anhand von Zeitstempeln.

Die Prüfzeit ist davon zu trennen. Wenn 100 Aufnahmen manuell je 6 Minuten und mit einem hypothetischen evidenzbasierten Ablauf je 2 Minuten beanspruchen:

$$
T_{\mathrm{saved}}=100(6-2)=400\text{ Minuten}
$$

Das entspricht in diesem Szenario 6 Stunden 40 Minuten beziehungsweise 66,7 % weniger Prüfzeit pro Gespräch. Das Projekt reduzierte den manuellen Aufwand qualitativ. Daten einer kontrollierten Zeitstudie, Baseline, Produktionslatenz und prozentuale Verbesserung sind nicht verfügbar. Solche Werte würde ich erst nach einer Messung ausweisen.

## Beispielhafter technischer Vorher-Nachher-Vergleich

Das folgende Rechenbeispiel vergleicht eine einfache Baseline mit einem evidenzbasierten Ansatz anhand beispielhafter Kennzahlen.

| Messgröße | Baseline-Beispiel | Verbessertes Beispiel | Änderung |
| --- | ---: | ---: | ---: |
| Prüfzeit pro Gespräch | 6 min | 2 min | -66,7 % |
| ASR-Wortfehlerrate | 12 % | 6 % | -6 Prozentpunkte |
| Aufgaben-Precision | 76,5 % | 88,9 % | +12,4 Prozentpunkte |
| Aufgaben-Recall | 65 % | 80 % | +15 Prozentpunkte |
| Aufgaben-F1 | 70,3 % | 84,2 % | +13,9 Prozentpunkte |
| Zeit bis zum Prüfergebnis | 35 s | 20 s | -42,9 % |

Die hypothetische Baseline enthält 65 TP, 20 FP und 35 FN bei 100 echten Zusagen. Das verbesserte Beispiel entspricht den obigen 80 TP, 10 FP und 20 FN. Eine kürzere Pipeline reduziert in diesem Szenario die Verarbeitungszeit um (35 - 20) / 35 = 42,9 %, unabhängig von der Änderung der menschlichen Prüfzeit. Der tatsächliche Beitrag von Cirrus ist der integrierte Ablauf und der reduzierte manuelle Prüfaufwand. Der Vergleich veranschaulicht, wie sich dieser Nutzen quantifizieren lässt.

## Zuverlässigkeit, Validierung und Datenschutz

Eine vertrauenswürdige Evaluation benötigt unabhängige Labels pro Gespräch und einen separaten Testdatensatz. Wiederholte Aufnahmen und Beinahe-Duplikate dürfen nicht in unterschiedliche Datensplits gelangen. Tests sollen Akzente, Sprechtempo, Hintergrundgeräusche und überlappende Sprache abdecken. Falls Modelle trainiert oder angepasst werden, sind Bewertungsraster, Konfidenzschwellen und Prompt-Optimierung ausschließlich anhand der Trainings- und Validierungsdaten festzulegen. Einfache Baselines wie Schlüsselwortregeln und dokumentierte Fehlermuster helfen bei der Modellauswahl.

| Risiko | Vorgeschlagene Maßnahme |
| --- | --- |
| Falsches Transkript oder falscher Sprecher | Zeitstempel und Hörprüfung |
| Falsche oder doppelte Aufgabe | Stabile Aufgaben-IDs, Prüfung und Deduplizierung |
| Übersehene kritische Zusage | Recall-Messung und Eskalation bei Unsicherheit |
| Offenlegung geschützter Gesundheitsdaten | Minimaler Zugriff, Verschlüsselung, Aufbewahrungsregeln, Redaktion und Audit-Protokolle |
| Unfaire oder inkonsistente Bewertung | Mehrere Prüfende, kalibrierte Kriterien und Einspruchsmöglichkeit |

Datenschutzmaßnahmen sind Gestaltungsempfehlungen, keine Aussagen über Rechtskonformität, Zertifizierung oder bestätigte Produktionskonfiguration. Die [HHS-Leitlinie zum Mindestbedarf](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html) ist eine Referenz für US-Gesundheitsdaten, unter Beachtung geltender Anforderungen und Ausnahmen.

## Ergebnis und nächste Messungen

Cirrus AI integrierte automatische Transkription, Qualitätsbewertungen und Aufgabenzuweisung in den Prüfablauf. Mitarbeitende konnten mit Transkript, Bewertung und Folgeaufgabe beginnen, statt jede Aufnahme vollständig anzuhören. Das ist das dokumentierte qualitative Ergebnis. Als Nächstes würde ich die eingesparte Zeit pro geprüftem Gespräch, Precision und Recall bei Aufgaben, Transkriptionsfehler klinisch bedeutsamer Wörter sowie p50/p95 der Zeit bis zum Prüfergebnis messen. Damit ließe sich der praktische Nutzen reproduzierbar beziffern.

**Referenzen und verwandte Arbeiten**

- Radford et al., [Robust Speech Recognition via Large-Scale Weak Supervision](https://arxiv.org/abs/2212.04356).
- Bredin et al., [pyannote.audio: neural building blocks for speaker diarization](https://arxiv.org/abs/1911.01255).
- Purver et al., [Detecting and Summarizing Action Items in Multi-Party Dialogue](https://aclanthology.org/2007.sigdial-1.4/).
- [scikit-learn: F1-Dokumentation](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html).
- [HHS-Leitlinie zum Mindestbedarf](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/minimum-necessary-requirement/index.html).
