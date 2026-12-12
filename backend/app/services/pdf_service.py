from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer
)
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import A4


def generate_report_pdf(project_name, report):

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4
    )

    styles = getSampleStyleSheet()
    content = []

    content.append(
        Paragraph("NIRMAAN", styles["Title"])
    )

    content.append(
        Paragraph(
            "Weekly Construction Report",
            styles["Heading1"]
        )
    )

    content.append(Spacer(1, 12))

    content.append(
        Paragraph(
            f"Project: {escape(project_name)}",
            styles["Normal"]
        )
    )

    content.append(
        Paragraph(
            f"Period: {report['week_start']} to "
            f"{report['week_end']}",
            styles["Normal"]
        )
    )

    content.append(Spacer(1, 20))

    for line in report["report"].splitlines():

        line = line.strip().replace("₹", "INR ")

        if not line:
            continue

        if line.startswith("#"):
            content.append(
                Paragraph(
                    escape(line.lstrip("#").strip()),
                    styles["Heading2"]
                )
            )
        else:
            content.append(
                Paragraph(
                    escape(line.replace("**", "")),
                    styles["BodyText"]
                )
            )

        content.append(Spacer(1, 6))

    content.append(Spacer(1, 20))

    content.append(
        Paragraph(
            "AI-generated report. Subject to engineer review.",
            styles["Italic"]
        )
    )

    document.build(content)
    buffer.seek(0)

    return buffer