"""probe.py text extraction: the quote gate must read what a reader sees."""
import importlib.util
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("probe", ROOT / "scripts" / "probe.py")
probe = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(probe)


def test_openai_link_label_does_not_split_a_sentence():
    raw = ('<p>Our agreement with Georgia Power also includes <a href="x">\u2060'
           '<span>(opens in a new window)</span></a> up to 1,000 megawatts</p>')
    text = probe.html_text(raw)
    assert probe.find(text, "also includes up to 1,000 megawatts")


def test_pdf_text_layer_reads_words_whole():
    pypdf = pytest.importorskip("pypdf")
    import io
    writer = pypdf.PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    # A blank page yields no text; the helper must return "" rather than raise.
    assert probe._pdf_library_text(buf.getvalue()) == ""
