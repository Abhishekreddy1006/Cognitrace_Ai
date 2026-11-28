import asyncio
import json
from app.services.smart_notes_service import SmartNotesService

async def test_all():
    for cid in ['6a7ee3c37959ed0a44852f67', '6a7f00757959ed0a44852f94']:
        print('===============================================================')
        res = await SmartNotesService.get_or_generate_notes(cid, force_regenerate=True)
        print(f"COURSE: {res.get('course_name')} | SUBJECT: {res.get('subject')}")
        print(f"UNIT TITLE: {res.get('unit_title')}")
        print(f"MODEL: {res.get('model_used')}")
        print("VALIDATION REPORT:")
        print(json.dumps(res.get('validation_report'), indent=2))
        print("SECTIONS:")
        for s in res.get('sections', []):
            print(f"  [{s.get('section_number')}] {s.get('title')}")
            for eq in s.get('equations', []):
                print(f"     equation: {eq.get('formula')}")
            for ex in s.get('examples', []):
                print(f"     example: {ex}")
        print("QUICK REVISION:")
        for qr in res.get('quick_revision', []):
            print(f"  ✓ {qr}")

if __name__ == '__main__':
    asyncio.run(test_all())
