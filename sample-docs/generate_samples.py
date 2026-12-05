"""Generate dummy test PDFs for the PDF viewer/editor POC. All data is fictional."""
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from pypdf import PdfReader, PdfWriter

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
PASSWORD = "Secret@123"
OWNER_PASSWORD = "Owner@123"


def confidential_header(c, doc):
    c.saveState()
    w, h = A4
    c.setFillColor(colors.HexColor("#b00020"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(20 * mm, h - 12 * mm, "CONFIDENTIAL - SAMPLE DATA FOR TESTING ONLY")
    c.setFillColor(colors.grey)
    c.setFont("Helvetica", 8)
    c.drawRightString(w - 20 * mm, 10 * mm, f"Page {doc.page}")
    # diagonal watermark
    c.setFillColor(colors.Color(0.8, 0, 0, alpha=0.08))
    c.setFont("Helvetica-Bold", 70)
    c.translate(w / 2, h / 2)
    c.rotate(45)
    c.drawCentredString(0, 0, "CONFIDENTIAL")
    c.restoreState()


def build_contract(path):
    ss = getSampleStyleSheet()
    body = ParagraphStyle("body", parent=ss["BodyText"], fontSize=10.5, leading=15)
    doc = SimpleDocTemplate(str(path), pagesize=A4, title="Master Services Agreement (Sample)",
                            author="Example Corp", leftMargin=20 * mm, rightMargin=20 * mm,
                            topMargin=22 * mm, bottomMargin=20 * mm)
    s = [
        Paragraph("Master Services Agreement", ss["Title"]),
        Paragraph("Agreement No. MSA-2026-0042 &nbsp;&nbsp; Effective date: 1 December 2026", ss["Normal"]),
        Spacer(1, 8 * mm),
        Paragraph("This Master Services Agreement (\"Agreement\") is made between <b>Example Corp Ltd</b> "
                  "(\"Client\"), 12 Sample Street, Testville, and <b>Demo Solutions (Pvt) Ltd</b> "
                  "(\"Supplier\"), 99 Placeholder Avenue, Mocktown. All names and figures are fictional.", body),
        Spacer(1, 5 * mm),
    ]
    sections = [
        ("1. Scope of Services", "The Supplier will design, build and maintain a web-based document "
         "management platform as described in Schedule A. Changes to scope require a written change request "
         "approved by both parties."),
        ("2. Fees and Payment", "The Client will pay the fees in the table below. Invoices are payable within "
         "thirty (30) days of receipt. Late payments accrue interest at 1% per month."),
    ]
    for title, text in sections:
        s += [Paragraph(title, ss["Heading2"]), Paragraph(text, body), Spacer(1, 3 * mm)]

    table = Table([
        ["Milestone", "Due date", "Amount (USD)"],
        ["Discovery & design", "15 Jan 2027", "12,000.00"],
        ["MVP build", "31 Mar 2027", "45,000.00"],
        ["UAT & go-live", "30 Apr 2027", "18,000.00"],
        ["Total", "", "75,000.00"],
    ], colWidths=[80 * mm, 40 * mm, 40 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f3a5f")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("ALIGN", (2, 0), (2, -1), "RIGHT"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -2), [colors.white, colors.HexColor("#f2f5f9")]),
    ]))
    s += [table, Spacer(1, 5 * mm)]

    more = [
        ("3. Confidentiality", "Each party shall keep the other party's Confidential Information secret and "
         "use it only to perform this Agreement. Confidential Information includes source code, pricing, "
         "customer data and the terms of this Agreement."),
        ("4. Data Protection", "The Supplier shall process personal data only on the Client's documented "
         "instructions and shall implement appropriate technical and organisational measures, including "
         "encryption in transit and at rest."),
        ("5. Term and Termination", "This Agreement starts on the effective date and continues for twenty-four "
         "(24) months. Either party may terminate on ninety (90) days' written notice."),
    ]
    for title, text in more:
        s += [Paragraph(title, ss["Heading2"]), Paragraph(text, body), Spacer(1, 3 * mm)]

    s.append(PageBreak())
    s += [Paragraph("Schedule A - Service Levels", ss["Heading2"])]
    for i in range(1, 9):
        s.append(Paragraph(f"A.{i} &nbsp; Sample service-level clause number {i}. Availability target 99.{i}% "
                           "measured monthly, excluding scheduled maintenance windows notified 48 hours in "
                           "advance. This paragraph is placeholder text for testing text selection, search, "
                           "highlighting and text editing.", body))
        s.append(Spacer(1, 2 * mm))
    s += [Spacer(1, 15 * mm), Paragraph("Signatures", ss["Heading2"])]
    sig = Table([
        ["For Example Corp Ltd", "For Demo Solutions (Pvt) Ltd"],
        ["\n\n______________________________", "\n\n______________________________"],
        ["Name: Jane Sample", "Name: John Placeholder"],
        ["Date: ____________", "Date: ____________"],
    ], colWidths=[85 * mm, 85 * mm])
    s.append(sig)
    doc.build(s, onFirstPage=confidential_header, onLaterPages=confidential_header)


def build_form(path):
    c = canvas.Canvas(str(path), pagesize=A4)
    c.setTitle("Employee Onboarding Form (Sample)")
    w, h = A4
    form = c.acroForm
    c.setFont("Helvetica-Bold", 18)
    c.drawString(20 * mm, h - 25 * mm, "Employee Onboarding Form")
    c.setFont("Helvetica", 9)
    c.setFillColor(colors.HexColor("#b00020"))
    c.drawString(20 * mm, h - 31 * mm, "CONFIDENTIAL - SAMPLE FORM FOR TESTING ONLY")
    c.setFillColor(colors.black)

    y = h - 48 * mm
    c.setFont("Helvetica", 10)
    fields = [
        ("full_name", "Full name"), ("employee_id", "Employee ID"), ("email", "Email"),
        ("phone", "Phone"), ("start_date", "Start date (DD/MM/YYYY)"), ("bank_account", "Bank account no."),
    ]
    for name, label in fields:
        c.drawString(20 * mm, y + 2 * mm, label)
        form.textfield(name=name, tooltip=label, x=75 * mm, y=y, width=110 * mm, height=7 * mm,
                       borderColor=colors.grey, fillColor=colors.HexColor("#f5f8ff"), forceBorder=True,
                       fontSize=10)
        y -= 12 * mm

    c.drawString(20 * mm, y + 2 * mm, "Department")
    form.choice(name="department", tooltip="Department", value="Engineering",
                options=["Engineering", "Finance", "HR", "Sales", "Operations"],
                x=75 * mm, y=y, width=60 * mm, height=7 * mm, borderColor=colors.grey,
                fillColor=colors.HexColor("#f5f8ff"), forceBorder=True, fontSize=10)
    y -= 14 * mm

    c.drawString(20 * mm, y + 2 * mm, "Employment type")
    for i, opt in enumerate(["Full-time", "Part-time", "Contract"]):
        x = 75 * mm + i * 38 * mm
        form.radio(name="employment_type", value=opt.lower().replace("-", "_"), selected=(i == 0),
                   x=x, y=y, size=6 * mm, borderColor=colors.grey, forceBorder=True)
        c.drawString(x + 8 * mm, y + 1.5 * mm, opt)
    y -= 14 * mm

    for name, label in [("nda_signed", "I have read and accept the NDA"),
                        ("it_policy", "I accept the IT acceptable-use policy")]:
        form.checkbox(name=name, tooltip=label, x=20 * mm, y=y, size=6 * mm,
                      borderColor=colors.grey, forceBorder=True)
        c.drawString(29 * mm, y + 1.5 * mm, label)
        y -= 10 * mm

    y -= 4 * mm
    c.drawString(20 * mm, y + 30 * mm - 6 * mm, "Notes")
    form.textfield(name="notes", tooltip="Notes", x=20 * mm, y=y - 10 * mm, width=165 * mm, height=30 * mm,
                   borderColor=colors.grey, fillColor=colors.HexColor("#f5f8ff"), forceBorder=True,
                   fieldFlags="multiline", fontSize=10)
    y -= 30 * mm

    c.drawString(20 * mm, y, "Employee signature:")
    c.rect(60 * mm, y - 15 * mm, 80 * mm, 20 * mm)
    c.setFont("Helvetica-Oblique", 8)
    c.setFillColor(colors.grey)
    c.drawString(62 * mm, y - 13 * mm, "Sign here (use the SDK signature tool)")
    c.showPage()
    c.save()


def encrypt(src, dst, user_pw, owner_pw):
    reader = PdfReader(str(src))
    writer = PdfWriter(clone_from=reader)
    writer.encrypt(user_password=user_pw, owner_password=owner_pw, algorithm="AES-256")
    with open(dst, "wb") as f:
        writer.write(f)


contract = OUT / "01-contract-confidential.pdf"
form = OUT / "03-onboarding-form.pdf"
build_contract(contract)
encrypt(contract, OUT / "02-contract-password-protected.pdf", PASSWORD, OWNER_PASSWORD)
build_form(form)
encrypt(form, OUT / "04-onboarding-form-password-protected.pdf", PASSWORD, OWNER_PASSWORD)

for p in sorted(OUT.glob("*.pdf")):
    r = PdfReader(str(p))
    enc = r.is_encrypted
    if enc:
        r.decrypt(PASSWORD)
    fields = r.get_fields() or {}
    print(f"{p.name}: {len(r.pages)} pages, encrypted={enc}, form fields={len(fields)}, {p.stat().st_size} bytes")
