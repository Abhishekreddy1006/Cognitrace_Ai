# -*- coding: utf-8 -*-
"""
CogniTrace Complete Academic Research Paper Generator
Builds:
1. COGNITRACE_RESEARCH_PAPER.md
2. CogniTrace_Research_Paper.docx
3. CogniTrace_Research_Paper.pdf
"""

import os
import sys
import datetime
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

# Canvas for Page Numbers and Headers in PDF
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
        
        # Running header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(54, 750, "CogniTrace: Concept-Level Video Telemetry Disambiguation & Closed-Loop Adaptive Assessment")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)
            
        # Running footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 558, 45)
        self.drawString(54, 32, "IEEE Format Research Paper Submission — CogniTrace Platform")
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 32, page_text)
        self.restoreState()

print("NumberedCanvas configured.")
