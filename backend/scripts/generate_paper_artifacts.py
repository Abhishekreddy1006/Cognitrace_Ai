"""
CogniTrace Complete Academic Research Paper Generator
Generates:
1. COGNITRACE_RESEARCH_PAPER.md (Complete Markdown Manuscript)
2. CogniTrace_Research_Paper.docx (IEEE-Formatted Word Document)
3. CogniTrace_Research_Paper.pdf (Publication-Ready PDF with Numbered Canvas)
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

print(f"Target Base Directory: {BASE_DIR}")
print(f"Target Markdown File: {MD_PATH}")
print(f"Target Word File:     {DOCX_PATH}")
print(f"Target PDF File:      {PDF_PATH}")
