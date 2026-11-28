import re
import logging
from typing import Dict, Any, List, Tuple

logger = logging.getLogger("cognitrace.subject_relevance_validator")

# Forbidden out-of-domain patterns mapped by normalized subject keyword
FORBIDDEN_PATTERNS_BY_SUBJECT = {
    "DAA": [
        r"\b(patient\s+monitoring|healthcare|hospital|clinical|medical)\b",
        r"\b(reliability\s+metric|constant\s+failure|failure\s+rate|e\^\{?-\\lambda\s*t\}?)\b",
        r"\b(continuous\s+integration|CI/CD|code\s+commit|devops)\b",
        r"\b(system\s+lifecycle\s+investment|maintenance\s+overhead\s+over\s+m\s+cycles)\b",
        r"\b(hardware\s+bios|system\s+bus|pipeline\s+integration|shared\s+registers)\b"
    ],
    "ALGORITHM": [
        r"\b(patient\s+monitoring|healthcare|hospital|clinical|medical)\b",
        r"\b(reliability\s+metric|constant\s+failure|failure\s+rate|e\^\{?-\\lambda\s*t\}?)\b",
        r"\b(continuous\s+integration|CI/CD|code\s+commit|devops)\b",
        r"\b(system\s+lifecycle\s+investment|maintenance\s+overhead\s+over\s+m\s+cycles)\b"
    ],
    "DBMS": [
        r"\b(patient\s+monitoring|healthcare|clinical)\b",
        r"\b(reliability\s+metric|failure\s+rate|e\^\{?-\\lambda\s*t\}?)\b",
        r"\b(asymptotic\s+notation|divide\s+and\s+conquer|time\s+complexity\s+of\s+sorting)\b"
    ],
    "OS": [
        r"\b(patient\s+monitoring|healthcare|clinical)\b",
        r"\b(reliability\s+metric|failure\s+rate|e\^\{?-\\lambda\s*t\}?)\b",
        r"\b(bcnf|boyce-codd|relational\s+algebra|acid\s+properties)\b"
    ],
    "SE": [
        r"\b(patient\s+monitoring\s+system\s+requiring\s+99\.999%)\b",
        r"\b(e\^\{?-\\lambda\s*t\}?|failure\s+rate\s+\\lambda)\b"
    ]
}

# Generic filler and padding phrases forbidden across ALL subjects
FORBIDDEN_GENERIC_PADDING = [
    r"in\s+structured\s+academic\s+curriculum,?\s+understanding\s+[^.]+\s+is\s+essential",
    r"it\s+bridges\s+abstract\s+theoretical\s+constructs\s+with\s+practical\s+engineering",
    r"guaranteeing\s+reproducibility,?\s+scalability,?\s+and\s+systematic\s+validation",
    r"represents\s+a\s+foundational\s+pillar\s+within\s+[^.]+\.\s+it\s+defines\s+the\s+systematic",
    r"forms\s+the\s+standard\s+theoretical\s+baseline\s+required\s+for\s+standardized\s+engineering\s+practice",
    r"sustains\s+operational\s+effectiveness\s+across\s+changing\s+environments",
    r"accounts\s+for\s+>60%\s+of\s+total\s+lifecycle\s+investment"
]


class SubjectRelevanceValidator:
    """
    Quality control and academic fidelity validator.
    Ensures generated smart notes strictly reflect the lecture subject, contain zero
    cross-domain hallucinations (e.g. healthcare in DAA), and contain zero generic template padding.
    """

    @classmethod
    def validate_and_cleanse(
        cls,
        notes: Dict[str, Any],
        subject: str,
        course_name: str
    ) -> Tuple[bool, Dict[str, Any], Dict[str, Any]]:
        """
        Validates the notes document. Cleanses generic boilerplate, strips out-of-domain
        equations/examples, and returns (is_valid, cleansed_notes, report).
        """
        report = {
            "subject": subject,
            "course_name": course_name,
            "hallucinations_detected": [],
            "padding_sentences_removed": 0,
            "invalid_equations_removed": 0,
            "invalid_examples_removed": 0,
            "is_valid": True,
            "issues": []
        }

        subj_key = (subject or "").upper()
        if "ALGORITHM" in subj_key or "DAA" in subj_key or "ALGORITHM" in (course_name or "").upper():
            active_rules = FORBIDDEN_PATTERNS_BY_SUBJECT["DAA"]
            domain_label = "DAA"
        elif "DBMS" in subj_key or "DATABASE" in subj_key:
            active_rules = FORBIDDEN_PATTERNS_BY_SUBJECT["DBMS"]
            domain_label = "DBMS"
        elif "OS" in subj_key or "OPERATING" in subj_key:
            active_rules = FORBIDDEN_PATTERNS_BY_SUBJECT["OS"]
            domain_label = "OS"
        elif "SE" in subj_key or "SOFTWARE" in subj_key:
            active_rules = FORBIDDEN_PATTERNS_BY_SUBJECT["SE"]
            domain_label = "SE"
        else:
            active_rules = FORBIDDEN_PATTERNS_BY_SUBJECT["DAA"]
            domain_label = "GENERAL"

        cleansed = dict(notes)
        sections = cleansed.get("sections", [])
        cleaned_sections = []

        for sec in sections:
            sec_copy = dict(sec)
            explanation = sec_copy.get("explanation", "")

            # 1. Cleanse generic padding phrases from explanation
            for pad_pat in FORBIDDEN_GENERIC_PADDING:
                matches = re.findall(pad_pat, explanation, flags=re.IGNORECASE)
                if matches:
                    report["padding_sentences_removed"] += len(matches)
                    explanation = re.sub(pad_pat, "", explanation, flags=re.IGNORECASE)

            # Strip empty headings or double-newlines created by removal
            explanation = re.sub(r'###\s+Theoretical\s+Significance\s+&\s+Academic\s+Context\s*', '', explanation, flags=re.IGNORECASE)
            explanation = re.sub(r'\n{3,}', '\n\n', explanation).strip()
            sec_copy["explanation"] = explanation

            # 2. Check and cleanse equations
            valid_equations = []
            for eq in sec_copy.get("equations", []):
                formula = eq.get("formula", "")
                desc = eq.get("description", "")
                combined_eq_text = f"{formula} {desc}"

                is_violating = False
                for rule in active_rules:
                    if re.search(rule, combined_eq_text, flags=re.IGNORECASE):
                        is_violating = True
                        report["hallucinations_detected"].append(f"Equation violation in {sec_copy.get('title')}: {formula}")
                        report["invalid_equations_removed"] += 1
                        break

                if not is_violating:
                    valid_equations.append(eq)

            sec_copy["equations"] = valid_equations

            # 3. Check and cleanse examples
            valid_examples = []
            for ex in sec_copy.get("examples", []):
                is_violating = False
                for rule in active_rules:
                    if re.search(rule, ex, flags=re.IGNORECASE):
                        is_violating = True
                        report["hallucinations_detected"].append(f"Example violation in {sec_copy.get('title')}: {ex}")
                        report["invalid_examples_removed"] += 1
                        break

                if not is_violating:
                    valid_examples.append(ex)

            sec_copy["examples"] = valid_examples

            # 4. Check definitions for padding
            valid_defs = []
            for def_item in sec_copy.get("definitions", []):
                d_copy = dict(def_item)
                sig = d_copy.get("significance", "")
                for pad_pat in FORBIDDEN_GENERIC_PADDING:
                    if re.search(pad_pat, sig, flags=re.IGNORECASE):
                        sig = ""
                        report["padding_sentences_removed"] += 1
                d_copy["significance"] = sig
                valid_defs.append(d_copy)

            sec_copy["definitions"] = valid_defs

            # 5. Cleanse generic component tables if not relevant
            valid_components = []
            for comp in sec_copy.get("components_table", []):
                comp_name = comp.get("name", "")
                # If DAA has generic SE lifecycle components (Specification Layer, Maintenance), drop them unless relevant
                if domain_label == "DAA" and comp_name in ["Specification Layer", "Design & Logic Layer", "Maintenance & Evolution", "Verification & Testing"]:
                    report["hallucinations_detected"].append(f"Generic SE table removed from DAA section {sec_copy.get('title')}: {comp_name}")
                else:
                    valid_components.append(comp)

            sec_copy["components_table"] = valid_components

            # 6. Diagram relevance check
            diag_code = sec_copy.get("diagram_code", "")
            if diag_code and domain_label == "DAA":
                # Ensure DAA diagrams don't contain generic SE "Production Delivery" or "System Requirements"
                if "Production Delivery" in diag_code or "System Requirements" in diag_code:
                    report["hallucinations_detected"].append(f"Generic SE diagram replaced with DAA algorithm control flow in {sec_copy.get('title')}")
                    # Replace with proper algorithm execution flowchart
                    sec_copy["diagram_code"] = (
                        "flowchart TD\n"
                        "  Start([Start]) --> Input[/Read Input Data / Parameters/]\n"
                        "  Input --> Process[Execute Step-by-Step Instructions]\n"
                        "  Process --> Condition{Termination Condition Met?}\n"
                        "  Condition -- No --> Process\n"
                        "  Condition -- Yes --> Output[/Produce Result / Output/]\n"
                        "  Output --> End([End])"
                    )

            cleaned_sections.append(sec_copy)

        cleansed["sections"] = cleaned_sections
        report["is_valid"] = len(report["hallucinations_detected"]) == 0

        logger.info(
            f"[VALIDATOR] Validation completed for '{course_name}' ({subject}): "
            f"{len(report['hallucinations_detected'])} hallucinations cleansed, "
            f"{report['padding_sentences_removed']} padding lines removed."
        )

        return report["is_valid"], cleansed, report
