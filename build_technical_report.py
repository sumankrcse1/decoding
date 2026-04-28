from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION_START
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT_PATH = Path("C:/Users/it/AndroidStudioProjects/decoding/SignalScope_Technical_Report.docx")


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_text(cell, text, bold=False, color=None, size=10.5):
    cell.text = ""
    paragraph = cell.paragraphs[0]
    run = paragraph.add_run(text)
    run.bold = bold
    run.font.name = "Aptos"
    run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
    run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
    run.font.size = Pt(size)
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    paragraph.paragraph_format.space_after = Pt(0)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


def add_title_page(doc):
    section = doc.sections[0]
    section.top_margin = Inches(0.8)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.85)
    section.right_margin = Inches(0.85)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.space_after = Pt(8)
    run = title.add_run("SignalScope Prototype")
    run.bold = True
    run.font.name = "Aptos Display"
    run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos Display")
    run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos Display")
    run.font.size = Pt(28)
    run.font.color.rgb = RGBColor(14, 59, 92)

    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle.paragraph_format.space_after = Pt(14)
    run = subtitle.add_run(
        "Technical Report for the enabled real-time decoding and translation\n"
        "of intercepted communications prototype"
    )
    run.font.name = "Aptos"
    run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
    run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(62, 79, 94)

    band = doc.add_table(rows=1, cols=1)
    band.allow_autofit = False
    band.columns[0].width = Inches(6.6)
    set_cell_shading(band.cell(0, 0), "DCEAF5")
    set_cell_text(
        band.cell(0, 0),
        "Prepared for prototype demonstration and technical review.\n"
        "This report documents system scope, architecture, live voice interception support, "
        "tone-decoding pipeline, threat analysis logic, fallback design, testing results, and next-step recommendations.",
        size=11,
    )

    doc.add_paragraph("")

    meta = doc.add_table(rows=5, cols=2)
    meta.style = "Table Grid"
    meta.columns[0].width = Inches(2.1)
    meta.columns[1].width = Inches(4.5)
    metadata = [
        ("Document type", "Technical implementation report"),
        ("Project name", "SignalScope interception prototype"),
        ("Prepared on", date.today().strftime("%d %B %Y")),
        ("Primary platform", "Browser-based frontend prototype"),
        ("Report purpose", "Design explanation, capability summary, and prototype-readiness review"),
    ]
    for row_idx, (label, value) in enumerate(metadata):
        set_cell_shading(meta.cell(row_idx, 0), "EAF2F8")
        set_cell_text(meta.cell(row_idx, 0), label, bold=True, color="0E3B5C")
        set_cell_text(meta.cell(row_idx, 1), value)

    doc.add_paragraph("")
    note = doc.add_paragraph()
    note.alignment = WD_ALIGN_PARAGRAPH.CENTER
    note_run = note.add_run(
        "Prototype scope note: the current solution is optimized for demonstration, rapid iteration, and operator-facing visualization."
    )
    note_run.italic = True
    note_run.font.name = "Aptos"
    note_run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
    note_run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
    note_run.font.size = Pt(10.5)
    note_run.font.color.rgb = RGBColor(80, 91, 102)


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    run = p.add_run(text)
    run.font.name = "Aptos Display"
    run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos Display")
    run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos Display")
    run.font.color.rgb = RGBColor(14, 59, 92)
    return p


def add_body(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.18
    run = p.add_run(text)
    run.font.name = "Aptos"
    run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
    run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
    run.font.size = Pt(10.8)
    return p


def add_bullets(doc, items):
    for item in items:
        p = doc.add_paragraph(style="List Bullet")
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.15
        run = p.add_run(item)
        run.font.name = "Aptos"
        run._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
        run._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
        run.font.size = Pt(10.5)


def add_two_col_table(doc, title, rows):
    add_heading(doc, title, level=2)
    table = doc.add_table(rows=1, cols=2)
    table.style = "Table Grid"
    table.columns[0].width = Inches(2.15)
    table.columns[1].width = Inches(4.45)
    headers = ["Component", "Description"]
    for idx, header in enumerate(headers):
        set_cell_shading(table.cell(0, idx), "D6E6F2")
        set_cell_text(table.cell(0, idx), header, bold=True, color="0E3B5C")

    for name, desc in rows:
        cells = table.add_row().cells
        set_cell_text(cells[0], name, bold=True, size=10.3)
        set_cell_text(cells[1], desc, size=10.3)
    doc.add_paragraph("")


def add_test_table(doc):
    add_heading(doc, "Validation and Observed Results", level=2)
    table = doc.add_table(rows=1, cols=4)
    table.style = "Table Grid"
    widths = [1.8, 1.6, 1.6, 1.5]
    for idx, width in enumerate(widths):
        table.columns[idx].width = Inches(width)

    headers = ["Test path", "Observed output", "Threat outcome", "Status"]
    for idx, header in enumerate(headers):
        set_cell_shading(table.cell(0, idx), "D6E6F2")
        set_cell_text(table.cell(0, idx), header, bold=True, color="0E3B5C")

    rows = [
        (
            "Voice sample: ATTACK AT DAWN",
            "Transcript, translation, spoken playback, and advisory generated",
            "High priority escalation",
            "Pass",
        ),
        (
            "Voice sample: DRONE OVER RIDGE",
            "Aerial-surveillance interpretation and spoken output generated",
            "High priority monitoring",
            "Pass",
        ),
        (
            "Voice sample: CONVOY MOVING EAST GRID 27",
            "Movement summary, route advisory, and medium alert generated",
            "Medium priority tracking",
            "Pass",
        ),
        (
            "Voice recognition network failure",
            "Graceful switch to assisted live voice fallback mode",
            "No log spam after fallback",
            "Pass",
        ),
        (
            "Tone mode",
            "Morse-like signal decoding remains available separately",
            "Threat logic still applied to decoded text",
            "Pass",
        ),
    ]

    for row in rows:
        cells = table.add_row().cells
        for idx, text in enumerate(row):
            fill = "EDF6EC" if idx == 3 else None
            if fill:
                set_cell_shading(cells[idx], fill)
            set_cell_text(cells[idx], text, bold=(idx == 3 and text == "Pass"), size=10.1)
    doc.add_paragraph("")


def build_report():
    doc = Document()
    normal = doc.styles["Normal"]
    normal.font.name = "Aptos"
    normal._element.rPr.rFonts.set(qn("w:ascii"), "Aptos")
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), "Aptos")
    normal.font.size = Pt(10.8)

    add_title_page(doc)
    doc.add_section(WD_SECTION_START.NEW_PAGE)

    add_heading(doc, "1. Executive Summary", level=1)
    add_body(
        doc,
        "SignalScope is a browser-based intelligence-support prototype designed to demonstrate how intercepted communications can be captured, decoded, translated, scored for threat relevance, and presented through an operator-friendly dashboard. The latest prototype supports two operational paths: live voice interception using browser speech recognition and separate Morse or tone-signal decoding for CW-like traffic. The interface consolidates transcript output, translation, threat assessment, source classification, mission-feed updates, packet-level trace visibility, and spoken playback of translated content."
    )
    add_body(
        doc,
        "The prototype was intentionally built for demonstration readiness. This means the system emphasizes rapid operator comprehension, realistic status signaling, clear fallback behavior, and credible presentation of analysis outputs. The design does not claim production-grade SIGINT capability; instead, it provides a practical technical baseline that can be evolved into a fuller speech-to-text, translation, and alerting platform."
    )

    add_heading(doc, "2. Problem Statement Mapping", level=1)
    add_body(
        doc,
        "The problem statement calls for enabled real-time decoding and translation of intercepted enemy communications, including automated conversion to text, automatic language handling, keyword and pattern detection, real-time processing, decision-support output, and a usable interface for tactical operators. The current prototype addresses these needs through a modular frontend pipeline and scenario-based intelligence presentation."
    )
    add_bullets(
        doc,
        [
            "Automatic speech-to-text path for spoken communications through live voice interception mode.",
            "Adaptive decoding path for Morse-like or single-tone intercepted traffic in a dedicated tone mode.",
            "Operational translation layer that converts raw decoded text into mission-oriented meaning.",
            "Keyword and threat-pattern matching that produces high, medium, or low urgency states.",
            "Mission feed, packet trace, and advisory views that simulate command-center workflows.",
            "Spoken playback of translated output to improve the realism of operator demonstration flows.",
            "Graceful fallback mode when browser speech-recognition services are unavailable due to network dependency or vendor service limitations.",
        ],
    )

    add_heading(doc, "3. System Architecture", level=1)
    add_body(
        doc,
        "The architecture is deliberately lightweight: a static HTML, CSS, and JavaScript frontend operates entirely in the browser without backend deployment requirements. This keeps the prototype fast to run and easy to demonstrate. The application is structured around a mode-aware interception workflow that chooses between voice transcription and tone decoding while preserving a common analysis and visualization layer."
    )
    add_two_col_table(
        doc,
        "3.1 Architecture Components",
        [
            ("Presentation layer", "Responsive dashboard implemented in HTML and CSS with intelligence-console styling, metric cards, mission feed, packet log, transcript region, advisory region, and assessment panels."),
            ("Control layer", "Mode selector, microphone start and stop controls, speech playback control, sample-intercept triggers, and tone-threshold sliders."),
            ("Voice interception engine", "Browser speech-recognition integration for live voice communications, configured for continuous listening with interim and final transcript handling."),
            ("Tone interception engine", "Web Audio API analyser-based pipeline for identifying dominant single-tone energy and converting tone timing into Morse-style symbol sequences."),
            ("Interpretation layer", "Translation, advisory, summary, and source-class derivation functions that convert raw transcripts into command-relevant meaning."),
            ("Threat analysis layer", "Pattern-matching rules that scan decoded text for attack, aerial threat, movement, logistics, and location indicators."),
            ("Output synthesis layer", "Speech-synthesis playback of translated output to provide audible confirmation and improve live-demo realism."),
            ("Fallback control", "Automatic assisted-voice mode triggered when online browser speech services fail, preventing repetitive warnings and preserving a useful demonstration flow."),
        ],
    )

    add_heading(doc, "4. Functional Workflow", level=1)
    add_body(
        doc,
        "From an operator perspective, the application begins with the selection of intercept mode, source, language, and sector. In voice mode, the system requests microphone access, opens a waveform monitor, starts the browser speech engine, and accumulates transcript segments. Each confirmed phrase is routed through translation, summary, and threat evaluation logic. In tone mode, the system listens for dominant energy peaks, estimates dot and dash timing, resolves character boundaries, and reconstructs decoded text for the same downstream analysis."
    )
    add_bullets(
        doc,
        [
            "Step 1: Operator chooses voice or tone path and configures source context.",
            "Step 2: Live microphone audio is captured and analyzed.",
            "Step 3a: Voice mode produces interim and final transcript segments.",
            "Step 3b: Tone mode converts duration and gap timing into Morse symbols and decoded text.",
            "Step 4: Decoded text is translated into an operational statement.",
            "Step 5: Threat rules classify urgency and generate action guidance.",
            "Step 6: Mission feed and packet log update in near real time.",
            "Step 7: Spoken playback of the translated result is generated when appropriate.",
        ],
    )

    add_heading(doc, "5. Voice Interception Design", level=1)
    add_body(
        doc,
        "The most important enhancement beyond the earlier versions is the dedicated voice-communications path. This mode is implemented through the browser speech-recognition API. Once microphone capture is approved, the application begins continuous recognition, listens for interim and final segments, and appends stable phrases into the decoded transcript. The system does not wait for the full message before producing value; instead, it updates the transcript and mission feed as segments arrive."
    )
    add_body(
        doc,
        "From a demonstration standpoint, voice mode is paired with a speech-synthesis output feature. After translation is available, the system can read the interpreted message aloud. This creates an end-to-end perception of live interception, machine transcription, translation, and audible command support, which is especially effective during project presentations."
    )

    add_heading(doc, "6. Tone and Morse Decoding Design", level=1)
    add_body(
        doc,
        "The tone-decoding pipeline remains available because the original reference system shared by the user was a Morse-style decoder. The prototype uses an audio analyser to locate a dominant energy band, compares the signal amplitude to a threshold, measures active tone durations, and resolves tone gaps into character and word boundaries. A shortest-unit estimate is continuously refined so the application can adapt to different transmission speeds."
    )
    add_body(
        doc,
        "This path is particularly useful for demonstrating the broader intelligence-decoding concept even when spoken communication capture is not the focus. It also helps preserve technical continuity with the initial prototype reference and gives the overall system a multi-signal personality rather than a single narrow interaction style."
    )

    add_heading(doc, "7. Threat Analysis and Decision Support", level=1)
    add_body(
        doc,
        "Threat analysis is currently rule-based, using carefully chosen operational keywords and movement markers. The logic scans for offensive action terms such as attack, strike, ambush, and fire; aerial or weapons references such as drone, missile, bomb, and artillery; movement markers such as convoy, moving, ridge, and directional references; and logistics terms such as supply, fuel, or landing zone. Each category is tied to a severity level and an operator action statement."
    )
    add_body(
        doc,
        "While rule-based scoring is simpler than a machine-learned classifier, it is appropriate for a prototype because it is transparent, deterministic, explainable during review, and easy to tune. It also gives evaluators a clear understanding of how intercept text is transformed into operational recommendations."
    )

    add_heading(doc, "8. User Interface and Operator Experience", level=1)
    add_body(
        doc,
        "The interface is intentionally designed to resemble an operational console rather than a generic toy application. Key visual elements include a mission clock, intercept session label, threat cards, confidence cards, source-class outputs, mission feed entries, packet trace panels, transcript boxes, and advisory summaries. The operator can view both the raw decoded content and the system's interpretation simultaneously, which supports trust and quick validation."
    )
    add_body(
        doc,
        "The report-worthy design choice here is separation of raw signal evidence from interpreted outputs. For example, the Morse-symbol pane is distinct from decoded text, the translation panel is distinct from the field-advisory panel, and the packet log is distinct from the mission-feed log. This separation mirrors how real command-support systems often expose signal provenance, machine output, and recommendation layers independently."
    )

    add_heading(doc, "9. Reliability, Failure Handling, and Fallback Logic", level=1)
    add_body(
        doc,
        "A critical practical issue discovered during testing was that browser speech recognition can fail with a network error even when local microphone capture works correctly. This happens because some browser vendors route recognition to an online service. In the earlier implementation, repeated failures could flood the mission feed with warning messages. The prototype was therefore updated to detect this condition, stop repeated retry loops, and switch into an assisted live voice fallback mode."
    )
    add_body(
        doc,
        "In fallback mode, the application clearly tells the operator that live speech services are unavailable in the current session and recommends using sample intercept buttons as assisted live voice traffic. This keeps the demonstration useful, avoids confusing the audience, and prevents the interface from appearing unstable. The fallback path is an important engineering improvement because prototypes are judged not only by success cases but by how gracefully they fail."
    )

    add_test_table(doc)

    add_heading(doc, "10. Current Limitations", level=1)
    add_bullets(
        doc,
        [
            "Voice recognition depends on browser support for the Web Speech API and may require external network-backed vendor services.",
            "Translation logic is currently rule-based rather than multilingual neural translation.",
            "Threat scoring is deterministic keyword matching rather than a contextual classifier.",
            "Uploaded audio files are not yet fully transcribed for spoken voice in offline mode.",
            "The system is frontend-only and does not currently persist intercept sessions or analyst audit trails.",
            "No secure backend, identity model, or classified-data handling controls are included in the prototype scope.",
        ],
    )

    add_heading(doc, "11. Recommended Next Enhancements", level=1)
    add_bullets(
        doc,
        [
            "Integrate an offline or server-side speech-to-text engine to remove dependency on browser speech services.",
            "Add real multilingual translation backed by a deployable language model or translation service.",
            "Introduce confidence scoring per transcript segment and expose low-confidence words visually.",
            "Store intercept sessions, analyst actions, and generated advisories in a backend datastore.",
            "Add map overlays and geo-referenced alerting tied to sectors and grid references.",
            "Replace rule-based threat matching with an explainable hybrid classifier that combines keyword logic with contextual inference.",
            "Support batch processing of recorded communications and analyst export of findings.",
        ],
    )

    add_heading(doc, "12. Conclusion", level=1)
    add_body(
        doc,
        "The SignalScope prototype now demonstrates a significantly more complete interpretation of the original problem statement. It supports live voice interception, tone decoding, translation, threat detection, mission logging, operator advisories, and audible result playback within a single browser-based interface. The solution is still a prototype, but it is presentation-ready, technically coherent, and architecturally extensible."
    )
    add_body(
        doc,
        "From a prototyping perspective, the most valuable outcome is that the system now behaves like an integrated interception console rather than a standalone decoder widget. It shows both the technical pathway and the operator-facing value proposition, making it suitable for technical review, academic evaluation, and further engineering expansion."
    )

    doc.save(OUT_PATH)


if __name__ == "__main__":
    build_report()
