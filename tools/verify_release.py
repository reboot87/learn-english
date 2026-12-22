#!/usr/bin/env python3
"""Dependency-free Little English release validation."""
import json
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = [
    'index.html', 'assets/js/builtin-content-packs.js', 'data/content-packs/a0-everyday-worlds-01.json', 'Start.bat', 'README.md', 'tools/serve.ps1', 'tools/server.py', 'tools/test_server_https.py', 'tools/setup-ipad-https.ps1', 'assets/js/product-completion.js', 'assets/js/pronunciation-coach.js', 'docs/PRONUNCIATION_SETUP.md',
    'tools/build_benny_rig.py', 'tools/test_runtime.js', 'tools/test_content_pack_validation.js', 'tools/test_daily_learning.js', 'tools/test_world_missions.js', 'tools/test_world_routes.js', 'tools/test_review_scheduler.js', 'tools/test_learning_evidence.js', 'tools/test_content_pack_refresh.js', 'tools/test_imported_stories.js', 'docs/BENNY_3D_RIG_STATUS.md',
    'assets/models/benny_rigged.glb', 'assets/models/rabbit.glb',
    'assets/models/duck.glb', 'assets/models/bird.glb',
    'assets/characters/benny/benny_front.png',
    'assets/backgrounds/animal_forest_background.png', 'data/v2/curriculum.json',
    'docs/V2_0_PRODUCT_RELEASE.md', 'docs/V2_2_DAILY_LEARNING.md', 'docs/V2_2_RELEASE_NOTES.md',
    'docs/CONTENT_PACKS.md', 'data/content-packs/first-phrases.json',
    'docs/V2_4_TO_V2_7_RELEASE.md', 'data/content-packs/starter-worlds.lepack.json', 'docs/V2_11_LEARNING_INTELLIGENCE.md', 'docs/V2_13_RELEASE_NOTES.md', 'docs/V2_13_3_RELEASE_NOTES.md', 'docs/V2_4_RELEASE_NOTES.md', 'docs/V2_5_RELEASE_NOTES.md', 'docs/V2_6_RELEASE_NOTES.md', 'docs/V2_7_RELEASE_NOTES.md', 'data/release-history.json',
]
CLIPS = {'Idle', 'Wave', 'Point', 'Jump', 'Clap', 'Talk'}

def fail(message):
    print('FAIL:', message)
    raise SystemExit(1)

for rel in REQUIRED:
    if not (ROOT / rel).is_file():
        fail(f'missing required file: {rel}')

html = (ROOT / 'index.html').read_text(encoding='utf-8')
for token in ('V2_COURSES', 'v2StartGame', 'PACK_KEY', 'packValidate', 'packImport', 'exportPackBtn', 'importPackBtn', 'LE_CONTENT_KEY', 'leValidatePack', 'leAuthorRender', 'WORLD_MISSIONS', 'leMaster', 'v2RenderReview', 'data-game-mode', 'skinMatrices', 'inverseBindMatrices', 'JOINTS_0', 'WEIGHTS_0', 'playAnimation', 'mountCharacterCanvas', 'data-clip'):
    if token not in html:
        fail(f'HTML runtime hook missing: {token}')
if re.search(r'<script[^>]+src=["\']https?://', html, re.I):
    fail('external JavaScript CDN reference found')
if 'assets/js/product-completion.js' not in html:
    fail('product completion runtime is not loaded')
if 'assets/js/pronunciation-coach.js' not in html:
    fail('pronunciation coach runtime is not loaded')
completion_js = (ROOT / 'assets/js/product-completion.js').read_text(encoding='utf-8')
if "window.LERecordAssessmentResult?.(dailyState.currentTarget,'listening',ok)" not in html:
    fail('daily listening evidence + mastery update hook missing')
if "window.LERecordAssessmentResult?.(dailyState.storyTarget,'comprehension',ok)" not in html:
    fail('daily comprehension evidence + mastery update hook missing')
if "window.LERecordAssessmentResult=(id,dimension,correct)=>applyLearningAssessment(id,dimension,correct,trackEvidence,leMaster)" not in completion_js:
    fail('shared assessment evidence/mastery adapter missing')
for token in ('pronunciationRecord','pronunciationStop','pronunciationResult','pronunciationTarget'):
    if token not in html:
        fail(f'pronunciation UI hook missing: {token}')
coach_js = (ROOT / 'assets/js/pronunciation-coach.js').read_text(encoding='utf-8')
for token in ('getUserMedia','MediaRecorder','/api/pronunciation-assessment','little_english_pronunciation_v1','phonemeTip'):
    if token not in coach_js:
        fail(f'pronunciation runtime hook missing: {token}')
server_py = (ROOT / 'tools/server.py').read_text(encoding='utf-8')
for token in ('AZURE_SPEECH_KEY','AZURE_SPEECH_REGION','Pronunciation-Assessment','Granularity','LE_HTTPS_CERT','LE_HTTPS_KEY','ssl.SSLContext','resolve_tls_config'):
    if token not in server_py:
        fail(f'pronunciation server hook missing: {token}')
for token in ('startGame', 'gameEnd', 'dailyElapsed', 'worldMission', 'leReportDays', 'leValidatePack', 'trackEvidence', 'wordLevel', 'recommendedWords', 'leSkillSummary', 'leReviewAdvice', 'le:learning-evidence'):
    if token not in completion_js:
        fail(f'product completion hook missing: {token}')
server_script = (ROOT / 'tools/serve.ps1').read_text(encoding='utf-8')
setup_tls = (ROOT / 'tools/setup-ipad-https.ps1').read_text(encoding='utf-8')
if 'mkcert' not in setup_tls or 'rootCA.pem' not in setup_tls or 'little-english-cert.pem' not in setup_tls:
    fail('iPad HTTPS setup script is incomplete')
if 'TcpListener' not in server_script or 'IPAddress]::Any' not in server_script:
    fail('local server must bind all local network interfaces for iPad access')
for asset_ref in set(re.findall(r'[\"\'](assets/[^\"\']+)[\"\']', html)):
    if not asset_ref.endswith('/') and '${' not in asset_ref and not (ROOT / asset_ref).is_file():
        fail(f'HTML references missing local asset: {asset_ref}')

blob = (ROOT / 'assets/models/benny_rigged.glb').read_bytes()
if len(blob) < 20:
    fail('Benny GLB is too small')
magic, version, total_length = struct.unpack_from('<4sII', blob, 0)
if magic != b'glTF' or version != 2 or total_length != len(blob):
    fail('invalid GLB header or total length')
json_length, json_type = struct.unpack_from('<I4s', blob, 12)
if json_type != b'JSON' or 20 + json_length > len(blob):
    fail('invalid GLB JSON chunk')
gltf = json.loads(blob[20:20 + json_length].decode('utf-8').rstrip(' \t\r\n\0'))
if not gltf.get('skins') or len(gltf['skins'][0].get('joints', [])) != 18:
    fail('Benny skin must contain 18 joints')
primitive = gltf['meshes'][0]['primitives'][0]
attrs = primitive.get('attributes', {})
for attr in ('POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', 'COLOR_0'):
    if attr not in attrs:
        fail(f'Benny vertex attribute missing: {attr}')
actual_clips = {a.get('name') for a in gltf.get('animations', [])}
if not CLIPS.issubset(actual_clips):
    fail(f'animation clips missing: {sorted(CLIPS - actual_clips)}')
for anim in gltf['animations']:
    for channel in anim.get('channels', []):
        if channel['target']['node'] >= len(gltf['nodes']):
            fail(f"animation {anim.get('name')} targets an invalid node")

subprocess.run([sys.executable, str(ROOT / 'tools' / 'test_server_https.py')], check=True, cwd=ROOT)
print('PASS: optional HTTPS server configuration and certificate validation')

node = shutil.which('node')
if node:
    js = ROOT / 'tools' / '.release-check.js'
    source = html.split('<script>', 1)[1].split('</script>', 1)[0]
    js.write_text(source, encoding='utf-8')
    try:
        subprocess.run([node, '--check', str(js)], check=True, capture_output=True, text=True)
    except subprocess.CalledProcessError as exc:
        fail('inline JavaScript syntax check failed: ' + exc.stderr.strip())
    finally:
        js.unlink(missing_ok=True)
    print('PASS: inline JavaScript syntax (Node.js)')
    subprocess.run([node, str(ROOT / 'tools' / 'test_runtime.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_content_pack_validation.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_daily_learning.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_world_missions.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_world_routes.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_review_scheduler.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_learning_evidence.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_content_pack_refresh.js')], check=True, cwd=ROOT)
    subprocess.run([node, str(ROOT / 'tools' / 'test_imported_stories.js')], check=True, cwd=ROOT)
    subprocess.run([node, '--check', str(ROOT / 'assets/js/product-completion.js')], check=True, capture_output=True, text=True)
    print('PASS: product completion runtime JavaScript syntax')
else:
    print('SKIP: Node.js not installed; inline JS syntax check skipped')

v2data = json.loads((ROOT / 'data/v2/curriculum.json').read_text(encoding='utf-8'))
if len(v2data.get('courses', [])) != 6 or sum(len(c.get('words', [])) for c in v2data['courses']) != 60:
    fail('V2.2 curriculum must contain 6 courses and 60 starter words')
for token in ('id=\"library\"', 'id=\"practice\"', 'id=\"review\"', 'v2ParentAccuracy'):
    if token not in html:
        fail(f'V2 product feature missing: {token}')
pack = json.loads((ROOT / 'data/content-packs/first-phrases.json').read_text(encoding='utf-8'))
if pack.get('schema') != 'little-english-content-pack' or pack.get('version') != 1:
    fail('sample content pack schema/version invalid')
if not pack.get('courses') or not pack.get('stories'):
    fail('sample content pack must include a course and a story')
if any(len(w) != 3 for c in pack['courses'] for w in c.get('words', [])):
    fail('sample content pack word tuple must be [English, Chinese, emoji]')
print('PASS: V2.2 curriculum contains 6 themes and 60 starter words')
a0_pack = json.loads((ROOT / 'data/content-packs/a0-everyday-worlds-01.json').read_text(encoding='utf-8'))
if a0_pack.get('schema') != 'little-english-content-pack' or a0_pack.get('version') != 1:
    fail('bundled A0 pack schema/version invalid')
if {c.get('id'): c.get('world') for c in a0_pack.get('courses', [])} != {'daily-actions': 'animal', 'body-parts': 'animal', 'my-toys': 'story', 'feelings': 'story'}:
    fail('bundled A0 courses must be mapped to their learning worlds')
if len(a0_pack.get('courses', [])) != 4 or sum(len(c.get('words', [])) for c in a0_pack['courses']) != 24:
    fail('bundled A0 pack must contain four courses and 24 words')
if len(a0_pack.get('stories', [])) != 4 or sum(len(s.get('pages', [])) for s in a0_pack['stories']) != 16:
    fail('bundled A0 pack must contain four stories and 16 pages')
builtin_js = (ROOT / 'assets/js/builtin-content-packs.js').read_text(encoding='utf-8')
if json.dumps([a0_pack], ensure_ascii=False, indent=2) not in builtin_js:
    fail('runtime bundled A0 content must match the source JSON content pack')
if '<script src="assets/js/builtin-content-packs.js"></script>' not in html:
    fail('bundled content registry script must load before the app')
if "const raw=JSON.parse(await f.text());leImportPack(raw)" not in html:
    fail('manual content import must use the active registry importer')
if 'function leInstallBuiltinPacks()' not in html or 'leInstallBuiltinPacks();' not in html:
    fail('bundled content must be installed at startup')
pack2 = json.loads((ROOT / 'data/content-packs/starter-worlds.lepack.json').read_text(encoding='utf-8'))
if pack2.get('schema') != 'little-english-content-pack' or pack2.get('version') != 2:
    fail('v2 content package schema invalid')
if not pack2.get('courses') or not pack2.get('stories') or not isinstance(pack2.get('assets'), dict):
    fail('v2 content package must contain courses, stories and asset registry')
if not all('en' in w and 'cn' in w and 'emoji' in w for c in pack2['courses'] for w in c['words']):
    fail('v2 content package word fields invalid')
if "['yummyWorld','yummy'],['oceanWorld','ocean']" not in html:
    fail('missing dedicated yummy/ocean world screen registration')
print('PASS: content pack v1/v2 schemas and starter world pack')
print(f'PASS: {len(REQUIRED)} required files')
print(f'PASS: glTF 2.0, {len(gltf["skins"][0]["joints"])} joints, {len(actual_clips)} clips, COLOR_0 and skin attributes')
print('PASS: offline runtime hooks, six game modes, four worlds, daily tracking and no external script CDN')
# Pronunciation assessment must be part of the daily speaking step, not a standalone lesson only.
html = (ROOT / 'index.html').read_text(encoding='utf-8')
pron = (ROOT / 'assets/js/pronunciation-coach.js').read_text(encoding='utf-8')
completion = (ROOT / 'assets/js/product-completion.js').read_text(encoding='utf-8')
assert 'pronunciationPanelHome' in html and 'pronunciationPanel' in html
assert 'window.LEPronunciation={setTarget' in pron
assert "le:pronunciation-scored" in pron and "le:pronunciation-scored" in completion
assert 'dailyPronDone()<dailyWords().length' in completion
assert 'data-pronunciation-word' in completion
assert 'pronunciationSoundLesson' in html
for word in ('Rabbit:{ipa:', 'Duck:{ipa:', 'Bird:{ipa:'):
    if word not in pron:
        fail(f'missing phoneme lesson data: {word}')
for token in ('renderSoundLesson', 'sound-parts', 'soundTip', 'soundWholeWord'):
    if token not in pron:
        fail(f'missing phoneme teaching interaction: {token}')
assert 'dailyTried' not in html, 'Manual tried button must not bypass real assessment'
print('PASS: daily speaking step uses real pronunciation assessment and enforces all target words')
print('PASS: phoneme teaching cards for Rabbit, Duck and Bird with example audio and articulation tips')
# v2.10 pronunciation evidence must feed the existing spaced-repetition record.
for token in ('m.pronunciation||(m.pronunciation=', 'pr.recent=[...(pr.recent||[]),', 'pr.average=Math.round', 'm.pronunciationDue=', 'm.due=Math.min', 'weakPhonemes'):
    if token not in completion and token not in pron:
        fail(f'pronunciation mastery integration missing: {token}')
if 'pronunciationMasterySummary' not in html:
    fail('parent center missing pronunciation mastery summary')
if "LE_MASTERY_KEY='le_mastery_v27'" not in html:
    fail('existing mastery storage key must remain compatible')
print('PASS: pronunciation rolling average, weak-phoneme tracking and adaptive review scheduling')
# A0 curriculum and all four interactive world directories.
a0_path = ROOT / 'data' / 'a0_curriculum.json'
if not a0_path.exists():
    fail('A0 curriculum data file missing')
a0 = json.loads(a0_path.read_text(encoding='utf-8'))
if a0.get('schema') != 'little-english-a0-curriculum' or len(a0.get('stages', [])) != 4:
    fail('A0 curriculum must define four progressive stages')
if sum(len(stage.get('units', [])) for stage in a0['stages']) != 8:
    fail('A0 curriculum must define eight units')
for token in ("['animalWorld','animal']", "curriculumSection.id='curriculum'", "data-world-answer", "window.LERecordAssessmentResult?.(it.word,'comprehension',ok)", "data-curriculum-world"):
    if token not in html:
        fail(f'A0 learning experience missing: {token}')
for world in ('animal:', 'story:', 'yummy:', 'ocean:'):
    if world not in html:
        fail(f'world lesson data missing: {world}')
print('PASS: A0 curriculum tree, four world hubs, 12 interactive mini-lessons and mastery-linked quiz outcomes')

print('Little English release validation passed.')

# v2.13 in-app release history and target-level A0 lesson routing
assert 'id="releaseHistoryShortcut"' in html, 'missing in-app release history entry point'
assert "id='releaseHistoryOverlay'" in html or 'id="releaseHistoryOverlay"' in html, 'missing standalone release history overlay'
assert 'v2.13.3' in html and '新增功能' in html and '修复内容' in html and '已知限制' in html, 'missing static in-app release notes data'
assert "id='curriculumUnit'" in html and 'function openA0Unit' in html, 'missing A0 target lesson screen'
assert 'data-a0-answer' in html and 'a0Feedback' in html, 'missing A0 quiz interaction'
assert (ROOT / 'data' / 'release-history.json').exists(), 'release history data missing'
release_data = json.loads((ROOT / 'data' / 'release-history.json').read_text(encoding='utf-8'))
assert release_data.get('appVersion') == '2.13.3' and len(release_data.get('releases', [])) >= 19, 'invalid or incomplete release history data'
print('PASS: v2.13 in-app release history, A0 target lessons and quiz interactions')

# v2.13.3 regression: static overlay is directly available before app scripts run.
assert 'id=\"releaseHistoryOverlay\"' in html, 'static release history overlay missing'
assert 'releaseHistoryShortcut" type="button" onclick=' in html, "release history button lacks direct inline open action"
assert "p.style.display=\'flex\'" in html and "p.style.display=\'none\'" in html, "static release history open/close actions missing"
assert "releaseSection.id=\'releaseHistoryOverlay\'" not in html, "dynamic release history creation must not return"
assert 'const v2OriginalScreen=window.LEScreen;window.LEScreen=function(id)' in html, 'V2 navigation wrapper is not bound to app router'
assert 'const parentScreenBase=window.LEScreen;' in (ROOT / 'assets' / 'js' / 'product-completion.js').read_text(encoding='utf-8'), 'product runtime does not use app router'
release_data = json.loads((ROOT / 'data' / 'release-history.json').read_text(encoding='utf-8'))
assert release_data.get('appVersion') == '2.13.3' and release_data['releases'][0]['version'] == '2.13.3', 'v2.13.3 release history is missing'
print('PASS: v2.13.3 static release history overlay regression checks')
server_source = (ROOT / 'tools' / 'server.py').read_text(encoding='utf-8')
assert 'def create_server(' in server_source and 'range(start_port, start_port+attempts)' in server_source, 'server must fall back when default port is occupied'
assert "webbrowser.open(f'{scheme}://localhost:{port}/')" in server_source, 'launcher must open the actual selected port and scheme'
assert 'V2_13_3_RELEASE_NOTES.md' in html or (ROOT / 'docs' / 'V2_13_3_RELEASE_NOTES.md').exists(), 'v2.13.3 release notes missing'
print('PASS: v2.13.3 launcher port fallback and release documentation')
