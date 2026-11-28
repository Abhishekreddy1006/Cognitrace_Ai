# -*- coding: utf-8 -*-
"""
Compile COGNITRACE_RESEARCH_PAPER.md into:
1. CogniTrace_Research_Paper.docx (Microsoft Word)
2. CogniTrace_Research_Paper.pdf (Publication-Ready PDF)
"""

import os
import sys
import re
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MD_PATH = os.path.join(BASE_DIR, "COGNITRACE_RESEARCH_PAPER.md")
DOCX_PATH = os.path.join(BASE_DIR, "CogniTrace_Research_Paper.docx")
PDF_PATH = os.path.join(BASE_DIR, "CogniTrace_Research_Paper.pdf")

# Custom Canvas for ReportLab PDF
class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(54, 750, "CogniTrace: Concept-Level Video Telemetry Disambiguation & Closed-Loop Adaptive Assessment")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 558, 45)
        self.drawString(54, 32, "IEEE Format Research Paper Submission — CogniTrace Platform")
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 32, page_text)
        self.restoreState()


def clean_xml_str(s):
    if not s:
        return ""
    # Remove XML-incompatible control characters
    return re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F]', '', str(s))

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'''
        <w:tcMar {nsdecls("w")}>
            <w:top w:w="{top}" w:type="dxa"/>
            <w:bottom w:w="{bottom}" w:type="dxa"/>
            <w:left w:w="{left}" w:type="dxa"/>
            <w:right w:w="{right}" w:type="dxa"/>
        </w:tcMar>
    ''')
    tcPr.append(tcMar)


def build_docx(md_text, output_path):
    print("Building DOCX manuscript...")
    doc = docx.Document()
    
    # Page setup - 0.75 in margins
    for section in doc.sections:
        section.top_margin = Inches(0.75)
        section.bottom_margin = Inches(0.75)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
        
    c_primary = RGBColor(30, 58, 138)    # Deep Navy
    c_secondary = RGBColor(13, 148, 136) # Teal
    c_slate = RGBColor(30, 41, 59)       # Dark Slate
    c_muted = RGBColor(100, 116, 139)    # Slate Muted

    lines = md_text.split('\n')
    i = 0
    in_table = False
    table_lines = []
    in_code_block = False
    code_lines = []

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # Handle Code blocks
        if stripped.startswith('```'):
            if in_code_block:
                # End code block
                in_code_block = False
                code_text = '\n'.join(code_lines)
                tbl = doc.add_table(rows=1, cols=1)
                tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
                cell = tbl.cell(0, 0)
                set_cell_background(cell, "F1F5F9")
                set_cell_margins(cell, 120, 120, 180, 180)
                p = cell.paragraphs[0]
                p.paragraph_format.space_after = Pt(2)
                p.paragraph_format.line_spacing = 1.05
                run = p.add_run(clean_xml_str(code_text))
                run.font.name = "Consolas"
                run.font.size = Pt(8.5)
                run.font.color.rgb = RGBColor(15, 23, 42)
                p_spacer = doc.add_paragraph()
                p_spacer.paragraph_format.space_after = Pt(4)
                code_lines = []
            else:
                in_code_block = True
                code_lines = []
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        # Handle Markdown Tables
        if '|' in stripped and not stripped.startswith('```'):
            if not in_table:
                in_table = True
                table_lines = [stripped]
            else:
                table_lines.append(stripped)
            i += 1
            continue
        elif in_table:
            # End of table
            in_table = False
            # Process table_lines
            parsed_rows = []
            for t_line in table_lines:
                if re.match(r'^\|?[\s\-:|]+\|?$', t_line):
                    continue # Skip separator line
                raw_cells = [c.strip() for c in t_line.split('|')]
                if raw_cells and raw_cells[0] == '':
                    raw_cells = raw_cells[1:]
                if raw_cells and raw_cells[-1] == '':
                    raw_cells = raw_cells[:-1]
                if raw_cells:
                    parsed_rows.append(raw_cells)

            if parsed_rows:
                num_cols = max(len(r) for r in parsed_rows)
                tbl = doc.add_table(rows=len(parsed_rows), cols=num_cols)
                tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
                for r_idx, row_data in enumerate(parsed_rows):
                    for c_idx in range(num_cols):
                        val = row_data[c_idx] if c_idx < len(row_data) else ""
                        clean_val = val.replace('**', '').replace('$', '').replace('\\', '')
                        cell = tbl.cell(r_idx, c_idx)
                        set_cell_margins(cell, 80, 80, 100, 100)
                        cp = cell.paragraphs[0]
                        cp.paragraph_format.space_after = Pt(2)
                        cp.paragraph_format.line_spacing = 1.0
                        run = cp.add_run(clean_xml_str(clean_val))
                        run.font.name = "Times New Roman"
                        if r_idx == 0:
                            set_cell_background(cell, "1E3A8A")
                            run.font.bold = True
                            run.font.size = Pt(8.5)
                            run.font.color.rgb = RGBColor(255, 255, 255)
                        else:
                            bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
                            set_cell_background(cell, bg)
                            run.font.size = Pt(8)
                            run.font.color.rgb = c_slate
                p_spacer = doc.add_paragraph()
                p_spacer.paragraph_format.space_after = Pt(4)
            table_lines = []
            # continue with current line...

        # Headings and Content
        if stripped.startswith('# '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(18)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run(clean_xml_str(stripped[2:]))
            run.font.name = "Times New Roman"
            run.font.size = Pt(18)
            run.font.bold = True
            run.font.color.rgb = c_primary
        elif stripped.startswith('## '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(14)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(clean_xml_str(stripped[3:]))
            run.font.name = "Times New Roman"
            run.font.size = Pt(13)
            run.font.bold = True
            run.font.color.rgb = c_primary
        elif stripped.startswith('### '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(clean_xml_str(stripped[4:]))
            run.font.name = "Times New Roman"
            run.font.size = Pt(11)
            run.font.bold = True
            run.font.color.rgb = c_secondary
        elif stripped.startswith('#### '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            run = p.add_run(clean_xml_str(stripped[5:]))
            run.font.name = "Times New Roman"
            run.font.size = Pt(10)
            run.font.bold = True
            run.font.color.rgb = c_slate
        elif stripped.startswith('---'):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(8)
            p_border = parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="1" w:color="CBD5E1"/></w:pBdr>')
            p._p.get_or_add_pPr().append(p_border)
        elif stripped.startswith('* ') or stripped.startswith('- ') or stripped.startswith('1. ') or stripped.startswith('2. ') or stripped.startswith('3. ') or stripped.startswith('4. '):
            p = doc.add_paragraph(style='List Bullet' if not stripped[0].isdigit() else 'List Number')
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.15
            content = re.sub(r'^[*\-\d.]+\s*', '', stripped)
            parts = re.split(r'(\*\*.*?\*\*)', content)
            for part in parts:
                if part.startswith('**') and part.endswith('**'):
                    run = p.add_run(clean_xml_str(part[2:-2]))
                    run.bold = True
                else:
                    run = p.add_run(clean_xml_str(part))
                run.font.name = "Times New Roman"
                run.font.size = Pt(9.5)
                run.font.color.rgb = c_slate
        elif stripped != '':
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.15
            if stripped.startswith('**Authors:**') or stripped.startswith('**Institution:**') or stripped.startswith('**Target Publication'):
                p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
            
            parts = re.split(r'(\*\*.*?\*\*)', stripped)
            for part in parts:
                if part.startswith('**') and part.endswith('**'):
                    run = p.add_run(clean_xml_str(part[2:-2]))
                    run.bold = True
                else:
                    run = p.add_run(clean_xml_str(part))
                run.font.name = "Times New Roman"
                run.font.size = Pt(9.5)
                run.font.color.rgb = c_slate

        i += 1

    doc.save(output_path)
    print(f"Successfully generated DOCX: {output_path}")


def md_to_html(text):
    if not text:
        return ""
    # XML escape
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    # Replace math $...$
    text = re.sub(r'\$(.*?)\$', r'<i>\1</i>', text)
    # Replace bold **...** with <b>...</b>
    text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', text)
    # Replace `...` with Courier font
    text = re.sub(r'`(.*?)`', r'<font name="Courier">\1</font>', text)
    return text

def build_pdf(md_text, output_path):
    print("Building PDF manuscript via ReportLab...")
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()

    c_primary = colors.HexColor("#1E3A8A")
    c_secondary = colors.HexColor("#0D9488")
    c_dark = colors.HexColor("#0F172A")
    c_body = colors.HexColor("#334155")
    c_box_bg = colors.HexColor("#F8FAFC")
    c_box_border = colors.HexColor("#E2E8F0")

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        textColor=c_primary,
        alignment=1, # Center
        spaceAfter=8
    )

    author_style = ParagraphStyle(
        'DocAuthor',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=c_secondary,
        alignment=1, # Center
        spaceAfter=12
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11.5,
        leading=15,
        textColor=c_primary,
        spaceBefore=12,
        spaceAfter=4,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=c_secondary,
        spaceBefore=9,
        spaceAfter=3,
        keepWithNext=True
    )

    h3_style = ParagraphStyle(
        'Heading3_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=c_dark,
        spaceBefore=7,
        spaceAfter=2,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=8.5,
        leading=11.5,
        textColor=c_body,
        spaceAfter=3
    )

    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=8.5,
        leading=11.5,
        leftIndent=14,
        textColor=c_body,
        spaceAfter=2
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#1E293B")
    )

    tbl_header_style = ParagraphStyle(
        'TblHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.white,
        alignment=0
    )

    tbl_cell_style = ParagraphStyle(
        'TblCell',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=7.5,
        leading=9.5,
        textColor=c_body,
        alignment=0
    )

    story = []
    lines = md_text.split('\n')
    i = 0
    in_table = False
    table_lines = []
    in_code_block = False
    code_lines = []

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # Handle Code blocks
        if stripped.startswith('```'):
            if in_code_block:
                in_code_block = False
                code_text = '<br/>'.join([c.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;') for c in code_lines])
                p_code = Paragraph(f"<code>{code_text}</code>", code_style)
                tbl = Table([[p_code]], colWidths=[504])
                tbl.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
                    ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                    ('TOPPADDING', (0, 0), (-1, -1), 5),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                ]))
                story.append(tbl)
                story.append(Spacer(1, 3))
                code_lines = []
            else:
                in_code_block = True
                code_lines = []
            i += 1
            continue

        if in_code_block:
            code_lines.append(line)
            i += 1
            continue

        # Handle Markdown Tables
        if '|' in stripped and not stripped.startswith('```'):
            if not in_table:
                in_table = True
                table_lines = [stripped]
            else:
                table_lines.append(stripped)
            i += 1
            continue
        elif in_table:
            in_table = False
            parsed_rows = []
            for t_line in table_lines:
                if re.match(r'^\|?[\s\-:|]+\|?$', t_line):
                    continue
                raw_cells = [c.strip() for c in t_line.split('|')]
                if raw_cells and raw_cells[0] == '':
                    raw_cells = raw_cells[1:]
                if raw_cells and raw_cells[-1] == '':
                    raw_cells = raw_cells[:-1]
                if raw_cells:
                    parsed_rows.append(raw_cells)

            if parsed_rows:
                num_cols = max(len(r) for r in parsed_rows)
                col_w = 504.0 / num_cols
                col_widths = [col_w] * num_cols

                flowable_rows = []
                for r_idx, row_data in enumerate(parsed_rows):
                    row_cells = []
                    for c_idx in range(num_cols):
                        val = row_data[c_idx] if c_idx < len(row_data) else ""
                        formatted_cell = md_to_html(val)
                        if r_idx == 0:
                            p = Paragraph(f"<b>{formatted_cell}</b>", tbl_header_style)
                        else:
                            p = Paragraph(formatted_cell, tbl_cell_style)
                        row_cells.append(p)
                    flowable_rows.append(row_cells)

                tbl = Table(flowable_rows, colWidths=col_widths)
                t_style = [
                    ('BACKGROUND', (0, 0), (-1, 0), c_primary),
                    ('TOPPADDING', (0, 0), (-1, -1), 3),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                    ('LEFTPADDING', (0, 0), (-1, -1), 3),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 3),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ]
                for r_i in range(1, len(parsed_rows)):
                    bg = colors.HexColor("#F8FAFC") if r_i % 2 == 1 else colors.white
                    t_style.append(('BACKGROUND', (0, r_i), (-1, r_i), bg))
                tbl.setStyle(TableStyle(t_style))
                story.append(tbl)
                story.append(Spacer(1, 3))
            table_lines = []

        # Convert Markdown text to ReportLab Flowables
        if stripped.startswith('# '):
            story.append(Paragraph(md_to_html(stripped[2:]), title_style))
        elif stripped.startswith('**Authors:**') or stripped.startswith('**Institution:**') or stripped.startswith('**Target Publication') or stripped.startswith('**Artifact Date'):
            story.append(Paragraph(md_to_html(stripped), author_style))
        elif stripped.startswith('## '):
            story.append(Paragraph(md_to_html(stripped[3:]), h1_style))
        elif stripped.startswith('### '):
            story.append(Paragraph(md_to_html(stripped[4:]), h2_style))
        elif stripped.startswith('#### '):
            story.append(Paragraph(md_to_html(stripped[5:]), h3_style))
        elif stripped.startswith('---'):
            story.append(HRFlowable(width="100%", thickness=0.75, color=colors.HexColor("#CBD5E1"), spaceAfter=6, spaceBefore=4))
        elif stripped.startswith('* ') or stripped.startswith('- ') or stripped.startswith('1. ') or stripped.startswith('2. ') or stripped.startswith('3. ') or stripped.startswith('4. '):
            prefix = "&bull; " if not stripped[0].isdigit() else f"{stripped[:3]} "
            content = re.sub(r'^[*\-\d.]+\s*', '', stripped)
            story.append(Paragraph(f"{prefix}{md_to_html(content)}", bullet_style))
        elif stripped != '':
            story.append(Paragraph(md_to_html(stripped), body_style))

        i += 1

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated PDF: {output_path}")


if __name__ == "__main__":
    with open(MD_PATH, "r", encoding="utf-8") as f:
        full_md = f.read()

    build_docx(full_md, DOCX_PATH)
    build_pdf(full_md, PDF_PATH)
    print("All artifact deliverables generated successfully!")
