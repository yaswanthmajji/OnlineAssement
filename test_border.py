import docx
from docx.shared import Inches, Pt
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

doc = docx.Document()
sec = doc.sections[0]
sec.top_margin = Inches(1.0)
sec.bottom_margin = Inches(1.0)
sec.left_margin = Inches(1.0)
sec.right_margin = Inches(1.0)

# Add page border
pgBorders = parse_xml(
    f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">\n'
    f'  <w:top w:val="single" w:sz="4" w:space="24" w:color="000000"/>\n'
    f'  <w:left w:val="single" w:sz="4" w:space="24" w:color="000000"/>\n'
    f'  <w:bottom w:val="single" w:sz="4" w:space="24" w:color="000000"/>\n'
    f'  <w:right w:val="single" w:sz="4" w:space="24" w:color="000000"/>\n'
    f'</w:pgBorders>'
)
sec._sectPr.append(pgBorders)

p = doc.add_paragraph("This is a test of page borders.")
doc.save("d:/online_assesment/test_border.docx")
print("Saved test_border.docx")
