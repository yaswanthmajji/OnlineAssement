import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import nsdecls, qn

doc = docx.Document()

# Section 1: Prelim
sec1 = doc.sections[0]
sec1.top_margin = Inches(1.0)
sec1.bottom_margin = Inches(1.0)
sec1.left_margin = Inches(1.0)
sec1.right_margin = Inches(1.0)
p1 = doc.add_paragraph("Prelim Page 1 (Cover)")

# Section 2: Body
sec2 = doc.add_section(docx.enum.section.WD_SECTION.NEW_PAGE)
sec2.top_margin = Inches(1.0)
sec2.bottom_margin = Inches(1.0)
sec2.left_margin = Inches(1.0)
sec2.right_margin = Inches(1.0)

# Unlink header
sec2.header.is_linked_to_previous = False
hp = sec2.header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hrun = hp.add_run()
hrun.font.name = "Times New Roman"
hrun.font.size = Pt(11)

fldChar1 = parse_xml(r'<w:fldChar %s w:fldCharType="begin"/>' % nsdecls('w'))
instrText = parse_xml(r'<w:instrText %s xml:space="preserve"> PAGE </w:instrText>' % nsdecls('w'))
fldChar2 = parse_xml(r'<w:fldChar %s w:fldCharType="separate"/>' % nsdecls('w'))
fldChar3 = parse_xml(r'<w:fldChar %s w:fldCharType="end"/>' % nsdecls('w'))
hrun._r.append(fldChar1)
hrun._r.append(instrText)
hrun._r.append(fldChar2)
hrun._r.append(fldChar3)

# Set start page to 1
sectPr = sec2._sectPr
pgNumType = parse_xml(r'<w:pgNumType %s w:start="1"/>' % nsdecls('w'))
sectPr.append(pgNumType)

p2 = doc.add_paragraph("Body Page 1")

doc.save("d:/online_assesment/test_output.docx")
print("Saved test_output.docx")
