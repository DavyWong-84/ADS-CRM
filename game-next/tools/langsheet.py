#!/usr/bin/env python3
"""The texts of the game as a spreadsheet for a reader who knows Thai, and their corrections back.

  python3 tools/langsheet.py out  texts.xlsx     all texts: 编号 | 中文 | 泰文 | 建议修改 | 在哪里出现
  python3 tools/langsheet.py in   texts.xlsx     what stands in 建议修改 goes into src/lang/th.js

A correction is only taken when it keeps the values {0} {1} of the text; the others are listed.
Afterwards: node tools/langcheck.cjs
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill

ROOT = Path(__file__).resolve().parent.parent
TABLE = ROOT / 'src/lang/th.js'
HEAD = ['编号', '中文', '泰文', '建议修改', '在哪里出现']
JOINER = '\u2060'
PLACES = [
    ('ui/home', '主页'), ('ui/heropanel', '头家（人物面板）'), ('ui/dailysheet', '每日任务 / 体力'), ('ui/collection', '福袋 / 收藏'), ('ui/friends', '熟客'),
    ('ui/myshop', '我的店'), ('ui/help', '怎么玩'), ('ui/news', '新东西说明'), ('ui/coach', '新手教学'), ('ui/hud', '煮菜画面'), ('ui/skillbar', '煮菜画面：技能'), ('ui/plusmenus', '关卡卡片 / 收档单'),
    ('ui/menus', '标题、地图、升级、设置'), ('ui/', '菜单'), ('front/names', '店里的装饰'), ('game/hero', '头家（人物面板）'), ('game/daily', '每日任务'), ('game/powers', '技能、福袋、时装'), ('game/growth', '店的成长'),
    ('game/story', '关卡故事：章节、关卡名、剧情'), ('game/coming', '以后的大关（等更新）'), ('game/staff', '员工'), ('game/rounds', '三轮关卡'), ('game/dishlesson', '新菜教学'), ('game/gems', '钻石商店'), ('game/unlocks', '开通礼'),
    ('data-kopitiam', '茶室：菜、关卡、升级、教学'), ('data-daichow', '大炒：菜、关卡、升级、教学'), ('data-restaurant', '酒楼：菜、关卡、升级、教学'), ('game/data', '路边炒档：菜、关卡、升级、教学'), ('main', '煮菜时的提示'),
    ('', '其他'),      # a file that has no name here yet: still in the sheet
]
ENTRY = re.compile(r"^(\s*)'((?:[^'\\]|\\.)*)':\s*'((?:[^'\\]|\\.)*)',?\s*$")


def plain(js):
    return re.sub(r'\\(.)', lambda m: '\n' if m[1] == 'n' else m[1], js)


def quoted(text):
    return text.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n')


def values(text):
    return sorted(re.findall(r'\{\d\}', text))


def table():
    return {plain(m[2]): plain(m[3]) for m in map(ENTRY.match, TABLE.read_text(encoding='utf8').split('\n')) if m}


def place(spots):
    names = []
    for spot in spots:
        name = next(name for part, name in PLACES if part in spot)
        if name not in names:
            names.append(name)
    return '；'.join(names)


def out(path):
    with tempfile.NamedTemporaryFile(suffix='.json') as f:
        subprocess.run(['node', str(ROOT / 'tools/langcheck.cjs'), '--list', f.name], check=True, stdout=subprocess.DEVNULL)
        texts = json.load(open(f.name, encoding='utf8'))
    thai, book = table(), Workbook()
    sheet = book.active
    sheet.title = '中文｜泰文'
    sheet.append(HEAD)
    texts.sort(key=lambda one: next(i for i, (part, _) in enumerate(PLACES) if part in one['at'][0]))
    for n, one in enumerate(texts, 1):
        sheet.append([n, one['text'], thai.get(one['text'], '').replace(JOINER, ''), None, place(one['at'])])
    for column, width in zip('ABCDE', (7, 46, 56, 56, 30)):
        sheet.column_dimensions[column].width = width
    for cell in sheet[1]:
        cell.font = Font(bold=True, color='FFFFFF')
        cell.fill = PatternFill('solid', fgColor='A31D18')
    for row in sheet.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical='top')
        row[3].fill = PatternFill('solid', fgColor='FFF6D6')
        row[1].number_format = row[2].number_format = row[3].number_format = '@'
    sheet.freeze_panes = 'C2'
    sheet.auto_filter.ref = sheet.dimensions
    note = book.create_sheet('说明 คำแนะนำ')
    for line in (
        ('只要在黄色的「建议修改」一栏写上更好的泰文，不用改的留空。', 'เขียนคำแปลที่ดีกว่าในช่องสีเหลือง “建议修改” ช่องที่ไม่ต้องแก้ ปล่อยว่างไว้'),
        ('{0}、{1} 是游戏会填进去的数字或名字，要保留，位置可以换。', '{0} {1} คือตัวเลขหรือชื่อที่เกมจะเติมให้ ต้องคงไว้ แต่สลับตำแหน่งได้'),
        ('按钮上的字越短越好，太长会放不下。', 'ข้อความบนปุ่มยิ่งสั้นยิ่งดี ยาวเกินไปจะล้นปุ่ม'),
        ('改好后把整个文件传回来就可以。', 'แก้เสร็จแล้วส่งไฟล์นี้กลับมาได้เลย'),
    ):
        note.append(line)
    note.column_dimensions['A'].width = note.column_dimensions['B'].width = 70
    for row in note.iter_rows():
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical='top')
    book.save(path)
    print(f'{len(texts)} texts, {sum(not thai.get(one["text"]) for one in texts)} without Thai')


def back(path):
    sheet = load_workbook(path, read_only=True).worksheets[0]
    rows = sheet.iter_rows(values_only=True)
    head = [str(cell or '').strip() for cell in next(rows)]
    zh, new = head.index('中文'), head.index('建议修改')
    wanted, left = {}, []
    for row in rows:
        text, better = row[zh], str(row[new] or '').strip() if len(row) > new else ''
        if not text or not better:
            continue
        if values(str(text)) != values(better):
            left.append((text, better, '{0} {1} 不一样'))
        else:
            wanted[str(text)] = better
    lines, done = TABLE.read_text(encoding='utf8').split('\n'), 0
    for i, line in enumerate(lines):
        entry = ENTRY.match(line)
        if entry and plain(entry[2]) in wanted:
            better = wanted.pop(plain(entry[2]))
            lines[i] = f"{entry[1]}'{entry[2]}': '{quoted(better)}',"
            done += 1
    TABLE.write_text('\n'.join(lines), encoding='utf8')
    left += [(text, better, '游戏里没有这句了') for text, better in wanted.items()]
    print(f'{done} corrected')
    for text, better, why in left:
        print(f'left out ({why}): {text} -> {better}')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('out', 'in'):
        sys.exit(__doc__)
    (out if sys.argv[1] == 'out' else back)(sys.argv[2])
