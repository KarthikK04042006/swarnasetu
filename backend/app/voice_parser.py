"""Multilingual (kn/hi/en) voice transcript parser returning a non-persisted ledger draft."""

import json
import re
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.llm_client import call_anthropic
from app.models import Karigar, Order
from app.schemas import Language, LedgerEntryType, VoiceDraft, VoiceParseResponse

_UNICODE_DIGITS = str.maketrans("०१२३४५६७८९೦೧೨೩೪೫೬೭೮೯", "01234567890123456789")

_NUMBER_WORDS: dict[str, float] = {
    # English
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15,
    "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
    "hundred": 100, "half": 0.5,
    # Hindi
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "छः": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
    "ग्यारह": 11, "बारह": 12, "पंद्रह": 15, "बीस": 20, "पच्चीस": 25,
    "तीस": 30, "चालीस": 40, "पचास": 50, "साठ": 60, "सौ": 100,
    "आधा": 0.5, "डेढ़": 1.5, "ढाई": 2.5,
    # Kannada
    "ಒಂದು": 1, "ಎರಡು": 2, "ಮೂರು": 3, "ನಾಲ್ಕು": 4, "ಐದು": 5,
    "ಆರು": 6, "ಏಳು": 7, "ಎಂಟು": 8, "ಒಂಬತ್ತು": 9, "ಹತ್ತು": 10,
    "ಹನ್ನೊಂದು": 11, "ಹನ್ನೆರಡು": 12, "ಹದಿನೈದು": 15, "ಇಪ್ಪತ್ತು": 20,
    "ಮೂವತ್ತು": 30, "ನಲವತ್ತು": 40, "ಐವತ್ತು": 50, "ನೂರು": 100,
    "ಅರ್ಧ": 0.5,
}

_TYPE_KEYWORDS: list[tuple[LedgerEntryType, tuple[str, ...]]] = [
    ("SCRAP", ("scrap", "dust", "filings", "choora", "chura", "चूरा", "कतरन", "बुरादा", "ಸ್ಕ್ರ್ಯಾಪ್", "ಪುಡಿ", "ಧೂಳು")),
    ("PAYMENT", ("payment", "paid", "rupees", "making charge", "मजदूरी", "पेमेंट", "पैसे", "ಹಣ", "ಕೂಲಿ", "ಪೇಮೆಂಟ್")),
    ("RETURN", ("return", "returned", "submitted", "delivered", "finished", "ಕೊಟ್ಟೆ", "ಮರಳಿಸಿದೆ", "ವಾಪಸ್", "लौटाया", "वापस", "दिया", "दिए")),
    ("ISSUE", ("received", "receive", "got", "issued", "issue", "taken", "ಸಿಕ್ಕಿತು", "ಪಡೆದೆ", "ತಗೊಂಡೆ", "मिला", "मिले", "लिया", "प्राप्त")),
]

_TYPE_LABELS = {
    "kn": {"ISSUE": "ಚಿನ್ನ ಸ್ವೀಕಾರ", "RETURN": "ಆಭರಣ ವಾಪಸ್", "SCRAP": "ಪುಡಿ/ಸ್ಕ್ರ್ಯಾಪ್", "PAYMENT": "ಪಾವತಿ"},
    "hi": {"ISSUE": "सोना प्राप्त", "RETURN": "गहना वापस", "SCRAP": "स्क्रैप/चूरा", "PAYMENT": "भुगतान"},
    "en": {"ISSUE": "ISSUE", "RETURN": "RETURN", "SCRAP": "SCRAP", "PAYMENT": "PAYMENT"},
}


def _normalize_text(text: str) -> str:
    return text.translate(_UNICODE_DIGITS).strip()


def _extract_order_id(text: str, orders: list[Order]) -> Optional[str]:
    lower = text.lower()
    m = re.search(r"\b(?:ord[-_\s]?|order\s*#?\s*)(\d{1,4})\b", lower)
    if m:
        num = int(m.group(1))
        candidate = f"ord-{num:03d}"
        for o in orders:
            if o.id == candidate:
                return o.id
        exact = f"ord-{m.group(1)}"
        for o in orders:
            if o.id == exact:
                return o.id

    open_orders = [o for o in orders if o.status in ("OPEN", "LATE")] or orders
    for o in open_orders:
        if o.item.lower() in lower:
            return o.id
    return None


def _extract_purity(text: str) -> Optional[str]:
    lower = text.lower()
    m = re.search(r"\b(24|22|18|14)\s*(?:k|kt|karat|carat|कैरेट|ಕ್ಯಾರೆಟ್)\b", lower)
    if m:
        return f"{m.group(1)}K"
    if "916" in lower:
        return "22K"
    return None


def _extract_weight_mg(text: str) -> tuple[int, bool]:
    lower = text.lower()

    # Check explicit numeric value + unit (mg or gram)
    mg_match = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|मिलीग्राम|ಮಿಲಿಗ್ರಾಂ)(?=$|\s|[,।.!?])",
        lower,
    )
    if mg_match:
        return int(round(float(mg_match.group(1)))), True

    gram_match = re.search(
        r"(\d+(?:\.\d+)?)\s*(?:grams?|gms?|gm|g|ग्राम|ಗ್ರಾಂ)(?=$|\s|[,।.!?])",
        lower,
    )
    if gram_match:
        return int(round(float(gram_match.group(1)) * 1000.0)), True

    # Check number words near gram/mg keywords
    tokens = re.findall(r"[^\s,।.!?]+", lower)
    total_word_val = 0.0
    found_word_num = False
    for tok in tokens:
        if tok in _NUMBER_WORDS:
            val = _NUMBER_WORDS[tok]
            if val == 100 and total_word_val > 0:
                total_word_val *= 100
            else:
                total_word_val += val
            found_word_num = True

    has_mg_unit = any(u in lower for u in ("mg", "milligram", "मिलीग्राम", "ಮಿಲಿಗ್ರಾಂ"))
    has_g_unit = any(u in lower for u in ("gram", "gm", "ग्राम", "ಗ್ರಾಂ"))

    if found_word_num and total_word_val > 0:
        if has_mg_unit:
            return int(round(total_word_val)), True
        if has_g_unit:
            return int(round(total_word_val * 1000.0)), True
        return int(round(total_word_val * 1000.0)), False

    # Strip order refs and purity tokens before falling back to bare numbers
    cleaned = re.sub(r"\b(?:ord[-_\s]?|order\s*#?\s*)\d{1,4}\b", " ", lower)
    cleaned = re.sub(r"\b(?:24|22|18|14)\s*(?:k|kt|karat|carat|कैरेट|ಕ್ಯಾರೆಟ್)\b", " ", cleaned)
    cleaned = re.sub(r"\b916\b", " ", cleaned)
    bare = re.search(r"\b(\d+(?:\.\d+)?)\b", cleaned)
    if bare:
        val = float(bare.group(1))
        if val <= 500:
            return int(round(val * 1000.0)), False
        return int(round(val)), False

    return 0, False


def _extract_type(text: str) -> tuple[LedgerEntryType, bool]:
    lower = text.lower()
    for entry_type, keywords in _TYPE_KEYWORDS:
        if any(kw in lower for kw in keywords):
            return entry_type, True
    return "RETURN", False


def _localized_readback(
    *,
    language: Language,
    draft: VoiceDraft,
    needs_clarification: bool,
) -> tuple[str, Optional[str]]:
    weight_g = draft.gold_weight_mg / 1000.0
    purity_str = draft.purity or ("22K?" if language == "en" else "22K")
    type_label = _TYPE_LABELS[language][draft.type]

    if language == "kn":
        readback = (
            f"ಕರಡು: {weight_g:.2f} ಗ್ರಾಂ ({purity_str}) - {type_label}. "
            "ದಯವಿಟ್ಟು ಉಳಿಸುವ ಮೊದಲು ದೃಢೀಕರಿಸಿ."
        )
        clarification = (
            "ದಯವಿಟ್ಟು ನಿಖರ ತೂಕ (ಗ್ರಾಂನಲ್ಲಿ) ಮತ್ತು ಇದು ವಾಪಸ್ ಅಥವಾ ಸ್ವೀಕಾರವೇ ಎಂದು ಸ್ಪಷ್ಟಪಡಿಸಿ."
            if needs_clarification
            else None
        )
        return readback, clarification

    if language == "hi":
        readback = (
            f"ड्राफ्ट: {weight_g:.2f} ग्राम ({purity_str}) - {type_label}। "
            "कृपया सहेजने से पहले पुष्टि करें।"
        )
        clarification = (
            "कृपया सही वजन (ग्राम में) और यह वापसी है या प्राप्ति, स्पष्ट करें।"
            if needs_clarification
            else None
        )
        return readback, clarification

    readback = (
        f"Draft: {type_label} of {weight_g:.2f}g ({purity_str}). "
        "Please confirm before saving to the ledger."
    )
    clarification = (
        "Please clarify the exact weight in grams and whether this is ISSUE, RETURN, or SCRAP."
        if needs_clarification
        else None
    )
    return readback, clarification


def _try_llm_parse(
    *,
    transcript: str,
    language: Language,
    orders: list[Order],
) -> Optional[tuple[VoiceDraft, float]]:
    order_summary = [
        {"id": o.id, "item": o.item, "status": o.status}
        for o in orders
    ]
    raw = call_anthropic(
        system_prompt=(
            "Extract a gold karigar job-work ledger draft from a voice transcript in kn, hi, or en. "
            "Convert number words to numeric milligrams (1 gram = 1000 mg). "
            "Return ONLY valid JSON with keys: "
            "order_id (string or null), type ('ISSUE'|'RETURN'|'SCRAP'|'PAYMENT'), "
            "gold_weight_mg (non-negative int), purity (string like '22K' or null), "
            "note (short string), confidence (float 0..1)."
        ),
        user_prompt=json.dumps(
            {
                "transcript": transcript,
                "language": language,
                "karigar_orders": order_summary,
            },
            ensure_ascii=False,
        ),
    )
    if not raw:
        return None
    try:
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.DOTALL)
        parsed = json.loads(cleaned)
        draft = VoiceDraft(
            order_id=parsed.get("order_id"),
            type=parsed["type"],
            gold_weight_mg=int(parsed["gold_weight_mg"]),
            purity=parsed.get("purity"),
            note=str(parsed.get("note") or transcript)[:250],
        )
        confidence = float(parsed.get("confidence", 0.8))
        confidence = max(0.0, min(1.0, confidence))
        return draft, confidence
    except Exception:
        return None


def parse_voice_transcript(
    db: Session,
    *,
    transcript: str,
    language: Language,
    karigar_id: str,
) -> VoiceParseResponse:
    """Parse transcript into a draft ledger entry without persisting anything."""
    karigar = db.get(Karigar, karigar_id)
    if karigar is None:
        raise HTTPException(status_code=404, detail=f"Karigar {karigar_id} not found")

    orders = list(
        db.scalars(
            select(Order).where(Order.karigar_id == karigar_id).order_by(Order.id.asc())
        ).all()
    )
    normalized = _normalize_text(transcript)

    llm_result = _try_llm_parse(transcript=normalized, language=language, orders=orders)
    if llm_result is not None:
        draft, confidence = llm_result
        needs_clarification = draft.gold_weight_mg <= 0 or confidence < 0.70
        readback, clarification = _localized_readback(
            language=language,
            draft=draft,
            needs_clarification=needs_clarification,
        )
        return VoiceParseResponse(
            draft=draft,
            readback_text=readback,
            confidence=round(confidence, 2),
            needs_clarification=needs_clarification,
            clarification_question=clarification,
        )

    entry_type, type_matched = _extract_type(normalized)
    weight_mg, unit_explicit = _extract_weight_mg(normalized)
    purity = _extract_purity(normalized)
    order_id = _extract_order_id(normalized, orders)

    confidence = 0.35
    if weight_mg > 0:
        confidence += 0.30 if unit_explicit else 0.15
    if type_matched:
        confidence += 0.20
    if purity is not None:
        confidence += 0.10
    if order_id is not None:
        confidence += 0.05
    confidence = round(min(0.98, confidence), 2)

    needs_clarification = (weight_mg <= 0) or (not type_matched) or (confidence < 0.70)
    draft = VoiceDraft(
        order_id=order_id,
        type=entry_type,
        gold_weight_mg=weight_mg,
        purity=purity,
        note=transcript.strip()[:250],
    )
    readback, clarification = _localized_readback(
        language=language,
        draft=draft,
        needs_clarification=needs_clarification,
    )
    return VoiceParseResponse(
        draft=draft,
        readback_text=readback,
        confidence=confidence,
        needs_clarification=needs_clarification,
        clarification_question=clarification,
    )

